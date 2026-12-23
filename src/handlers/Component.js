import { join } from "node:path";
import { listFolders, loadModules, replaceEntries } from "./loader.js";
import { createLogger } from "../utils/logger.js";

const log = createLogger("components");
const basePath = join(import.meta.dirname, "../components");

/**
 * @param {import("./../../types/index.d.ts").MainClient} client
 * @param {{ fresh?: boolean }} [options]
 * @returns {Promise<{ loaded: number, failed: number }>}
 */
export default async (client, { fresh = false } = {}) => {
	/** @type {Map<string | RegExp, import("./../../types/index.d.ts").Component[]>} */
	const components = new Map();
	const total = { loaded: 0, failed: 0 };

	for (const type of await listFolders(basePath)) {
		const { loaded, failed } = await loadModules(join(basePath, type), (component) => {
			components.set(component.customId, [...components.get(component.customId) ?? [], component]);
		}, { log, fresh });

		total.loaded += loaded;
		total.failed += failed;
	}

	replaceEntries(client.components, components);

	return total;
};
