import { DataTypes } from "sequelize";

/** @param {import("sequelize").Sequelize} sequelize */
export const TempVoiceLobbyModel = (sequelize) => {
	return sequelize.define("TempVoiceLobby", {
		guildId: { type: DataTypes.STRING, allowNull: false },
		channelId: { type: DataTypes.STRING, allowNull: false },
		status: { type: DataTypes.TEXT, allowNull: true },
	}, {
		indexes: [
			{
				name: "unique_temp_voice_lobby",
				unique: true,
				fields: ["channelId"],
			},
		],
	});
};

/** @param {import("sequelize").Sequelize} sequelize */
export const TempVoiceChannelModel = (sequelize) => {
	return sequelize.define("TempVoiceChannel", {
		guildId: { type: DataTypes.STRING, allowNull: false },
		channelId: { type: DataTypes.STRING, allowNull: false },
		ownerId: { type: DataTypes.STRING, allowNull: false },
	}, {
		indexes: [
			{
				name: "unique_temp_voice_channel",
				unique: true,
				fields: ["channelId"],
			},
		],
	});
};
