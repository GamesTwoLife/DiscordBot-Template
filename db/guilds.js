import { DataTypes } from "sequelize";

/** @param {import("sequelize").Sequelize} sequelize */
export const GuildModel = (sequelize) => {
	return sequelize.define("Guild", {
		guildId: {
			type: DataTypes.STRING,
			allowNull: false,
		},
		locale: {
			type: DataTypes.STRING,
			allowNull: true,
		},
		welcomeChannelId: {
			type: DataTypes.STRING,
			allowNull: true,
		},
		welcomeMessage: {
			type: DataTypes.TEXT,
			allowNull: true,
		},
	}, {
		indexes: [
			{
				name: "unique_guild",
				unique: true,
				fields: ["guildId"],
			},
		],
	});
};
