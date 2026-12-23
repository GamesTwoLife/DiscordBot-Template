import "./helpers.js";
import test from "node:test";
import assert from "node:assert/strict";
import { parseEnv, parseList, parseNumber } from "../config.js";

const valid = { DISCORD_TOKEN: "token", CLIENT_ID: "123456789012345678", GUILD_ID: "123456789012345679" };

test("parseList understands comma separated and JSON-like lists", () => {
	assert.deepEqual(parseList("1, 2 ,3"), ["1", "2", "3"]);
	assert.deepEqual(parseList('["1","2"]'), ["1", "2"]);
	assert.deepEqual(parseList(""), []);
	assert.deepEqual(parseList(undefined), []);
});

test("parseList result does not match by substring", () => {
	assert.equal(parseList("123456").includes("12"), false);
});

test("parseNumber falls back for invalid or non-positive values", () => {
	assert.equal(parseNumber("10", 5), 10);
	assert.equal(parseNumber("abc", 5), 5);
	assert.equal(parseNumber("0", 5), 5);
	assert.equal(parseNumber(undefined, 5), 5);
});

test("parseEnv applies defaults to a minimal environment", () => {
	const config = parseEnv(valid);

	assert.equal(config.defaultLocale, "en");
	assert.equal(config.defaultCooldown, 5);
	assert.equal(config.features.messageCommands.enabled, false);
	assert.equal(config.features.messageCommands.prefix, "!");
	assert.equal(config.redisPrefix, "bot:");
	assert.deepEqual(config.developers, []);
});

test("parseEnv reads optional values and treats empty ones as missing", () => {
	const config = parseEnv({ ...valid, CHANNEL_ID: "", DEVELOPERS: "111111111111111111,222222222222222222", ENABLE_MESSAGE_COMMANDS: "true", MESSAGE_PREFIX: "?", TIMELY_MIN: "10", TIMELY_MAX: "20", DEFAULT_LOCALE: "uk" });

	assert.equal(config.channelId, undefined);
	assert.equal(config.developers.length, 2);
	assert.equal(config.features.messageCommands.enabled, true);
	assert.equal(config.features.messageCommands.prefix, "?");
	assert.deepEqual([config.economy.timely.min, config.economy.timely.max, config.defaultLocale], [10, 20, "uk"]);
});

test("parseEnv reports every problem at once", () => {
	assert.throws(() => parseEnv({ CLIENT_ID: "abc" }), (error) => {
		assert.match(error.message, /DISCORD_TOKEN/);
		assert.match(error.message, /CLIENT_ID/);
		assert.match(error.message, /GUILD_ID/);
		return true;
	});
});

test("parseEnv rejects invalid values", () => {
	for (const extra of [{ POSTGRES_URL: "mysql://x" }, { REDIS_URL: "http://x" }, { DEFAULT_LOCALE: "xx" }, { TIMEZONE: "Mars/Base" }, { PRESENCE_STATUS: "sleeping" }, { LOG_LEVEL: "loud" }, { ENABLE_GUILD_MEMBERS: "yes" }, { MESSAGE_PREFIX: "toolong" }]) {
		assert.throws(() => parseEnv({ ...valid, ...extra }), /Invalid environment configuration/, JSON.stringify(extra));
	}
});

test("parseEnv rejects TIMELY_MIN greater than TIMELY_MAX", () => {
	assert.throws(() => parseEnv({ ...valid, TIMELY_MIN: "100", TIMELY_MAX: "10" }), /TIMELY_MIN/);
});

test("logs are colored in a terminal unless LOG_PRETTY says otherwise", () => {
	const original = process.stdout.isTTY;
	const pretty = (extra = {}) => parseEnv({ ...valid, ...extra }).log.pretty;

	try {
		process.stdout.isTTY = true;
		assert.equal(pretty(), true);
		assert.equal(pretty({ LOG_PRETTY: "false" }), false);

		process.stdout.isTTY = false;
		assert.equal(pretty(), false);
		assert.equal(pretty({ LOG_PRETTY: "true" }), true);
	} finally {
		process.stdout.isTTY = original;
	}
});
