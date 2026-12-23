import { createClient } from "./helpers.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { Collection } from "discord.js";
import Command from "../src/handlers/Command.js";
import Component from "../src/handlers/Component.js";
import PrefixCommand from "../src/handlers/PrefixCommand.js";
import { initI18n } from "../src/utils/i18n.js";

before(initI18n);

test("reloading replaces the loaded commands and components without duplicates", async () => {
	const client = createClient({ prefixCommands: new Collection() });

	const first = await Command(client);
	const firstComponents = await Component(client);
	const names = [...client.commands.keys()].sort();
	const handlers = [...client.components.values()].flat().length;

	const second = await Command(client, { fresh: true });
	const secondComponents = await Component(client, { fresh: true });
	await PrefixCommand(client, { fresh: true });

	assert.equal(first.failed + second.failed + firstComponents.failed + secondComponents.failed, 0);
	assert.deepEqual([...client.commands.keys()].sort(), names);
	assert.equal([...client.components.values()].flat().length, handlers);
	assert.equal(secondComponents.loaded, firstComponents.loaded);
	assert.ok(client.prefixCommands.size >= 2);
});

test("a reloaded command is a fresh module instance", async () => {
	const client = createClient();

	await Command(client);
	const previous = client.commands.get("ping");

	await Command(client, { fresh: true });

	assert.notEqual(client.commands.get("ping"), previous);
});
