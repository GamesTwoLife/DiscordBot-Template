import { createClient, FakeRedis } from "./helpers.js";
import test from "node:test";
import assert from "node:assert/strict";
import { applyLocale, isSupportedLocale, resolveLocale, setLocale } from "../src/utils/locale.js";

const createDb = ({ users = {}, guilds = {} } = {}) => {
	const model = (rows, key) => ({
		reads: 0,
		findOne: async function({ where }) {
			this.reads++;
			return rows[where[key]] ? { locale: rows[where[key]] } : null;
		},
		findOrCreate: async ({ where }) => [{ update: async ({ locale }) => { rows[where[key]] = locale; } }],
	});

	return { UserSettings: model(users, "userId"), Guild: model(guilds, "guildId") };
};

test("isSupportedLocale only accepts translated languages", () => {
	assert.equal(isSupportedLocale("uk"), true);
	assert.equal(isSupportedLocale("xx"), false);
	assert.equal(isSupportedLocale(null), false);
});

test("user preference beats server preference, which beats the Discord language", async () => {
	const client = createClient({ db: createDb({ users: { u1: "uk" }, guilds: { g1: "uk" } }) });

	assert.equal(await resolveLocale(client, { userId: "u1", guildId: "g1", fallback: "en-US" }), "uk");
	assert.equal(await resolveLocale(createClient({ db: createDb({ guilds: { g1: "uk" } }) }), { userId: "u2", guildId: "g1", fallback: "en-US" }), "uk");
	assert.equal(await resolveLocale(createClient({ db: createDb() }), { userId: "u3", guildId: "g1", fallback: "en-US" }), "en-US");
});

test("unsupported stored values are ignored", async () => {
	const client = createClient({ db: createDb({ users: { u1: "xx" } }) });

	assert.equal(await resolveLocale(client, { userId: "u1", fallback: "en-US" }), "en-US");
});

test("preferences are cached in redis", async () => {
	const client = createClient({ db: createDb({ users: { u1: "uk" } }) });

	await resolveLocale(client, { userId: "u1" });
	await resolveLocale(client, { userId: "u1" });

	assert.equal(client.db.UserSettings.reads, 1);
});

test("works without redis", async () => {
	const client = createClient({ db: createDb({ users: { u1: "uk" } }), redis: Object.assign(new FakeRedis(), { status: "end" }) });

	assert.equal(await resolveLocale(client, { userId: "u1" }), "uk");
	assert.equal(await resolveLocale(client, { userId: "u1" }), "uk");
	assert.equal(client.db.UserSettings.reads, 2);
});

test("a database failure falls back to the Discord language", async () => {
	const client = createClient({ db: { UserSettings: { findOne: async () => { throw new Error("db down"); } }, Guild: { findOne: async () => null } } });

	assert.equal(await resolveLocale(client, { userId: "u1", fallback: "uk" }), "uk");
});

test("setLocale stores the value, refreshes the cache and validates the language", async () => {
	const users = {};
	const client = createClient({ db: createDb({ users }) });

	await setLocale(client, "user", "u1", "uk");
	assert.equal(users.u1, "uk");
	assert.equal(await resolveLocale(client, { userId: "u1" }), "uk");
	assert.equal(client.db.UserSettings.reads, 0, "served from the refreshed cache");

	await setLocale(client, "user", "u1", null);
	assert.equal(await resolveLocale(client, { userId: "u1", fallback: "en-US" }), "en-US");

	await assert.rejects(() => setLocale(client, "user", "u1", "xx"), RangeError);
});

test("applyLocale overwrites interaction.locale", async () => {
	const interaction = { client: createClient({ db: createDb({ users: { u1: "uk" } }) }), user: { id: "u1" }, guildId: null, locale: "en-US" };

	await applyLocale(interaction);

	assert.equal(interaction.locale, "uk");
});
