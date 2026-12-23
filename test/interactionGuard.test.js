import { createInteraction } from "./helpers.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import config from "../config.js";
import { initI18n } from "../src/utils/i18n.js";
import { findComponents, passesGuards } from "../src/utils/interactionGuard.js";

before(initI18n);

const cooldownInfo = { key: "cmd", messageKey: "common:events.Interaction.cooldown_command", messageVars: { commandName: "cmd" } };

test("allows a plain interaction and blocks the repeated one with a cooldown message", async () => {
	const interaction = createInteraction();

	assert.equal(await passesGuards(interaction, { cooldown: 30 }, cooldownInfo), true);
	assert.equal(await passesGuards(interaction, { cooldown: 30 }, cooldownInfo), false);
	assert.match(interaction.sent[0].content, /`cmd`/);
	assert.match(interaction.sent[0].content, /<t:\d+:R>/);
});

test("ownerOnly blocks non-developers and allows developers", async () => {
	const blocked = createInteraction();

	assert.equal(await passesGuards(blocked, { ownerOnly: true }, cooldownInfo), false);
	assert.equal(blocked.sent.length, 1);

	config.developers.push("100");

	try {
		assert.equal(await passesGuards(createInteraction(), { ownerOnly: true }, cooldownInfo), true);
	} finally {
		config.developers.pop();
	}
});

test("developers list uses exact match", async () => {
	config.developers.push("1000");

	try {
		assert.equal(await passesGuards(createInteraction(), { ownerOnly: true }, cooldownInfo), false);
	} finally {
		config.developers.pop();
	}
});

test("missing bot permissions are reported, also when there is no guild", async () => {
	const interaction = createInteraction();

	assert.equal(await passesGuards(interaction, { bot_permissions: ["ManageMessages"] }, cooldownInfo), false);
	assert.match(interaction.sent[0].content, /ManageMessages/);
});

test("empty bot_permissions do not require a guild", async () => {
	assert.equal(await passesGuards(createInteraction(), { bot_permissions: [] }, cooldownInfo), true);
});

test("uses followUp when the interaction was already acknowledged", async () => {
	const interaction = createInteraction({ deferred: true });

	await passesGuards(interaction, { cooldown: 30 }, cooldownInfo);
	await passesGuards(interaction, { cooldown: 30 }, cooldownInfo);

	assert.equal(interaction.sent.length, 1);
});

test("findComponents matches by id, regexp and type", () => {
	const button = { customId: "a", type: "button" };
	const modal = { customId: "a", type: "modalSubmit" };
	const regexp = { customId: /^page_\d+$/, type: "button" };
	const client = { components: new Map([["a", [button, modal]], [regexp.customId, [regexp]]]) };

	assert.deepEqual(findComponents(client, "button", "a"), [button]);
	assert.deepEqual(findComponents(client, "modalSubmit", "a"), [modal]);
	assert.deepEqual(findComponents(client, "button", "page_12"), [regexp]);
	assert.deepEqual(findComponents(client, "button", "nope"), []);
});
