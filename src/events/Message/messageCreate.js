import { Events } from "discord.js";
import { t } from "i18next";
import config from "../../../config.js";
import { findPrefixCommand } from "../../handlers/PrefixCommand.js";
import { useCooldown } from "../../utils/cooldown.js";
import { resolveLocale } from "../../utils/locale.js";
import { createLogger } from "../../utils/logger.js";
import { parsePrefixCommand } from "../../utils/prefix.js";

const log = createLogger("prefix-commands");

export default {
	name: Events.MessageCreate,
	/**
	 * @param {import("discord.js").Message} message
	 * @param {import("../../../types/index.d.ts").MainClient} client
	 */
	async execute(message, client) {
		const { enabled, prefix } = config.features.messageCommands;

		if (!enabled || message.author.bot || !message.inGuild()) return;

		const parsed = parsePrefixCommand(message.content, prefix);

		if (!parsed) return;

		const command = findPrefixCommand(client.prefixCommands, parsed.name);

		if (!command) return;

		const reply = content => message.reply({ content, allowedMentions: { parse: [], repliedUser: false } });
		const locale = await resolveLocale(client, { userId: message.author.id, guildId: message.guildId, fallback: message.guild.preferredLocale });
		const member = message.author.toString();

		try {
			if (command.ownerOnly && !config.developers.includes(message.author.id)) {
				return await reply(t("common:events.Interaction.only_developer", { lng: locale, member }));
			}

			const expiresAt = await useCooldown(client, `prefix:${command.name}`, message.author.id, command.cooldown ?? config.defaultCooldown);

			if (expiresAt) {
				return await reply(t("common:events.Interaction.cooldown_command", { lng: locale, member, commandName: command.name, expiredTimestamp: Math.round(expiresAt / 1000) }));
			}

			await command.execute(message, parsed.args, { locale, client });
		} catch (error) {
			log.error({ err: error, command: command.name }, "Prefix command failed");
			await reply(t("common:events.Interaction.error_occured", { lng: locale, member })).catch(() => null);
		}
	},
};
