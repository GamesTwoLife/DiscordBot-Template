import { join } from "node:path";
import { loadModules, replaceEntries } from "./loader.js";
import { createLogger } from "../utils/logger.js";

const log = createLogger("commands");
const basePath = join(import.meta.dirname, "../commands");

/**
 * @param {import("./../../types/index.d.ts").MainClient} client
 * @param {{ fresh?: boolean }} [options]
 * @returns {Promise<{ loaded: number, failed: number }>}
 */
export default async (client, { fresh = false } = {}) => {
	/** @type {Map<string, import("./../../types/index.d.ts").Command>} */
	const commands = new Map();
	const { failed } = await loadModules(basePath, (command, folder) => {
		command.folder = folder;
		commands.set(command.data.name, command);
	}, { log, fresh });

	replaceEntries(client.commands, commands);

	return { loaded: commands.size, failed };
};
