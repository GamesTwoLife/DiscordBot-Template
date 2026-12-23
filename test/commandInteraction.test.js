import { createClient, createInteraction } from "./helpers.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { Collection } from "discord.js";
import commandEvent from "../src/events/Interaction/commandInteraction.js";
import { initI18n } from "../src/utils/i18n.js";

before(initI18n);

const run = async ({ slash, commands, client = createClient({ commands: new Collection(commands) }), subcommand = null }) => {
	const interaction = createInteraction({
		client,
		commandName: "demo",
		isChatInputCommand: () => slash,
		isContextMenuCommand: () => !slash,
		// Context menu commands have no subcommands.
		options: slash ? { getSubcommand: () => subcommand } : {},
	});

	await commandEvent.execute(interaction);

	return { interaction, client };
};

for (const slash of [true, false]) {
	const kind = slash ? "slash" : "context menu";

	test(`${kind} commands are executed, unknown and broken ones are answered`, async () => {
		let calls = 0;

		await run({ slash, commands: [["demo", { options: {}, execute: () => calls++ }]] });
		assert.equal(calls, 1);

		assert.equal((await run({ slash, commands: [] })).interaction.sent.length, 1);
		assert.equal((await run({ slash, commands: [["demo", { options: {}, execute: () => { throw new Error("boom"); } }]] })).interaction.sent.length, 1);
	});
}

test("every subcommand has its own cooldown", async () => {
	const called = [];
	const { client } = await run({ slash: true, subcommand: "a", commands: [["demo", { options: { cooldown: 30 }, execute: () => called.push("run") }]] });

	await run({ slash: true, subcommand: "b", client });
	const { interaction } = await run({ slash: true, subcommand: "a", client });

	assert.equal(called.length, 2);
	assert.match(interaction.sent[0].content, /`demo a`/);
});
