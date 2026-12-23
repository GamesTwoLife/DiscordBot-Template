import "./helpers.js";
import test from "node:test";
import assert from "node:assert/strict";
import { db } from "../db/index.js";
import { migrator, migrateUp } from "../db/migrator.js";

const models = () => Object.values(db).filter(value => value.tableName);
const tableNames = async () => (await db.sequelize.getQueryInterface().showAllTables()).map(t => (typeof t === "string" ? t : t.tableName));

test("migrations create every table used by the models", async () => {
	const executed = await migrateUp();

	assert.deepEqual(executed, ["001_initial.js", "002_locales.js", "003_features.js", "004_temp_voice_status.js"]);

	const tables = await tableNames();

	for (const model of models()) {
		assert.ok(tables.includes(model.tableName), `${model.tableName} is missing`);
	}
});

test("model columns match the migrated schema", async () => {
	for (const model of models()) {
		const columns = Object.keys(await db.sequelize.getQueryInterface().describeTable(model.tableName));

		for (const attribute of Object.keys(model.rawAttributes)) {
			assert.ok(columns.includes(attribute), `${model.tableName}.${attribute} is missing in the migrations`);
		}
	}
});

test("running the migrations again does nothing", async () => {
	assert.deepEqual(await migrateUp(), []);
});

test("migrations can be reverted and applied again", async () => {
	await migrator.down({ to: 0 });
	assert.ok(!(await tableNames()).includes("Users"));

	assert.equal((await migrateUp()).length, 4);
	assert.ok((await tableNames()).includes("ReactionRoles"));
});
