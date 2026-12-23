import { Collection } from "discord.js";
import config from "../../config.js";

import { createLogger } from "./logger.js";

const log = createLogger("cooldown");

/**
 * The cooldown is stored in Redis (atomic `SET NX PX`), so it is shared between shards and survives restarts.
 * When Redis is not available the in-memory `client.cooldowns` collection is used as a fallback.
 * @param {import("../../types/index.d.ts").MainClient} client
 * @param {string} key Command / component identifier
 * @param {string} userId
 * @param {number} seconds Cooldown duration
 * @returns {Promise<number>} `0` if the action is allowed (and the cooldown has started), otherwise the timestamp (ms) when it expires
 */
export const useCooldown = async (client, key, userId, seconds) => {
	const duration = Math.max(1, Math.round(seconds * 1000));

	if (client.redis?.status === "ready") {
		try {
			const redisKey = `${config.redisPrefix}cooldown:${key}:${userId}`;
			const created = await client.redis.set(redisKey, "1", "PX", duration, "NX");

			if (created === "OK") return 0;

			const remaining = await client.redis.pttl(redisKey);

			// -2: expired between the two commands, -1: no TTL (should never happen), both mean "try again"
			if (remaining < 0) return useCooldown(client, key, userId, seconds);

			return Date.now() + remaining;
		} catch (error) {
			log.error({ err: error }, "Redis failed, using the in-memory fallback");
		}
	}

	return useMemoryCooldown(client.cooldowns, key, userId, duration);
};

/**
 * @param {Collection<string, Collection<string, number>>} cooldowns
 * @param {string} key
 * @param {string} userId
 * @param {number} duration
 * @returns {number}
 */
export const useMemoryCooldown = (cooldowns, key, userId, duration) => {
	if (!cooldowns.has(key)) cooldowns.set(key, new Collection());

	const timestamps = cooldowns.get(key);
	const now = Date.now();
	const expiresAt = timestamps.get(userId) ?? 0;

	if (now < expiresAt) return expiresAt;

	timestamps.set(userId, now + duration);
	setTimeout(() => timestamps.delete(userId), duration).unref();

	return 0;
};
