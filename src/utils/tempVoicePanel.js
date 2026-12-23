import {
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
	ChannelType,
	ContainerBuilder,
	MenuActionItemStyle,
	MessageFlags,
	OverflowMenuBuilder,
	OverwriteType,
	PermissionFlagsBits,
	StringSelectMenuBuilder,
	UserSelectMenuBuilder,
} from "discord.js";
import { t } from "i18next";
import config from "../../config.js";
import { safeReply } from "./interactionGuard.js";

/** @typedef {import("discord.js").ButtonInteraction | import("discord.js").AnySelectMenuInteraction | import("discord.js").MenuActionItemInteraction | import("discord.js").ModalSubmitInteraction} PanelInteraction */
/** @typedef {{ locked: boolean, hidden: boolean, limit: number }} PanelState */

const KEY = "commands:features.tempvoice.panel";

export const USER_LIMITS = [0, 2, 3, 4, 5, 10, 15, 25];

/** @type {(keyof typeof PermissionFlagsBits)[]} */
export const ACCESS_PERMISSIONS = ["ManageRoles", "ViewChannel", "Connect"];

/** @type {(keyof typeof PermissionFlagsBits)[]} */
const OWNER_PERMISSIONS = ["ViewChannel", "Connect", "ManageChannels", "MoveMembers", "SetVoiceChannelStatus"];

/** @type {(keyof typeof PermissionFlagsBits)[]} */
const BOT_PERMISSIONS = [...OWNER_PERMISSIONS, "SendMessages", "CreateInstantInvite"];

/**
 * A bot can only grant permissions it has itself, otherwise Discord rejects the whole request.
 * @param {import("discord.js").Guild} guild
 * @param {(keyof typeof PermissionFlagsBits)[]} names
 */
const grantable = (guild, names) => names.filter(name => guild.members.me.permissions.has(PermissionFlagsBits[name]));

/**
 * Overwrites of a new channel. The bot gets its own one, so that hiding the channel from @everyone does not lock the bot out.
 * @param {import("discord.js").Guild} guild
 * @param {string} ownerId
 */
export const createOverwrites = (guild, ownerId) => [
	{ id: ownerId, type: OverwriteType.Member, allow: grantable(guild, OWNER_PERMISSIONS).map(name => PermissionFlagsBits[name]) },
	{ id: guild.members.me.id, type: OverwriteType.Member, allow: grantable(guild, BOT_PERMISSIONS).map(name => PermissionFlagsBits[name]) },
];

/**
 * @param {import("discord.js").VoiceChannel} channel
 * @returns {PanelState}
 */
export const getPanelState = (channel) => {
	const everyone = channel.permissionOverwrites.cache.get(channel.guild.id);

	return {
		locked: everyone?.deny.has(PermissionFlagsBits.Connect) ?? false,
		hidden: everyone?.deny.has(PermissionFlagsBits.ViewChannel) ?? false,
		limit: channel.userLimit,
	};
};

