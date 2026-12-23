import { DataTypes } from "sequelize";

export const up = async ({ context: queryInterface }) => {
	const guilds = await queryInterface.describeTable("Guilds");

	if (!guilds.locale) await queryInterface.addColumn("Guilds", "locale", { type: DataTypes.STRING, allowNull: true });

	await queryInterface.createTable("UserSettings", {
		id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
		userId: { type: DataTypes.STRING, allowNull: false },
		locale: { type: DataTypes.STRING, allowNull: true },
		createdAt: { type: DataTypes.DATE, allowNull: false },
		updatedAt: { type: DataTypes.DATE, allowNull: false },
	});
	await queryInterface.addIndex("UserSettings", ["userId"], { name: "unique_user_settings", unique: true });
};

export const down = async ({ context: queryInterface }) => {
	await queryInterface.dropTable("UserSettings");
	await queryInterface.removeColumn("Guilds", "locale");
};
