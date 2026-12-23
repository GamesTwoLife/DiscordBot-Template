import { createInteraction } from "./helpers.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import config from "../config.js";
import { db } from "../db/index.js";
import { initI18n } from "../src/utils/i18n.js";
import { migrateUp } from "../db/migrator.js";
let timely;

before(async () => {
	await initI18n();
	// Commands call t() while being imported, so translations must be ready first.
	({ default: timely } = await import("../src/commands/economy/timely.js"));
	await migrateUp();
});

const createTimelyInteraction = () => {
	const interaction = createInteraction({
		guild: { id: "g1" },
		member: { id: "u1", toString: () => "<@u1>", displayAvatarURL: () => "https://example.com/a.png" },
		deferReply: async () => null,
		editReply: async payload => interaction.sent.push(payload),
	});

	interaction.client.db = db;
	interaction.client.config = config;

	return interaction;
};

const textOf = payload => JSON.stringify(payload.components[0].toJSON());

test("first claim pays a reward inside the configured range", async () => {
	const interaction = createTimelyInteraction();

	await timely.execute(interaction);

	const user = await db.User.findOne({ where: { guildId: "g1", userId: "u1" } });
	const { min, max } = config.economy.timely;

	assert.ok(user.balance >= min && user.balance <= max);
	assert.ok(user.lastTimely instanceof Date);
	assert.match(textOf(interaction.sent[0]), /<t:\d+:R>/);
	assert.doesNotMatch(textOf(interaction.sent[0]), /NaN/);
});

test("second claim is refused and does not change the balance", async () => {
	const before = (await db.User.findOne({ where: { guildId: "g1", userId: "u1" } })).balance;
	const interaction = createTimelyInteraction();

	await timely.execute(interaction);

	const after = (await db.User.findOne({ where: { guildId: "g1", userId: "u1" } })).balance;

	assert.equal(after, before);
	assert.doesNotMatch(textOf(interaction.sent[0]), /NaN/);
});

test("claim is available again after the cooldown", async () => {
	const user = await db.User.findOne({ where: { guildId: "g1", userId: "u1" } });
	const balance = user.balance;

	user.lastTimely = new Date(Date.now() - (config.economy.timely.cooldownHours * 3600_000 + 1000));
	await user.save();

	await timely.execute(createTimelyInteraction());

	assert.ok((await user.reload()).balance > balance);
});
