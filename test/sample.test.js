import { createInteraction } from "./helpers.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { Collection, MessageFlags } from "discord.js";
import { initI18n } from "../src/utils/i18n.js";

let sample;
let sampleMenu;
let sampleForm;

before(async () => {
	await initI18n();
	({ default: sample } = await import("../src/commands/sample/sample.js"));
	({ default: sampleMenu } = await import("../src/components/menuactions/sample/sample_menu.js"));
	({ default: sampleForm } = await import("../src/components/modals/sample/sample_form.js"));
});

const json = payload => payload.components.map(component => component.toJSON());
const actions = payload => json(payload)[0].accessory.groups.flatMap(group => group.components);

const click = async (customId, authorId = "100") => {
	const calls = [];
	const interaction = createInteraction({
		customId,
		message: { interactionMetadata: { user: { id: authorId } } },
		isMenuActionItem: () => true,
		update: async payload => calls.push(["update", payload]),
		deferUpdate: async () => calls.push(["deferUpdate"]),
		deleteReply: async () => calls.push(["deleteReply"]),
	});

	await sampleMenu.execute(interaction);

	return { calls, sent: interaction.sent };
};

test("/sample overflow sends a menu whose actions are all handled", async () => {
	const interaction = createInteraction({ options: { getSubcommand: () => "overflow" } });

	await sample.execute(interaction);

	assert.equal(interaction.sent[0].flags, MessageFlags.IsComponentsV2);

	const ids = actions(interaction.sent[0]).map(action => action.custom_id).filter(Boolean);

	assert.equal(ids.length, 3);
	assert.ok(ids.every(id => sampleMenu.customId.test(id)));
});

test("the sample menu can be locked and unlocked", async () => {
	const locked = actions((await click("sample_menu:lock")).calls[0][1]);

	assert.equal(locked[0].disabled, true);
	assert.equal(locked[1].custom_id, "sample_menu:unlock");

	const unlocked = actions((await click("sample_menu:unlock")).calls[0][1]);

	assert.ok(!unlocked[0].disabled);
	assert.equal(unlocked[1].custom_id, "sample_menu:lock");
});

test("only the author of the command can delete the sample message", async () => {
	const own = await click("sample_menu:delete");
	const foreign = await click("sample_menu:delete", "200");

	assert.deepEqual(own.calls, [["deferUpdate"], ["deleteReply"]]);
	assert.deepEqual(foreign.calls, []);
	assert.equal(foreign.sent[0].flags, MessageFlags.Ephemeral);
});

test("/sample upload accepts only images", async () => {
	const option = sample.data.toJSON().options.find(({ name }) => name === "upload").options[0];

	assert.deepEqual(option.file_types, ["image"]);

	const upload = async (contentType) => {
		const interaction = createInteraction({
			options: { getSubcommand: () => "upload", getAttachment: () => ({ name: "cat.png", size: 2048, url: "https://cdn.discordapp.com/cat.png", contentType }) },
		});

		await sample.execute(interaction);

		return interaction.sent[0];
	};

	assert.match(JSON.stringify(json(await upload("image/png"))), /cat\.png/);
	assert.match((await upload("text/html")).content, /not an image/);
	assert.match((await upload(null)).content, /not an image/);
});

for (const locale of ["en-US", "uk"]) {
	test(`/sample form (${locale}) opens a valid modal and shows the answers`, async () => {
		const modals = [];

		await sample.execute(createInteraction({ locale, options: { getSubcommand: () => "form" }, showModal: async modal => modals.push(modal.toJSON()) }));

		assert.equal(modals[0].custom_id, sampleForm.customId);
		assert.equal(modals[0].components.length, 5);
		assert.doesNotMatch(JSON.stringify(modals[0]), /commands:sample/);

		const submit = async ({ topics = [], files = null, color = null, isPublic = false }) => {
			const interaction = createInteraction({
				locale,
				isModalSubmit: () => true,
				fields: {
					getRadioGroup: () => "advanced",
					getCheckboxGroup: () => topics,
					getUploadedFiles: () => files,
					getPickedColor: () => color,
					getCheckbox: () => isPublic,
				},
			});

			await sampleForm.execute(interaction);

			const [payload] = interaction.sent;

			assert.doesNotMatch(JSON.stringify(json(payload)), /commands:sample/);

			return payload;
		};

		const empty = await submit({});

		assert.ok(empty.flags & MessageFlags.Ephemeral);

		const full = await submit({ topics: ["commands", "database"], files: new Collection([["1", { name: "cat.png" }]]), color: 0, isPublic: true });

		assert.equal(full.flags, MessageFlags.IsComponentsV2);
		assert.equal(json(full)[0].accent_color, 0);
		assert.match(JSON.stringify(json(full)), /cat\.png.*#000000/);
	});
}
