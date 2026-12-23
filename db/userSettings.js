import { DataTypes } from "sequelize";

/** @param {import("sequelize").Sequelize} sequelize */
export const UserSettingsModel = (sequelize) => {
	return sequelize.define("UserSettings", {
		userId: {
			type: DataTypes.STRING,
			allowNull: false,
		},
		locale: {
			type: DataTypes.STRING,
			allowNull: true,
		},
	}, {
		indexes: [
			{
				name: "unique_user_settings",
				unique: true,
				fields: ["userId"],
			},
		],
	});
};
