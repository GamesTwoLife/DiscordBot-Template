import { join } from "node:path";
import { loadModules, replaceEntries } from "./loader.js";
import { createLogger } from "../utils/logger.js";

const log = createLogger("prefix-commands");
const basePath = join(import.meta.dirname, "../prefixCommands");

/**
 * @param {import("./../../types/index.d.ts").MainClient} client
 * @param {{ fresh?: boolean }} [options]
 * @returns {Promise<{ loaded: number, failed: number }>}
 */
export default async (client, { fresh = false } = {}) => {
	/** @type {Map<string, import("./../../types/index.d.ts").PrefixCommand>} */
	const commands = new Map();
	const { failed } = await loadModules(basePath, (command, folder) => {
		command.folder = folder;
		commands.set(command.name, command);
	}, { log, fresh });

	replaceEntries(client.prefixCommands, commands);

	return { loaded: commands.size, failed };
};

/**
 * @param {import("discord.js").Collection<string, import("./../../types/index.d.ts").PrefixCommand>} commands
 * @param {string} name
 */
export const findPrefixCommand = (commands, name) => {
	const lower = name.toLowerCase();

	return commands.get(lower) ?? commands.find(command => command.aliases?.includes(lower));
};
