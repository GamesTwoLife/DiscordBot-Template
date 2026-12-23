import { join } from "node:path";
import { loadModules } from "./loader.js";
import { createLogger } from "../utils/logger.js";

const log = createLogger("events");
const basePath = join(import.meta.dirname, "../events");
const restEvents = ["restDebug", "handlerSweep", "hashSweep", "invalidRequestWarning", "rateLimited", "response"];

/** @param {import("./../../types/index.d.ts").MainClient} client */
export default client => loadModules(basePath, (event, folder, file) => {
	/** @type {import("node:events").EventEmitter} */
	const emitter = restEvents.includes(event.name) ? client.rest : client;
	const register = event.once ? emitter.once : emitter.on;

	register.call(emitter, event.name, (...args) => {
		// Async listeners must never create an unhandled rejection: log the error instead.
		Promise.resolve(event.execute(...args, client)).catch(error => log.error({ err: error, event: event.name, file }, "Event handler failed"));
	});
}, { log });
