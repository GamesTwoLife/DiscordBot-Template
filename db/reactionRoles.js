import { DataTypes } from "sequelize";

/** @param {import("sequelize").Sequelize} sequelize */
export const ReactionRoleModel = (sequelize) => {
	return sequelize.define("ReactionRole", {
		guildId: { type: DataTypes.STRING, allowNull: false },
		channelId: { type: DataTypes.STRING, allowNull: false },
		messageId: { type: DataTypes.STRING, allowNull: false },
		emoji: { type: DataTypes.STRING, allowNull: false },
		roleId: { type: DataTypes.STRING, allowNull: false },
	}, {
		indexes: [
			{
				name: "unique_reaction_role",
				unique: true,
				fields: ["messageId", "emoji"],
			},
		],
	});
};
