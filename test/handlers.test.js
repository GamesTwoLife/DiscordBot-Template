import { createClient } from "./helpers.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { initI18n } from "../src/utils/i18n.js";
import Command from "../src/handlers/Command.js";
import Component from "../src/handlers/Component.js";
import Event from "../src/handlers/Event.js";
import { Client, GatewayIntentBits } from "discord.js";

const client = Object.assign(new Client({ intents: [GatewayIntentBits.Guilds] }), createClient());

before(async () => {
	await initI18n();
	await Command(client);
	await Component(client);
	await Event(client);
});

test("all commands are loaded and serialize to valid Discord payloads", () => {
	assert.ok(client.commands.size >= 12);

	for (const [name, command] of client.commands) {
		const json = command.data.toJSON();

		assert.equal(json.name, name);
		assert.ok(command.options, `${name} has no options`);

		if (json.type === undefined || json.type === 1) {
			assert.ok(json.description && json.description.length <= 100, `${name} description is invalid`);
			assert.ok(!json.description.includes(":") || !/^(common|commands):/.test(json.description), `${name} description is an untranslated key`);
			assert.ok(json.description_localizations?.uk, `${name} has no uk localization`);
		}
	}
});

test("every subcommand and option is translated", () => {
	const check = (option, path) => {
		if (option.description !== undefined) {
			assert.doesNotMatch(option.description, /^(common|commands):/, `${path} is an untranslated key`);
			assert.ok(option.description_localizations?.uk, `${path} has no uk localization`);
		}

		option.options?.forEach(child => check(child, `${path} ${child.name}`));
	};

	for (const command of client.commands.values()) {
		const json = command.data.toJSON();

		if (json.type === undefined || json.type === 1) check(json, json.name);
	}
});

test("components are registered with a known type", () => {
	assert.ok(client.components.size > 0);

	for (const handlers of client.components.values()) {
		for (const handler of handlers) assert.ok(["button", "selectmenu", "menuAction", "modalSubmit"].includes(handler.type));
	}
});

test("event handlers are attached to the client", () => {
	assert.equal(client.listenerCount("interactionCreate"), 3);
	assert.equal(client.listenerCount("clientReady"), 1);
});
