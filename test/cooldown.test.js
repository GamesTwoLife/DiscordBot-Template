import { createClient, FakeRedis } from "./helpers.js";
import test from "node:test";
import assert from "node:assert/strict";
import { useCooldown } from "../src/utils/cooldown.js";

test("redis: first use is allowed, second returns expiration time", async () => {
	const client = createClient();

	assert.equal(await useCooldown(client, "ping", "1", 10), 0);

	const expiresAt = await useCooldown(client, "ping", "1", 10);

	assert.ok(expiresAt > Date.now() && expiresAt <= Date.now() + 10_000);
});

test("cooldowns are separate per user and per key", async () => {
	const client = createClient();

	assert.equal(await useCooldown(client, "ping", "1", 10), 0);
	assert.equal(await useCooldown(client, "ping", "2", 10), 0);
	assert.equal(await useCooldown(client, "other", "1", 10), 0);
});

test("cooldown ends after the duration", async () => {
	const client = createClient();

	assert.equal(await useCooldown(client, "ping", "1", 0.05), 0);
	await new Promise(resolve => setTimeout(resolve, 80));
	assert.equal(await useCooldown(client, "ping", "1", 0.05), 0);
});

test("falls back to memory when redis is not ready", async () => {
	const client = createClient({ redis: Object.assign(new FakeRedis(), { status: "connecting" }) });

	assert.equal(await useCooldown(client, "ping", "1", 10), 0);
	assert.ok(await useCooldown(client, "ping", "1", 10) > Date.now());
	assert.equal(client.redis.store.size, 0);
});

test("falls back to memory when redis throws", async () => {
	const redis = new FakeRedis();

	redis.set = async () => {
		throw new Error("boom");
	};

	const client = createClient({ redis });
	const originalError = console.error;

	console.error = () => null;

	try {
		assert.equal(await useCooldown(client, "ping", "1", 10), 0);
		assert.ok(await useCooldown(client, "ping", "1", 10) > Date.now());
	} finally {
		console.error = originalError;
	}
});
