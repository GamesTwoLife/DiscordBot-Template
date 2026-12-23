import { createClient } from "./helpers.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { Collection } from "discord.js";
import config from "../config.js";
import { parsePrefixCommand } from "../src/utils/prefix.js";
import { findPrefixCommand } from "../src/handlers/PrefixCommand.js";
import PrefixCommand from "../src/handlers/PrefixCommand.js";
import { initI18n } from "../src/utils/i18n.js";
import messageCreate from "../src/events/Message/messageCreate.js";

before(initI18n);

test("parsePrefixCommand splits name and arguments", () => {
	assert.deepEqual(parsePrefixCommand("!Ping  a  b", "!"), { name: "ping", args: ["a", "b"] });
	assert.equal(parsePrefixCommand("hello", "!"), null);
	assert.equal(parsePrefixCommand("!", "!"), null);
	assert.equal(parsePrefixCommand("! ping", "!"), null);
});

test("findPrefixCommand matches names and aliases", () => {
	const ping = { name: "ping", aliases: ["pong"] };
	const commands = new Collection([["ping", ping]]);

	assert.equal(findPrefixCommand(commands, "PING"), ping);
	assert.equal(findPrefixCommand(commands, "pong"), ping);
	assert.equal(findPrefixCommand(commands, "x"), undefined);
});

test("the handler loads the bundled prefix commands", async () => {
	const client = createClient({ prefixCommands: new Collection() });
	const result = await PrefixCommand(client);

	assert.deepEqual(result.failed, 0);
	assert.ok(client.prefixCommands.has("ping") && client.prefixCommands.has("help"));
});

const createMessage = (content, overrides = {}) => {
	const replies = [];

	return {
		replies,
		content,
		author: { id: "100", bot: false, toString: () => "<@100>" },
		guildId: "g1",
		guild: { preferredLocale: "en-US" },
		inGuild: () => true,
		reply: async payload => replies.push(payload),
		...overrides,
	};
};

const withEnabled = async (callback) => {
	config.features.messageCommands.enabled = true;

	try {
		await callback();
	} finally {
		config.features.messageCommands.enabled = false;
	}
};

test("messageCreate ignores messages when the feature is disabled", async () => {
	const executed = [];
	const client = createClient({ prefixCommands: new Collection([["x", { name: "x", execute: async () => executed.push(1) }]]) });

	await messageCreate.execute(createMessage("!x"), client);

	assert.equal(executed.length, 0);
});

test("messageCreate runs a command, applies the cooldown and the owner check", async () => {
	await withEnabled(async () => {
		const executed = [];
		const client = createClient({
			prefixCommands: new Collection([
				["x", { name: "x", cooldown: 30, execute: async (message, args) => executed.push(args) }],
				["secret", { name: "secret", ownerOnly: true, execute: async () => executed.push("secret") }],
			]),
		});

		await messageCreate.execute(createMessage("!x one"), client);
		const limited = createMessage("!x two");

		await messageCreate.execute(limited, client);
		await messageCreate.execute(createMessage("!secret"), client);
		await messageCreate.execute(createMessage("!x", { author: { id: "1", bot: true } }), client);
		await messageCreate.execute(createMessage("!unknown"), client);

		assert.deepEqual(executed, [["one"]]);
		assert.match(limited.replies[0].content, /<t:\d+:R>/);
	});
});

test("messageCreate reports a failing command to the user", async () => {
	await withEnabled(async () => {
		const client = createClient({ prefixCommands: new Collection([["boom", { name: "boom", execute: async () => { throw new Error("boom"); } }]]) });
		const message = createMessage("!boom");

		await messageCreate.execute(message, client);

		assert.equal(message.replies.length, 1);
	});
});
