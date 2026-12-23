import { createClient, createInteraction } from "./helpers.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { db } from "../db/index.js";
import { migrateUp } from "../db/migrator.js";
import { initI18n } from "../src/utils/i18n.js";
import { formatWelcome } from "../src/utils/welcome.js";
import { handleReactionRole, parseEmoji, parseMessageReference } from "../src/utils/reactionRoles.js";
import { PermissionFlagsBits } from "discord.js";
import { cleanupTempChannels, handleVoiceStateUpdate } from "../src/utils/tempVoice.js";

let tempvoice;

before(async () => {
	await initI18n();
	await migrateUp();
	({ default: tempvoice } = await import("../src/commands/admin/tempvoice.js"));
});

const member = { toString: () => "<@1>", user: { username: "alice" }, guild: { name: "Guild", memberCount: 42 } };

test("formatWelcome fills the placeholders of a custom template", () => {
	assert.equal(formatWelcome("Hi {user} / {username} on {server} (#{count}) {user}", member, "en"), "Hi <@1> / alice on Guild (#42) <@1>");
});

test("formatWelcome uses the translated default in the requested language", () => {
	assert.match(formatWelcome(null, member, "en"), /Welcome to \*\*Guild\*\*, <@1>.*#42/);
	assert.match(formatWelcome(null, member, "uk"), /Ласкаво просимо/);
});

test("parseEmoji understands unicode and custom emojis", () => {
	assert.deepEqual(parseEmoji("👍"), { key: "👍", reactWith: "👍" });
	assert.deepEqual(parseEmoji(" <:pepe:123456789012345678> "), { key: "123456789012345678", reactWith: "<:pepe:123456789012345678>" });
	assert.equal(parseEmoji("<a:dance:123456789012345678>").key, "123456789012345678");
	assert.equal(parseEmoji("1️⃣").key, "1️⃣");
	assert.equal(parseEmoji("hello"), null);
	assert.equal(parseEmoji("a"), null);
});

test("parseMessageReference understands links and ids", () => {
	assert.deepEqual(parseMessageReference("https://discord.com/channels/111111111111111111/222222222222222222/333333333333333333", "x"), { channelId: "222222222222222222", messageId: "333333333333333333" });
	assert.deepEqual(parseMessageReference("333333333333333333", "chan"), { channelId: "chan", messageId: "333333333333333333" });
	assert.equal(parseMessageReference("nope", "chan"), null);
});

const createReactionClient = ({ editable = true } = {}) => {
	const calls = [];
	const role = { editable };
	const guildMember = { roles: { add: async r => calls.push(["add", r]), remove: async r => calls.push(["remove", r]) } };
	const guild = { roles: { cache: new Map([["role1", role]]) }, members: { fetch: async () => guildMember } };

	return { calls, role, client: createClient({ db, guilds: { cache: new Map([["g1", guild]]) } }) };
};

const reaction = (emoji = { id: null, name: "👍" }) => ({ message: { id: "m1", guildId: "g1" }, emoji });

test("reaction roles: add, remove and ignore unknown reactions or bots", async () => {
	await db.ReactionRole.create({ guildId: "g1", channelId: "c1", messageId: "m1", emoji: "👍", roleId: "role1" });
	const { client, calls, role } = createReactionClient();

	assert.equal(await handleReactionRole(client, reaction(), { id: "u1", bot: false }, "add"), true);
	assert.equal(await handleReactionRole(client, reaction(), { id: "u1", bot: false }, "remove"), true);
	assert.deepEqual(calls, [["add", role], ["remove", role]]);

	assert.equal(await handleReactionRole(client, reaction({ id: null, name: "👎" }), { id: "u1", bot: false }, "add"), false);
	assert.equal(await handleReactionRole(client, reaction(), { id: "u1", bot: true }, "add"), false);
});

test("reaction roles: a role the bot cannot manage is skipped", async () => {
	const { client, calls } = createReactionClient({ editable: false });

	assert.equal(await handleReactionRole(client, reaction(), { id: "u1", bot: false }, "add"), false);
	assert.equal(calls.length, 0);
});

test("reaction roles: custom emojis are matched by id", async () => {
	await db.ReactionRole.create({ guildId: "g1", channelId: "c1", messageId: "m1", emoji: "123456789012345678", roleId: "role1" });
	const { client } = createReactionClient();

	assert.equal(await handleReactionRole(client, reaction({ id: "123456789012345678", name: "pepe" }), { id: "u1", bot: false }, "add"), true);
});

const createVoiceFixture = () => {
	const channels = [];
	const createdChannel = {
		id: "temp1",
		members: new Map(),
		messages: [],
		deleted: false,
		delete: async () => { createdChannel.deleted = true; },
		send: async payload => createdChannel.messages.push(payload),
	};
	const guild = {
		id: "g1",
		preferredLocale: "en-US",
		members: { me: { id: "bot", permissions: { has: () => true } } },
		channels: {
			cache: new Map(),
			create: async (options) => {
				channels.push(options);
				guild.channels.cache.set("temp1", createdChannel);

				return createdChannel;
			},
		},
	};
	const moves = [];
	const voiceMember = { id: "u1", displayName: "Alice", user: { bot: false, tag: "alice" }, voice: {
		channelId: "lobby",
		setChannel: async (channel) => {
			moves.push(channel);
			createdChannel.members.set("u1", voiceMember);
		},
	},
	};

	return { guild, channels, createdChannel, moves, voiceMember, client: createClient({ db, guilds: { cache: new Map([["g1", guild]]) } }) };
};

test("temporary voice: joining a lobby creates a channel, leaving the empty channel deletes it", async () => {
	await db.TempVoiceLobby.create({ guildId: "g1", channelId: "lobby" });
	const { client, guild, channels, createdChannel, moves, voiceMember } = createVoiceFixture();

	await handleVoiceStateUpdate(client, { channelId: null }, { channelId: "lobby", member: voiceMember, guild, channel: { parentId: "cat1" } });

	assert.equal(channels.length, 1);
	assert.equal(channels[0].name, "Alice's channel");
	assert.equal(channels[0].parent, "cat1");
	assert.deepEqual(moves, [createdChannel]);
	assert.equal(createdChannel.messages.length, 1, "the control panel is sent");
	assert.deepEqual(channels[0].permissionOverwrites.map(overwrite => overwrite.id), ["u1", "bot"], "the bot keeps access to a hidden channel");
	assert.ok(await db.TempVoiceChannel.findOne({ where: { channelId: "temp1" } }));

	createdChannel.members.clear();
	await handleVoiceStateUpdate(client, { channelId: "temp1", channel: createdChannel }, { channelId: null });

	assert.equal(createdChannel.deleted, true);
	assert.equal(await db.TempVoiceChannel.findOne({ where: { channelId: "temp1" } }), null);
});

test("temporary voice: the record is kept when the channel could not be deleted", async () => {
	const { client } = createVoiceFixture();
	const leave = async (code) => {
		await db.TempVoiceChannel.findOrCreate({ where: { channelId: "stuck" }, defaults: { guildId: "g1", ownerId: "u1" } });
		const channel = { id: "stuck", members: new Map(), delete: async () => { throw Object.assign(new Error("failed"), { code }); } };

		await handleVoiceStateUpdate(client, { channelId: "stuck", channel }, { channelId: null });

		return db.TempVoiceChannel.findOne({ where: { channelId: "stuck" } });
	};

	assert.ok(await leave(50013), "missing permissions: try again later");
	assert.equal(await leave(10003), null, "the channel is already gone");
});

test("temporary voice: ordinary channels, bots and a missing permission are ignored", async () => {
	const { client, guild, channels, voiceMember } = createVoiceFixture();

	await handleVoiceStateUpdate(client, { channelId: null }, { channelId: "ordinary", member: voiceMember, guild });
	await handleVoiceStateUpdate(client, { channelId: null }, { channelId: "lobby", member: { ...voiceMember, user: { bot: true } }, guild });

	guild.members.me.permissions.has = () => false;
	await handleVoiceStateUpdate(client, { channelId: null }, { channelId: "lobby", member: voiceMember, guild });

	assert.equal(channels.length, 0);
});

test("temporary voice: the creation cooldown prevents spamming channels", async () => {
	const { client, guild, channels, voiceMember } = createVoiceFixture();
	const state = { channelId: "lobby", member: voiceMember, guild, channel: {} };

	await handleVoiceStateUpdate(client, { channelId: null }, state);
	await handleVoiceStateUpdate(client, { channelId: null }, state);

	assert.equal(channels.length, 1);
});

test("temporary voice: the lobby status is applied, and skipped without the permission or on an API error", async () => {
	await db.TempVoiceLobby.create({ guildId: "g1", channelId: "status-lobby", status: "Room of {username}" });

	const join = async ({ allowed = true, fails = false } = {}) => {
		const fixture = createVoiceFixture();
		const statuses = [];

		await db.TempVoiceChannel.destroy({ where: { channelId: "temp1" } });
		fixture.voiceMember.voice.channelId = "status-lobby";
		fixture.guild.members.me.permissions.has = permission => allowed || permission !== PermissionFlagsBits.SetVoiceChannelStatus;
		fixture.createdChannel.setStatus = async (status) => {
			if (fails) throw new Error("Missing Permissions");
			statuses.push(status);
		};

		await handleVoiceStateUpdate(fixture.client, { channelId: null }, { channelId: "status-lobby", member: fixture.voiceMember, guild: fixture.guild, channel: {} });

		assert.equal(fixture.channels.length, 1);
		assert.equal(fixture.moves.length, 1);
		assert.equal(fixture.createdChannel.deleted, false);

		return { statuses, allow: fixture.channels[0].permissionOverwrites[0].allow };
	};

	const allowed = await join();

	assert.deepEqual(allowed.statuses, ["Room of Alice"]);
	assert.ok(allowed.allow.includes(PermissionFlagsBits.SetVoiceChannelStatus));

	const denied = await join({ allowed: false });

	assert.deepEqual(denied.statuses, []);
	assert.ok(!denied.allow.includes(PermissionFlagsBits.SetVoiceChannelStatus), "the bot cannot grant a permission it does not have");

	await join({ fails: true });
});

test("/tempvoice add saves, replaces and removes the status", async () => {
	const add = async (status, allowed = true) => {
		const interaction = createInteraction({
			client: createClient({ db }),
			guildId: "g1",
			guild: { members: { me: { permissions: { has: () => allowed } } } },
			options: { getSubcommand: () => "add", getChannel: () => ({ id: "cmd-lobby", toString: () => "<#cmd-lobby>" }), getString: () => status },
		});

		await tempvoice.execute(interaction);

		const lobby = await db.TempVoiceLobby.findOne({ where: { channelId: "cmd-lobby" } });

		return { content: interaction.sent[0].content, status: lobby.status };
	};

	assert.equal((await add("First")).status, "First");
	assert.equal((await add("Second")).status, "Second");
	assert.match((await add("Second", false)).content, /Set Voice Channel Status/);
	assert.equal((await add(null)).status, null);
});

test("temporary voice: cleanup removes records of deleted channels", async () => {
	await db.TempVoiceChannel.create({ guildId: "g1", channelId: "gone", ownerId: "u1" });
	const { client } = createVoiceFixture();

	await cleanupTempChannels(client);

	assert.equal(await db.TempVoiceChannel.findOne({ where: { channelId: "gone" } }), null);
});
