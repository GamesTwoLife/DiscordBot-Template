import sequelize from "../src/handlers/database.js";
import { GuildModel } from "./guilds.js";
import { UserModel } from "./users.js";
import { UserSettingsModel } from "./userSettings.js";
import { ReactionRoleModel } from "./reactionRoles.js";
import { TempVoiceChannelModel, TempVoiceLobbyModel } from "./tempVoice.js";

export const db = {
	sequelize,
	User: UserModel(sequelize),
	Guild: GuildModel(sequelize),
	UserSettings: UserSettingsModel(sequelize),
	ReactionRole: ReactionRoleModel(sequelize),
	TempVoiceLobby: TempVoiceLobbyModel(sequelize),
	TempVoiceChannel: TempVoiceChannelModel(sequelize),
};