/** @param {{ ownerId: string, locale: string, state: PanelState }} options */
export const buildPanel = ({ ownerId, locale, state }) => {
	const text = (key, values = {}) => t(`${KEY}.${key}`, { lng: locale, ...values });
	const button = (id, label, emoji) => new ButtonBuilder().setCustomId(`tempvoice:${id}`).setLabel(text(label)).setEmoji({ name: emoji }).setStyle(ButtonStyle.Secondary);

	return new ContainerBuilder()
		.setAccentColor(config.color)
		.addTextDisplayComponents(display => display.setContent(text("content", {
			owner: `<@${ownerId}>`,
			access: text(state.locked ? "access_locked" : "access_open"),
			visibility: text(state.hidden ? "visibility_hidden" : "visibility_visible"),
			limit: state.limit ? String(state.limit) : text("no_limit"),
		})))
		.addSeparatorComponents(separator => separator)
		.addActionRowComponents(
			/** @type {ActionRowBuilder<ButtonBuilder | OverflowMenuBuilder>} */ (new ActionRowBuilder()).addComponents(
				state.locked ? button("unlock", "unlock", "🔓") : button("lock", "lock", "🔒"),
				state.hidden ? button("show", "show", "👁️") : button("hide", "hide", "🙈"),
				button("rename", "rename", "✏️"),
				new OverflowMenuBuilder().addGroups(
					group => group
						.setLabel(text("menu_channel"))
						.addComponents(
							action => action.setStyle(MenuActionItemStyle.Default).setCustomId("tempvoice:invite").setLabel(text("invite")).setDescription(text("invite_action_description")).setEmoji({ name: "✉️" }),
							action => action.setStyle(MenuActionItemStyle.Default).setCustomId("tempvoice:status").setLabel(text("status")).setEmoji({ name: "💬" }),
						),
					group => group
						.setLabel(text("menu_owner"))
						.addComponents(
							action => action.setStyle(MenuActionItemStyle.Default).setCustomId("tempvoice:transfer").setLabel(text("transfer")).setEmoji({ name: "👑" }),
							action => action.setStyle(MenuActionItemStyle.Default).setCustomId("tempvoice:claim").setLabel(text("claim")).setDescription(text("claim_description")).setEmoji({ name: "🙋" }),
						),
					group => group.addComponents(
						action => action.setStyle(MenuActionItemStyle.Danger).setCustomId("tempvoice:delete").setLabel(text("delete")).setEmoji({ name: "🗑️" }),
					),
				),
			),
		)
		.addActionRowComponents(
			/** @type {ActionRowBuilder<StringSelectMenuBuilder>} */ (new ActionRowBuilder()).addComponents(
				new StringSelectMenuBuilder()
					.setCustomId("tempvoice:limit")
					.setPlaceholder(text("limit_placeholder"))
					.addOptions(USER_LIMITS.map(limit => ({
						label: limit ? text("limit_option", { limit }) : text("no_limit"),
						value: String(limit),
						default: limit === state.limit,
					}))),
			),
		)
		.addActionRowComponents(
			/** @type {ActionRowBuilder<UserSelectMenuBuilder>} */ (new ActionRowBuilder()).addComponents(
				new UserSelectMenuBuilder().setCustomId("tempvoice:permit").setPlaceholder(text("permit_placeholder")).setMaxValues(5),
			),
			/** @type {ActionRowBuilder<UserSelectMenuBuilder>} */ (new ActionRowBuilder()).addComponents(
				new UserSelectMenuBuilder().setCustomId("tempvoice:kick").setPlaceholder(text("kick_placeholder")).setMaxValues(5),
			),
		);
};

/**
 * @param {PanelInteraction} interaction
 * @param {{ ownerOnly?: boolean }} [options]
 */
export const getControlledChannel = async (interaction, { ownerOnly = true } = {}) => {
	const { client, channel, user } = interaction;
	const row = channel?.type === ChannelType.GuildVoice ? await client.db.TempVoiceChannel.findOne({ where: { channelId: channel.id } }) : null;

	if (!row || channel?.type !== ChannelType.GuildVoice) {
		await replyText(interaction, "not_temporary");
		return null;
	}

	if (ownerOnly && row.get("ownerId") !== user.id) {
		await replyText(interaction, "not_owner");
		return null;
	}

	return { row, channel };
};

/**
 * @param {PanelInteraction} interaction
 * @param {string} key
 * @param {Record<string, string>} [values]
 */
export const replyText = (interaction, key, values = {}) => safeReply(interaction, t(`${KEY}.${key}`, { lng: interaction.locale, member: interaction.user.toString(), ...values }));

/**
 * @param {PanelInteraction} interaction
 * @param {import("discord.js").VoiceChannel} channel
 * @param {string} ownerId
 * @param {Partial<PanelState>} [changes] What was just changed: the cache is only updated when the gateway event arrives
 */
export const refreshPanel = (interaction, channel, ownerId, changes = {}) => interaction.editReply({
	flags: MessageFlags.IsComponentsV2,
	allowedMentions: { parse: [] },
	components: [buildPanel({ ownerId, locale: interaction.locale, state: { ...getPanelState(channel), ...changes } })],
});

/**
 * @param {import("discord.js").VoiceChannel} channel
 * @param {import("sequelize").Model} row
 * @param {string} newOwnerId
 */
export const changeOwner = async (channel, row, newOwnerId) => {
	const previousOwnerId = /** @type {string} */ (row.get("ownerId"));
	const type = OverwriteType.Member;
	const granted = Object.fromEntries(grantable(channel.guild, OWNER_PERMISSIONS).map(name => [name, true]));

	await channel.permissionOverwrites.edit(newOwnerId, granted, { type });
	await row.update({ ownerId: newOwnerId });

	if (previousOwnerId !== newOwnerId) {
		await channel.permissionOverwrites.edit(previousOwnerId, { ManageChannels: null, MoveMembers: null, SetVoiceChannelStatus: null }, { type });
	}
};
