import { migrator } from "./migrator.js";
import sequelize from "../src/handlers/database.js";

// Usage: node db/migrate.js [up | down | status]
const command = process.argv[2] ?? "up";

try {
	if (command === "up") {
		await migrator.up();
	} else if (command === "down") {
		await migrator.down();
	} else if (command === "status") {
		const executed = (await migrator.executed()).map(migration => migration.name);
		const pending = (await migrator.pending()).map(migration => migration.name);

		console.log({ executed, pending });
	} else {
		console.error(`Unknown command "${command}". Use: up | down | status`);
		process.exitCode = 1;
	}
} finally {
	await sequelize.close();
}
