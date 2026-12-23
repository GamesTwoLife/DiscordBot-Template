import { DataTypes } from "sequelize";

const timestamps = {
	createdAt: { type: DataTypes.DATE, allowNull: false },
	updatedAt: { type: DataTypes.DATE, allowNull: false },
};
const id = { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false };

export const up = async ({ context: queryInterface }) => {
	await queryInterface.addColumn("Guilds", "welcomeChannelId", { type: DataTypes.STRING, allowNull: true });
	await queryInterface.addColumn("Guilds", "welcomeMessage", { type: DataTypes.TEXT, allowNull: true });

	await queryInterface.createTable("ReactionRoles", {
		id,
		guildId: { type: DataTypes.STRING, allowNull: false },
		channelId: { type: DataTypes.STRING, allowNull: false },
		messageId: { type: DataTypes.STRING, allowNull: false },
		emoji: { type: DataTypes.STRING, allowNull: false },
		roleId: { type: DataTypes.STRING, allowNull: false },
		...timestamps,
	});
	await queryInterface.addIndex("ReactionRoles", ["messageId", "emoji"], { name: "unique_reaction_role", unique: true });

	await queryInterface.createTable("TempVoiceLobbies", {
		id,
		guildId: { type: DataTypes.STRING, allowNull: false },
		channelId: { type: DataTypes.STRING, allowNull: false },
		...timestamps,
	});
	await queryInterface.addIndex("TempVoiceLobbies", ["channelId"], { name: "unique_temp_voice_lobby", unique: true });

	await queryInterface.createTable("TempVoiceChannels", {
		id,
		guildId: { type: DataTypes.STRING, allowNull: false },
		channelId: { type: DataTypes.STRING, allowNull: false },
		ownerId: { type: DataTypes.STRING, allowNull: false },
		...timestamps,
	});
	await queryInterface.addIndex("TempVoiceChannels", ["channelId"], { name: "unique_temp_voice_channel", unique: true });
};

export const down = async ({ context: queryInterface }) => {
	await queryInterface.dropTable("TempVoiceChannels");
	await queryInterface.dropTable("TempVoiceLobbies");
	await queryInterface.dropTable("ReactionRoles");
	await queryInterface.removeColumn("Guilds", "welcomeMessage");
	await queryInterface.removeColumn("Guilds", "welcomeChannelId");
};
