import { createClient } from "./helpers.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { Collection, SlashCommandBuilder } from "discord.js";
import SlashUpdate, { buildPayloads, hashPayloads } from "../src/handlers/SlashUpdate.js";

const command = (name, devGuildOnly) => ({ data: new SlashCommandBuilder().setName(name).setDescription("d"), options: { devGuildOnly } });

const createRest = () => {
	const calls = [];

	return { calls, put: async (route, { body }) => calls.push({ route, body }) };
};

let commands;

before(() => {
	commands = new Collection([["a", command("a", true)], ["b", command("b", false)], ["c", command("c", undefined)]]);
});

test("commands are split into guild and global payloads", () => {
	const payloads = buildPayloads(commands);

	assert.deepEqual(payloads.guild.map(c => c.name), ["a"]);
	assert.deepEqual(payloads.global.map(c => c.name), ["b", "c"]);
});

test("the hash changes when a command changes", () => {
	const first = hashPayloads(buildPayloads(commands));
	const changed = new Collection(commands);

	changed.set("a", command("a2", true));

	assert.equal(first, hashPayloads(buildPayloads(commands)));
	assert.notEqual(first, hashPayloads(buildPayloads(changed)));
});

test("commands are registered once and skipped while unchanged", async () => {
	const client = createClient({ commands });
	const rest = createRest();

	assert.equal(await SlashUpdate(client, { rest }), "updated");
	assert.equal(rest.calls.length, 2, "guild and global registration");

	assert.equal(await SlashUpdate(client, { rest }), "unchanged");
	assert.equal(rest.calls.length, 2);

	assert.equal(await SlashUpdate(client, { rest, force: true }), "updated");
	assert.equal(rest.calls.length, 4);

	client.commands = new Collection([["a", command("renamed", true)]]);
	assert.equal(await SlashUpdate(client, { rest }), "updated");
});

test("without redis the commands are always registered", async () => {
	const client = createClient({ commands, redis: null });
	const rest = createRest();

	assert.equal(await SlashUpdate(client, { rest }), "updated");
	assert.equal(await SlashUpdate(client, { rest }), "updated");
	assert.equal(rest.calls.length, 4);
});

test("an API failure is reported and not remembered", async () => {
	const client = createClient({ commands });
	const failing = { put: async () => { throw new Error("429"); } };

	assert.equal(await SlashUpdate(client, { rest: failing }), "failed");
	assert.equal(await SlashUpdate(client, { rest: createRest() }), "updated");
});
