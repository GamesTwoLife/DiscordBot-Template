import { Umzug, SequelizeStorage } from "umzug";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname } from "node:path";
import sequelize from "../src/handlers/database.js";
import { createLogger } from "../src/utils/logger.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const log = createLogger("migrations");

/** @param {"info" | "warn" | "error" | "debug"} level */
const write = level => (entry) => {
	const { event, name, durationSeconds, ...rest } = entry;
	const duration = durationSeconds === undefined ? "" : ` (${durationSeconds} s)`;

	log[level](rest, event ? `${name ?? ""} ${event}${duration}`.trim() : "Migration message");
};

export const migrator = new Umzug({
	migrations: {
		glob: ["migrations/*.js", { cwd: __dirname }],
		resolve: ({ name, path }) => ({
			name,
			up: async (params) => (await import(pathToFileURL(path).href)).up(params),
			down: async (params) => (await import(pathToFileURL(path).href)).down(params),
		}),
	},
	context: sequelize.getQueryInterface(),
	storage: new SequelizeStorage({ sequelize }),
	logger: { info: write("info"), warn: write("warn"), error: write("error"), debug: write("debug") },
});

/** @returns {Promise<string[]>} names of the executed migrations */
export const migrateUp = async () => (await migrator.up()).map(migration => migration.name);
