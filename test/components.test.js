import { createClient, createInteraction } from "./helpers.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { Collection, ComponentType, MessageFlags } from "discord.js";
import { initI18n } from "../src/utils/i18n.js";
import config from "../config.js";

let components;
let refreshButton;
let themeSelect;
let menuAction;
let componentEvent;
let colorModal;
let about;

before(async () => {
	await initI18n();
	({ default: components } = await import("../src/commands/sample/components.js"));
	({ default: refreshButton } = await import("../src/components/buttons/sample/components_refresh.js"));
	({ default: themeSelect } = await import("../src/components/selectmenu/sample/components_theme.js"));
	({ default: menuAction } = await import("../src/components/menuactions/sample/components_menu.js"));
	({ default: componentEvent } = await import("../src/events/Interaction/componentInteraction.js"));
	({ default: colorModal } = await import("../src/components/modals/sample/components_color.js"));
	({ default: about } = await import("../src/commands/info/about.js"));
});

const avatar = { displayAvatarURL: () => "https://cdn.discordapp.com/embed/avatars/0.png", username: "alice", toString: () => "<@1>" };

const create = (subcommand, locale = "en-US") => createInteraction({
	locale,
	user: { id: "1", ...avatar },
	guild: { name: "Guild", iconURL: () => null },
	client: { user: { ...avatar, username: "bot" }, config, shard: null, guilds: { cache: { size: 3 } }, uptime: 5000 },
	options: { getSubcommand: () => subcommand },
});

const json = payload => payload.components.map(component => component.toJSON());
const TYPES = { actionRow: 1, section: 9, textDisplay: 10, mediaGallery: 12, file: 13, separator: 14, container: 17, collapsible: ComponentType.Collapsible };

for (const subcommand of ["gallery", "file", "separator", "section", "container", "layout", "thumbnail", "collapsible", "overflow"]) {
	for (const locale of ["en-US", "uk"]) {
		test(`/components ${subcommand} (${locale}) sends a valid Components V2 message`, async () => {
			const interaction = create(subcommand, locale);

			await components.execute(interaction);

			const [payload] = interaction.sent;

			assert.equal(payload.flags, MessageFlags.IsComponentsV2);
			assert.equal(payload.content, undefined);
			assert.equal(payload.embeds, undefined);
			assert.doesNotMatch(JSON.stringify(json(payload)), /commands:sample/, "contains an untranslated key");
			assert.ok(json(payload).every(component => Object.values(TYPES).includes(component.type)));
		});
	}
}

test("/components file attaches the file referenced by the file component", async () => {
	const interaction = create("file");

	await components.execute(interaction);

	const [payload] = interaction.sent;
	const file = json(payload)[0].components.find(component => component.type === TYPES.file);

	assert.equal(file.file.url, `attachment://${payload.files[0].name}`);
});

test("/components gallery supports descriptions and spoilers", async () => {
	const interaction = create("gallery");

	await components.execute(interaction);

	const gallery = json(interaction.sent[0])[0].components.find(component => component.type === TYPES.mediaGallery);

	assert.equal(gallery.items.length, 4);
	assert.ok(gallery.items.some(item => item.spoiler === true));
	assert.ok(gallery.items.every(item => item.description));
});

test("the refresh button is registered with a RegExp and keeps the theme", async () => {
	assert.ok(refreshButton.customId instanceof RegExp);
	assert.ok(refreshButton.customId.test("components_refresh:red"));

	const updates = [];
	const interaction = { ...create("layout"), customId: "components_refresh:red", isButton: () => true, update: async payload => updates.push(payload) };

	await refreshButton.execute(interaction);

	assert.equal(json(updates[0])[0].accent_color, 0xed4245);
	assert.match(JSON.stringify(json(updates[0])), /components_refresh:red/);
});

test("the select menu changes the accent color", async () => {
	const updates = [];
	const interaction = { ...create("layout"), values: ["green"], isStringSelectMenu: () => true, update: async payload => updates.push(payload) };

	await themeSelect.execute(interaction);

	assert.equal(json(updates[0])[0].accent_color, 0x57f287);
});

test("every action of the overflow menu reaches its handler", async () => {
	const command = create("overflow");

	await components.execute(command);

	const [section, , row] = json(command.sent[0]);
	const menus = [section.accessory, row.components.find(component => component.type === ComponentType.OverflowMenu)];
	const ids = menus.flatMap(menu => menu.groups).flatMap(group => group.components).filter(action => action.custom_id && !action.disabled).map(action => action.custom_id);

	assert.equal(ids.length, 3);

	for (const customId of ids) {
		const interaction = createInteraction({
			client: createClient({ components: new Collection([[menuAction.customId, [menuAction]]]) }),
			customId,
			isButton: () => false,
			isAnySelectMenu: () => false,
			isMenuActionItem: () => true,
		});

		await componentEvent.execute(interaction);

		assert.equal(interaction.sent.length, 1);
		assert.match(interaction.sent[0].content, /You chose: \*\*(Edit|Remove|Copy)\*\*/);
	}
});

test("/components color opens a modal and the picked color is shown", async () => {
	const modals = [];
	const command = { ...create("color"), showModal: async modal => modals.push(modal.toJSON()) };

	await components.execute(command);

	assert.equal(modals[0].custom_id, colorModal.customId);

	const pickers = modals[0].components.map(label => label.component);

	assert.ok(pickers.every(picker => picker.type === ComponentType.ColorPicker));

	const submitColors = async (values) => {
		const submit = { ...createInteraction(), isModalSubmit: () => true, fields: { getPickedColor: id => values[pickers.findIndex(picker => picker.custom_id === id)] } };

		await colorModal.execute(submit);

		return json(submit.sent[0]).map(container => container.accent_color);
	};

	assert.deepEqual(await submitColors([0x00ff0a, null]), [0x00ff0a, 0x00ff0a], "the banner falls back to the accent color");
	assert.deepEqual(await submitColors([0x00ff0a, 0]), [0x00ff0a, 0], "black is a valid color");
});

test("/about works without sharding and can be used outside servers", async () => {
	const interaction = create("about");

	await about.execute(interaction);

	const data = about.data.toJSON();

	assert.match(JSON.stringify(json(interaction.sent[0])), /discord\.js/);
	assert.equal(data.integration_types.length, 2);
	assert.ok(data.contexts.includes(1), "usable in DMs with the bot");
});
