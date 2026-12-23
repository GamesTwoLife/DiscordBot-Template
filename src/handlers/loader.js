import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * @param {string} directory
 * @returns {Promise<string[]>}
 */
export const listFolders = async (directory) => {
	const entries = await readdir(directory, { withFileTypes: true });

	return entries.filter(entry => entry.isDirectory() && !entry.name.startsWith(".")).map(entry => entry.name);
};

/**
 * @param {string} directory
 * @returns {Promise<string[]>}
 */
export const listScripts = async (directory) => {
	const entries = await readdir(directory, { withFileTypes: true });

	return entries.filter(entry => entry.isFile() && entry.name.endsWith(".js")).map(entry => entry.name);
};

/**
 * @param {string} path Absolute path
 * @param {boolean} [fresh] Bypass the ES module cache (used by hot reload; old module versions stay in memory until restart)
 */
export const importDefault = async (path, fresh = false) => {
	const url = pathToFileURL(path);

	if (fresh) url.searchParams.set("update", String(Date.now()));

	const module = await import(url.href);

	return module.default;
};

/**
 * Imports every `<directory>/<folder>/*.js`. A broken file is logged and does not stop the others.
 * @param {string} directory
 * @param {(module: any, folder: string, file: string) => void} register
 * @param {{ log: import("pino").Logger, fresh?: boolean }} options
 * @returns {Promise<{ loaded: number, failed: number }>}
 */
export const loadModules = async (directory, register, { log, fresh = false }) => {
	let loaded = 0;
	let failed = 0;

	for (const folder of await listFolders(directory)) {
		for (const file of await listScripts(join(directory, folder))) {
			try {
				register(await importDefault(join(directory, folder, file), fresh), folder, file);
				loaded++;
			} catch (error) {
				failed++;
				log.error({ err: error, folder, file }, "Error loading a file");
			}
		}
	}

	return { loaded, failed };
};

/**
 * @template K, V
 * @param {Map<K, V>} target
 * @param {Map<K, V>} source
 */
export const replaceEntries = (target, source) => {
	target.clear();

	for (const [key, value] of source) target.set(key, value);
};
