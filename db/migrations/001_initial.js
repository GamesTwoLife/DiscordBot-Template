import { DataTypes } from "sequelize";

// Databases created by the old `sequelize.sync()` already contain these tables, so every step checks that first.

export const up = async ({ context: queryInterface }) => {
	const tables = (await queryInterface.showAllTables()).map(table => (typeof table === "string" ? table : table.tableName));

	if (!tables.includes("Guilds")) {
		await queryInterface.createTable("Guilds", {
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
			guildId: { type: DataTypes.STRING, allowNull: false },
			createdAt: { type: DataTypes.DATE, allowNull: false },
			updatedAt: { type: DataTypes.DATE, allowNull: false },
		});
		await queryInterface.addIndex("Guilds", ["guildId"], { name: "unique_guild", unique: true });
	}

	if (!tables.includes("Users")) {
		await queryInterface.createTable("Users", {
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
			guildId: { type: DataTypes.STRING, allowNull: false },
			userId: { type: DataTypes.STRING, allowNull: false },
			balance: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
			lastTimely: { type: DataTypes.DATE, allowNull: true },
			createdAt: { type: DataTypes.DATE, allowNull: false },
			updatedAt: { type: DataTypes.DATE, allowNull: false },
		});
		await queryInterface.addIndex("Users", ["guildId", "userId"], { name: "unique_user_in_guild", unique: true });
	}
};

export const down = async ({ context: queryInterface }) => {
	await queryInterface.dropTable("Users");
	await queryInterface.dropTable("Guilds");
};
