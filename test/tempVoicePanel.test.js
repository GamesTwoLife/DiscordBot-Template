import { createClient, createInteraction } from "./helpers.js";
import test, { before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { ChannelType, Collection, ComponentType, PermissionFlagsBits, PermissionsBitField } from "discord.js";
import { db } from "../db/index.js";
import { migrateUp } from "../db/migrator.js";
import Component from "../src/handlers/Component.js";
import { initI18n } from "../src/utils/i18n.js";
import { findComponents } from "../src/utils/interactionGuard.js";
import { buildPanel } from "../src/utils/tempVoicePanel.js";

const client = createClient({ db, user: { id: "bot" } });

before(async () => {
	await initI18n();
	await migrateUp();
	await Component(client);
});

beforeEach(async () => {
	await db.TempVoiceChannel.destroy({ where: {} });
	await db.TempVoiceChannel.create({ guildId: "g1", channelId: "555", ownerId: "owner" });
});

const createChannel = (memberIds = ["owner", "guest"]) => {
	const calls = [];
	const members = new Map(memberIds.map(id => [id, { voice: { disconnect: async () => calls.push(["disconnect", id]) } }]));

	return {
		id: "555",
		name: "Room",
		type: ChannelType.GuildVoice,
		status: null,
		userLimit: 0,
		members,
		calls,
		guild: { id: "g1", members: { me: { permissions: { has: () => true } } } },
		permissionOverwrites: { cache: new Map(), edit: async (id, overwrite) => calls.push(["edit", id, overwrite]) },
		createInvite: async (options) => {
			calls.push(["invite", options.targetUsersFile.map(user => user.id)]);

			return { url: "https://discord.gg/abc" };
		},
		setUserLimit: async limit => calls.push(["limit", limit]),
		setName: async name => calls.push(["name", name]),
		setStatus: async status => calls.push(["status", status]),
		delete: async () => calls.push(["delete"]),
	};
};

const run = async (type, customId, { userId = "owner", channel = createChannel(), ...overrides } = {}) => {
	const [handler] = findComponents(client, type, customId);
	const interaction = createInteraction({
		client,
		channel,
		customId,
		user: { id: userId, tag: userId, toString: () => `<@${userId}>` },
		panels: [],
		modals: [],
		deferUpdate: async () => { interaction.deferred = true; },
		deferReply: async () => { interaction.deferred = true; },
		editReply: async payload => interaction.panels.push(payload.components[0].toJSON()),
		showModal: async modal => interaction.modals.push(modal.toJSON()),
		isFromMessage: () => true,
		...overrides,
	});

	await handler.execute(interaction);

	return { interaction, calls: channel.calls };
};

const owner = async () => (await db.TempVoiceChannel.findOne({ where: { channelId: "555" } }))?.ownerId;

const HANDLER_TYPES = {
	[ComponentType.Button]: "button",
	[ComponentType.StringSelect]: "selectmenu",
	[ComponentType.UserSelect]: "selectmenu",
	[ComponentType.MenuActionItem]: "menuAction",
};

for (const locale of ["en", "uk"]) {
	test(`every control of the panel is translated and has a handler (${locale})`, () => {
		for (const state of [{ locked: false, hidden: false, limit: 0 }, { locked: true, hidden: true, limit: 5 }]) {
			const panel = buildPanel({ ownerId: "1", locale, state }).toJSON();
			const controls = panel.components
				.filter(component => component.type === ComponentType.ActionRow)
				.flatMap(row => row.components)
				.flatMap(component => (component.type === ComponentType.OverflowMenu ? component.groups.flatMap(group => group.components) : [component]));

			assert.equal(controls.length, 11);
			assert.doesNotMatch(JSON.stringify(panel), /commands:features/);

			for (const control of controls) {
				assert.equal(findComponents(client, HANDLER_TYPES[control.type], control.custom_id).length, 1, `${control.custom_id} has no single handler`);
			}
		}
	});
}

test("access buttons change @everyone and redraw the panel", async () => {
	const { interaction, calls } = await run("button", "tempvoice:lock");

	assert.deepEqual(calls, [["edit", "g1", { Connect: false }]]);
	assert.match(JSON.stringify(interaction.panels[0]), /tempvoice:unlock/);

	const channel = createChannel();

	channel.permissionOverwrites.cache.set("g1", { deny: new PermissionsBitField(PermissionFlagsBits.Connect) });

	const hidden = await run("button", "tempvoice:hide", { channel });

	assert.deepEqual(hidden.calls, [["edit", "g1", { ViewChannel: false }]]);
	assert.match(JSON.stringify(hidden.interaction.panels[0]), /tempvoice:unlock.*tempvoice:show/, "the locked state is kept");
});

test("other members and ordinary channels are refused", async () => {
	for (const [type, id] of [["button", "tempvoice:lock"], ["button", "tempvoice:rename"], ["selectmenu", "tempvoice:limit"], ["selectmenu", "tempvoice:kick"], ["selectmenu", "tempvoice:permit"], ["menuAction", "tempvoice:delete"], ["menuAction", "tempvoice:transfer"], ["menuAction", "tempvoice:status"], ["menuAction", "tempvoice:invite"], ["modalSubmit", "tempvoice:invite_modal"], ["modalSubmit", "tempvoice:rename_modal:555"], ["modalSubmit", "tempvoice:status_modal"], ["modalSubmit", "tempvoice:transfer_modal"]]) {
		const { interaction, calls } = await run(type, id, { userId: "guest", values: ["owner"] });

		assert.deepEqual(calls, [], id);
		assert.equal(interaction.modals.length, 0, id);
		assert.match(interaction.sent[0].content, /only the owner/, id);
	}

	const ordinary = await run("button", "tempvoice:lock", { channel: { ...createChannel(), id: "777" } });

	assert.match(ordinary.interaction.sent[0].content, /not a temporary channel/);
});

test("limit, permit and kick menus", async () => {
	const limit = await run("selectmenu", "tempvoice:limit", { values: ["5"] });

	assert.deepEqual(limit.calls, [["limit", 5]]);

	const permit = await run("selectmenu", "tempvoice:permit", { values: ["friend"] });

	assert.deepEqual(permit.calls, [["edit", "friend", { ViewChannel: true, Connect: true }]]);

	const kick = await run("selectmenu", "tempvoice:kick", { values: ["guest", "owner", "bot", "absent"] });

	assert.deepEqual(kick.calls, [["edit", "guest", { Connect: false }], ["disconnect", "guest"], ["edit", "absent", { Connect: false }]]);
});

test("rename and status modals", async () => {
	const opened = await run("button", "tempvoice:rename");
	const [modal] = opened.interaction.modals;

	assert.equal(findComponents(client, "modalSubmit", modal.custom_id).length, 1);

	const renamed = await run("modalSubmit", modal.custom_id, { fields: { getTextInputValue: () => " New name " } });

	assert.deepEqual(renamed.calls, [["name", "New name"]]);
	assert.deepEqual((await run("modalSubmit", modal.custom_id, { fields: { getTextInputValue: () => "  " } })).calls, []);

	const status = await run("menuAction", "tempvoice:status");

	assert.equal(findComponents(client, "modalSubmit", status.interaction.modals[0].custom_id).length, 1);
	assert.deepEqual((await run("modalSubmit", "tempvoice:status_modal", { fields: { getTextInputValue: () => "Playing" } })).calls, [["status", "Playing"]]);
	assert.deepEqual((await run("modalSubmit", "tempvoice:status_modal", { fields: { getTextInputValue: () => "" } })).calls, [["status", null]]);
});

test("the channel can be transferred only to a present member", async () => {
	const opened = await run("menuAction", "tempvoice:transfer");
	const id = opened.interaction.modals[0].custom_id;
	const transfer = (userId, bot = false) => run("modalSubmit", id, { fields: { getSelectedUsers: () => new Collection([[userId, { id: userId, bot, toString: () => userId }]]) } });

	await transfer("absent");
	await transfer("guest", true);
	assert.equal(await owner(), "owner");

	const { calls } = await transfer("guest");

	assert.equal(await owner(), "guest");
	assert.equal(calls[0][2].ManageChannels, true);
	assert.deepEqual(calls[1], ["edit", "owner", { ManageChannels: null, MoveMembers: null, SetVoiceChannelStatus: null }]);
});

test("invites are limited to the chosen users, who also get access", async () => {
	const opened = await run("menuAction", "tempvoice:invite");
	const invite = users => run("modalSubmit", opened.interaction.modals[0].custom_id, { fields: { getSelectedUsers: () => new Collection(users.map(user => [user.id, { toString: () => user.id, ...user }])) } });

	const { interaction, calls } = await invite([{ id: "friend" }, { id: "owner" }, { id: "robot", bot: true }]);

	assert.deepEqual(calls, [["invite", ["friend"]], ["edit", "friend", { ViewChannel: true, Connect: true }]]);
	assert.match(interaction.sent[0].content, /https:\/\/discord\.gg\/abc/);

	assert.deepEqual((await invite([{ id: "owner" }])).calls, []);
});

test("the channel can be claimed only after the owner left", async () => {
	await run("menuAction", "tempvoice:claim", { userId: "guest" });
	assert.equal(await owner(), "owner");

	await run("menuAction", "tempvoice:claim", { userId: "outsider", channel: createChannel(["guest"]) });
	assert.equal(await owner(), "owner");

	await run("menuAction", "tempvoice:claim", { userId: "guest", channel: createChannel(["guest"]) });
	assert.equal(await owner(), "guest");
});

test("the owner can delete the channel", async () => {
	const { calls } = await run("menuAction", "tempvoice:delete");

	assert.deepEqual(calls, [["delete"]]);
	assert.equal(await owner(), undefined);
});
