import { createInteraction } from "./helpers.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { MessageFlags } from "discord.js";
import { initI18n } from "../src/utils/i18n.js";
import buttonPagination from "../src/utils/buttonPagination.js";
import buttonPaginationV2 from "../src/utils/buttonPaginationV2.js";

before(initI18n);

const createPagedInteraction = () => {
	const edits = [];
	const collector = Object.assign(new EventEmitter(), { resetTimer: () => null, stop: () => null });
	const message = { editable: true, createMessageComponentCollector: () => collector, edit: async payload => edits.push(payload) };
	const interaction = createInteraction({
		deferReply: async () => null,
		editReply: async (payload) => {
			edits.push(payload);
			return message;
		},
	});

	return { interaction, collector, edits };
};

const click = (customId, userId = "100") => ({ customId, user: { id: userId }, deferUpdate: async () => null });
const tick = () => new Promise(resolve => setImmediate(resolve));

test("buttonPaginationV2 sends a Components V2 message and flips pages", async () => {
	const { interaction, collector, edits } = createPagedInteraction();

	await buttonPaginationV2(interaction, ["one", "two", "three"]);

	assert.equal(edits[0].flags, MessageFlags.IsComponentsV2);
	assert.match(JSON.stringify(edits[0].components[0].toJSON()), /one/);

	collector.emit("collect", click("next"));
	await tick();
	assert.match(JSON.stringify(edits[1].components[0].toJSON()), /two/);
	assert.equal(edits[1].flags, MessageFlags.IsComponentsV2);

	collector.emit("collect", click("next", "someone-else"));
	await tick();
	assert.equal(edits.length, 2, "only the author can flip pages");

	collector.emit("collect", click("home"));
	await tick();
	assert.match(JSON.stringify(edits[2].components[0].toJSON()), /one/);
});

test("buttonPaginationV2 edits an ephemeral reply through the latest interaction", async () => {
	const { interaction, collector, edits } = createPagedInteraction();
	const fresh = [];

	Object.assign(interaction, { deferred: true, ephemeral: true, deferReply: async () => assert.fail("already deferred") });
	await buttonPaginationV2(interaction, ["one", "two"]);

	collector.emit("collect", { ...click("next"), editReply: async payload => fresh.push(payload) });
	await tick();
	collector.emit("end", { size: 1 }, "time");
	await tick();

	assert.equal(edits.length, 1, "the message itself is not edited");
	assert.equal(fresh.length, 2);
	assert.match(JSON.stringify(fresh[1].components[0].toJSON()), /two/);
});

test("a single page has no buttons", async () => {
	const { EmbedBuilder } = await import("discord.js");
	const first = createPagedInteraction();
	const second = createPagedInteraction();

	await buttonPagination(first.interaction, [new EmbedBuilder().setDescription("only")]);
	await buttonPaginationV2(second.interaction, ["only"]);

	assert.deepEqual(first.edits[0].components, []);
	assert.equal(second.edits[0].components[0].toJSON().components.length, 1);
});

test("a deleted message does not cause an unhandled rejection", async () => {
	const { interaction, collector } = createPagedInteraction();

	await buttonPaginationV2(interaction, ["one", "two"]);
	collector.emit("collect", { ...click("next"), deferUpdate: async () => { throw new Error("Unknown Message"); } });
	await tick();
});

test("buttonPaginationV2 reports invalid arguments to the user", async () => {
	const { interaction } = createPagedInteraction();

	await buttonPaginationV2(interaction, []);

	assert.equal(interaction.sent.length, 1);
	assert.doesNotMatch(interaction.sent[0].content, /common:/);
});

test("buttonPagination (embeds) flips pages and respects the footer", async () => {
	const { interaction, collector, edits } = createPagedInteraction();
	const { EmbedBuilder } = await import("discord.js");

	await buttonPagination(interaction, [new EmbedBuilder().setDescription("a"), new EmbedBuilder().setDescription("b")]);
	collector.emit("collect", click("next"));
	await tick();

	assert.equal(edits[1].embeds[0].data.description, "b");
	assert.match(edits[1].embeds[0].data.footer.text, /2\/2/);
});
