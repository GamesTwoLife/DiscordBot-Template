import * as Discord from "discord.js";

import { GuildModel } from "../db/guilds";
import { UserModel } from "../db/users";
import { UserSettingsModel } from "../db/userSettings";
import { ReactionRoleModel } from "../db/reactionRoles";
import { TempVoiceChannelModel, TempVoiceLobbyModel } from "../db/tempVoice";

export type ComponentType = "button" | "selectmenu" | "menuAction" | "modalSubmit";

// Inside `declare module "discord.js"` names such as `Component` would resolve to discord.js classes, so use aliases.
type AppCommand = Command;
type AppComponent = Component;
type AppPrefixCommand = PrefixCommand;

declare module "discord.js" {
	interface Client {
		commands: Discord.Collection<string, AppCommand>;
		prefixCommands: Discord.Collection<string, AppPrefixCommand>;
		reload(): Promise<{ commands: number; components: number; failed: number }>;
		cooldowns: Discord.Collection<string, Discord.Collection<string, number>>;
		components: Discord.Collection<string | RegExp, AppComponent[]>;
		i18n: import("i18next").i18n;
		redis: import("ioredis").Redis;
		db: {
			sequelize: import("sequelize").Sequelize;
			User: ReturnType<typeof UserModel>;
			Guild: ReturnType<typeof GuildModel>;
			UserSettings: ReturnType<typeof UserSettingsModel>;
			ReactionRole: ReturnType<typeof ReactionRoleModel>;
			TempVoiceLobby: ReturnType<typeof TempVoiceLobbyModel>;
			TempVoiceChannel: ReturnType<typeof TempVoiceChannelModel>;
		};
		config: typeof import("../config").default;
	}
}

export type MainClient = Discord.Client;

export interface Command {
	data: Discord.SlashCommandBuilder | Discord.SlashCommandSubcommandsOnlyBuilder | Discord.SlashCommandOptionsOnlyBuilder | Discord.ContextMenuCommandBuilder;
	folder?: string;
	options: {
		cooldown?: number;
		ownerOnly?: boolean;
		devGuildOnly?: boolean;
		bot_permissions?: Discord.PermissionResolvable;
	};

	execute(interaction: any): unknown;
	autocomplete?(
		interaction: Discord.AutocompleteInteraction & {
			client: MainClient;
		}
	): void | unknown;
}

export interface PrefixCommand {
	name: string;
	aliases?: string[];
	description: string;
	cooldown?: number;
	ownerOnly?: boolean;
	folder?: string;

	execute(
		message: Discord.Message<true>,
		args: string[],
		context: { locale: string; client: MainClient }
	): unknown;
}

export interface Component {
	customId: string | RegExp;
	type: ComponentType;
	options?: {
		cooldown?: number;
		ownerOnly?: boolean;
		bot_permissions?: Discord.PermissionResolvable;
	};

	execute(
		interaction:
		| Discord.ButtonInteraction
		| Discord.AnySelectMenuInteraction
		| Discord.MenuActionItemInteraction
		| Discord.ModalSubmitInteraction
	): unknown;
}

export interface Button extends Component {
	execute(interaction: Discord.ButtonInteraction & { client: MainClient; }): unknown;
}

export interface SelectMenu extends Component {
	execute(
		interaction:
		| Discord.StringSelectMenuInteraction
		| Discord.UserSelectMenuInteraction
		| Discord.MentionableSelectMenuInteraction
		| Discord.ChannelSelectMenuInteraction
		| Discord.RoleSelectMenuInteraction
	): unknown;
}

export interface StringSelectMenu extends SelectMenu {
	execute(interaction: Discord.StringSelectMenuInteraction & { client: MainClient; }): unknown;
}

export interface UserSelectMenu extends SelectMenu {
	execute(interaction: Discord.UserSelectMenuInteraction & { client: MainClient; }): unknown;
}

export interface MentionableSelectMenu extends SelectMenu {
	execute(interaction: Discord.MentionableSelectMenuInteraction & { client: MainClient; }): unknown;
}

export interface ChannelSelectMenu extends SelectMenu {
	execute(interaction: Discord.ChannelSelectMenuInteraction & { client: MainClient; }): unknown;
}

export interface RoleSelectMenu extends SelectMenu {
	execute(interaction: Discord.RoleSelectMenuInteraction & { client: MainClient; }): unknown;
}

export interface MenuAction extends Component {
	execute(interaction: Discord.MenuActionItemInteraction & { client: MainClient; }): unknown;
}

export interface Modal extends Component {
	execute(interaction: Discord.ModalSubmitInteraction & { client: MainClient; }): unknown;
}
