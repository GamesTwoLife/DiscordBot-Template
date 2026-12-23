import { Events, PermissionFlagsBits } from "discord.js";
import config from "../../../config.js";
import { resolveLocale } from "../../utils/locale.js";
import { createLogger } from "../../utils/logger.js";
import { formatWelcome } from "../../utils/welcome.js";

const log = createLogger("welcome");

export default {
	name: Events.GuildMemberAdd,
	/**
	 * @param {import("discord.js").GuildMember} member
	 * @param {import("../../../types/index.d.ts").MainClient} client
	 */
	async execute(member, client) {
		if (!config.features.guildMembers || member.user.bot) return;

		const settings = await client.db.Guild.findOne({ where: { guildId: member.guild.id } });

		if (!settings?.welcomeChannelId) return;

		const channel = member.guild.channels.cache.get(settings.welcomeChannelId);

		if (!channel?.isTextBased() || !channel.permissionsFor(member.guild.members.me)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages])) {
			log.warn({ guildId: member.guild.id, channelId: settings.welcomeChannelId }, "Welcome channel is missing or not writable");
			return;
		}

		const locale = await resolveLocale(client, { guildId: member.guild.id, fallback: member.guild.preferredLocale });

		await channel.send({
			content: formatWelcome(settings.welcomeMessage, member, locale),
			allowedMentions: { users: [member.id] },
		});
	},
};
