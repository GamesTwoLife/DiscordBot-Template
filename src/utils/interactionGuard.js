import { MessageFlags } from "discord.js";
import { t } from "i18next";
import config from "../../config.js";
import { useCooldown } from "./cooldown.js";
import { applyLocale } from "./locale.js";
import { createLogger } from "./logger.js";

const log = createLogger("interaction");

/** @typedef {import("discord.js").RepliableInteraction<any> | import("discord.js").ContextMenuCommandInteraction<any>} Replyable */

/**
 * @param {Replyable} interaction
 * @param {string} content
 */
export const safeReply = async (interaction, content) => {
	/** @type {import("discord.js").InteractionReplyOptions} */
	const payload = { content, flags: MessageFlags.Ephemeral };

	try {
		if (interaction.deferred || interaction.replied) {
			return await interaction.followUp(payload);
		}

		return await interaction.reply(payload);
	} catch (error) {
		log.error({ err: error }, "Failed to send a reply");
	}
};

/**
 * @param {Replyable} interaction
 * @param {unknown} error
 */
export const replyWithError = async (interaction, error) => {
	log.error({ err: error }, "Interaction failed");

	return safeReply(interaction, t("common:events.Interaction.error_occured", {
		lng: interaction.locale,
		member: interaction.user.toString(),
	}));
};

/**
 * @param {import("../../types/index.d.ts").MainClient} client
 * @param {import("../../types/index.d.ts").ComponentType} type
 * @param {string} customId
 * @returns {import("../../types/index.d.ts").Component[]}
 */
export const findComponents = (client, type, customId) => {
	const found = [];

	for (const [key, components] of client.components) {
		const matches = key instanceof RegExp ? key.test(customId) : key === customId;

		if (matches) found.push(...components.filter(component => component.type === type));
	}

	return found;
};

/**
 * As a side effect `interaction.locale` is replaced with the language the user (or server) selected with `/language`.
 * @param {Replyable} interaction
 * @param {{ cooldown?: number, ownerOnly?: boolean, bot_permissions?: import("discord.js").PermissionResolvable } | undefined} options
 * @param {{ key: string, messageKey: string, messageVars: Record<string, string> }} cooldownInfo
 * @returns {Promise<boolean>}
 */
export const passesGuards = async (interaction, options, { key, messageKey, messageVars }) => {
	log.debug({ key, ageMs: Date.now() - interaction.createdTimestamp }, "Interaction received");

	await applyLocale(interaction);

	const { client, guild, user, locale } = interaction;
	const member = user.toString();

	if (options?.ownerOnly && !config.developers.includes(user.id)) {
		await safeReply(interaction, t("common:events.Interaction.only_developer", { lng: locale, member }));
		return false;
	}

	const requiredPermissions = options?.bot_permissions;
	const hasRequiredPermissions = Array.isArray(requiredPermissions) ? requiredPermissions.length > 0 : Boolean(requiredPermissions);

	if (hasRequiredPermissions && !guild?.members.me?.permissions.has(requiredPermissions)) {
		const permissions = [].concat(requiredPermissions).join(", ");

		await safeReply(interaction, t("common:events.Interaction.missing_permissions", { lng: locale, member, permissions }));
		return false;
	}

	const expiresAt = await useCooldown(client, key, user.id, options?.cooldown ?? config.defaultCooldown);

	if (expiresAt) {
		await safeReply(interaction, t(messageKey, {
			lng: locale,
			member,
			...messageVars,
			expiredTimestamp: Math.round(expiresAt / 1000),
		}));
		return false;
	}

	return true;
};
