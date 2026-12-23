import { createHash } from "node:crypto";
import { REST, Routes } from "discord.js";
import config from "./../../config.js";
import { createLogger } from "../utils/logger.js";

const log = createLogger("slash-update");

/** @param {import("discord.js").Collection<string, import("./../../types/index.d.ts").Command>} commands */
export const buildPayloads = (commands) => ({
	guild: commands.filter(command => command.options?.devGuildOnly === true).map(command => command.data.toJSON()),
	global: commands.filter(command => command.options?.devGuildOnly !== true).map(command => command.data.toJSON()),
});

/**
 * @param {ReturnType<typeof buildPayloads>} payloads
 * @returns {string}
 */
export const hashPayloads = (payloads) => createHash("sha256").update(JSON.stringify(payloads)).digest("hex");

/**
 * @param {import("./../../types/index.d.ts").MainClient} client
 * @param {{ force?: boolean, rest?: Pick<REST, "put"> }} [options]
 * @returns {Promise<"updated" | "unchanged" | "failed">}
 */
export default async (client, { force = false, rest = new REST({ version: "10" }).setToken(config.token) } = {}) => {
	try {
		const payloads = buildPayloads(client.commands);
		const hash = hashPayloads(payloads);
		const hashKey = `${config.redisPrefix}commands:hash:${config.clientId}`;
		const redis = client.redis?.status === "ready" ? client.redis : null;

		if (!force && redis && await redis.get(hashKey) === hash) {
			log.info("Commands have not changed since the last registration, skipping.");

			return "unchanged";
		}

		log.info(`Registering ${payloads.global.length} global and ${payloads.guild.length} guild commands.`);

		// Both calls always run, so commands moved between the dev server and global scope never stay registered twice.
		await Promise.all([
			rest.put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body: payloads.guild }),
			rest.put(Routes.applicationCommands(config.clientId), { body: payloads.global }),
		]);

		await redis?.set(hashKey, hash);
		log.info("Commands were registered successfully.");

		return "updated";
	} catch (error) {
		log.error({ err: error }, "Failed to register the commands");

		return "failed";
	}
};
