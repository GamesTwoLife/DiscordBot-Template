import { ChannelType, MessageFlags, PermissionFlagsBits, RESTJSONErrorCodes } from "discord.js";
import { t } from "i18next";
import { useCooldown } from "./cooldown.js";
import { resolveLocale } from "./locale.js";
import { createLogger } from "./logger.js";
import { buildPanel, createOverwrites } from "./tempVoicePanel.js";

const log = createLogger("temp-voice");

export const TEMP_CHANNEL_COOLDOWN = 5;

export const MAX_STATUS_LENGTH = 500;

/**
 * @param {string} template
 * @param {import("discord.js").GuildMember} member
 */
export const formatStatus = (template, member) => template.replaceAll("{username}", () => member.displayName).slice(0, MAX_STATUS_LENGTH);

/**
 * @param {import("../../types/index.d.ts").MainClient} client
 * @param {import("discord.js").VoiceState} oldState
 * @param {import("discord.js").VoiceState} newState
 */
export const handleVoiceStateUpdate = async (client, oldState, newState) => {
	if (oldState.channelId === newState.channelId) return;

	if (oldState.channelId) await deleteIfEmpty(client, oldState.channel);

	if (newState.channelId && newState.member && !newState.member.user.bot) await createForLobby(client, newState);
};

/**
 * @param {import("../../types/index.d.ts").MainClient} client
 * @param {import("discord.js").VoiceBasedChannel | null} channel
 */
const deleteIfEmpty = async (client, channel) => {
	if (!channel || channel.members.size > 0) return;

	const row = await client.db.TempVoiceChannel.findOne({ where: { channelId: channel.id } });

	if (!row) return;

	try {
		await channel.delete("Temporary voice channel is empty");
	} catch (error) {
		if (error.code !== RESTJSONErrorCodes.UnknownChannel) {
			// The record stays, so the cleanup on the next start tries again.
			log.warn({ err: error }, "Could not delete a temporary channel");
			return;
		}
	}

	await row.destroy();
};

/**
 * @param {import("../../types/index.d.ts").MainClient} client
 * @param {import("discord.js").VoiceState} state
 */
const createForLobby = async (client, state) => {
	const lobby = await client.db.TempVoiceLobby.findOne({ where: { channelId: state.channelId } });

	if (!lobby) return;

	const { guild, member } = state;

	if (!guild.members.me.permissions.has([PermissionFlagsBits.ManageChannels, PermissionFlagsBits.MoveMembers])) {
		log.warn({ guildId: guild.id }, "Missing Manage Channels / Move Members permissions");
		return;
	}

	if (await useCooldown(client, "temp-voice", member.id, TEMP_CHANNEL_COOLDOWN)) return;

	const locale = await resolveLocale(client, { userId: member.id, guildId: guild.id, fallback: guild.preferredLocale });
	const created = await guild.channels.create({
		name: t("commands:features.tempvoice.channel_name", { lng: locale, name: member.displayName }).slice(0, 100),
		type: ChannelType.GuildVoice,
		parent: state.channel?.parentId ?? undefined,
		permissionOverwrites: createOverwrites(guild, member.id),
		reason: `Temporary voice channel for ${member.user.tag}`,
	});

	await client.db.TempVoiceChannel.create({ guildId: guild.id, channelId: created.id, ownerId: member.id });

	const moved = member.voice.channelId === state.channelId
		&& await member.voice.setChannel(created).then(() => true, () => false);

	// Once the member was moved, the channel is deleted by the event of the last member leaving it.
	// Checking `created.members` here instead could delete the channel before the gateway reports the move.
	if (!moved) return deleteIfEmpty(client, created);

	await created.send({
		flags: MessageFlags.IsComponentsV2,
		allowedMentions: { parse: [] },
		components: [buildPanel({ ownerId: member.id, locale, state: { locked: false, hidden: false, limit: 0 } })],
	}).catch(error => log.warn({ err: error }, "Could not send the control panel of a temporary channel"));

	if (lobby.status && guild.members.me.permissions.has(PermissionFlagsBits.SetVoiceChannelStatus)) {
		await created.setStatus(formatStatus(lobby.status, member), "Status of a temporary voice channel")
			.catch(error => log.warn({ err: error }, "Could not set the status of a temporary channel"));
	}
};

/** @param {import("../../types/index.d.ts").MainClient} client */
export const cleanupTempChannels = async (client) => {
	const rows = await client.db.TempVoiceChannel.findAll();

	for (const row of rows) {
		const guild = client.guilds.cache.get(row.guildId);

		// Another shard owns this guild.
		if (!guild) continue;

		const channel = guild.channels.cache.get(row.channelId);

		if (!channel) {
			await row.destroy();
		} else {
			await deleteIfEmpty(client, /** @type {import("discord.js").VoiceBasedChannel} */ (channel));
		}
	}
};
