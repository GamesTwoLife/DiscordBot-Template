import { Sequelize } from "sequelize";
import config from "../../config.js";

/** @type {Sequelize | undefined} */
let sequelize;

if (config.postgresUri) {
	sequelize = new Sequelize(config.postgresUri, {
		dialect: "postgres",
		logging: false,
	});
} else {
	sequelize = new Sequelize({
		dialect: 'sqlite',
		storage: config.sqlitePath,
		logging: false,
	});
}

export default sequelize;
