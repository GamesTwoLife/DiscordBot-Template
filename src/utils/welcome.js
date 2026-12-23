import { t } from "i18next";

export const MAX_WELCOME_LENGTH = 1500;

/**
 * @param {string | null | undefined} template
 * @param {import("discord.js").GuildMember} member
 * @param {string} locale
 * @returns {string}
 */
export const formatWelcome = (template, member, locale) => {
	const values = {
		user: member.toString(),
		username: member.user.username,
		server: member.guild.name,
		count: String(member.guild.memberCount),
	};

	if (!template) return t("commands:features.welcome.default", { lng: locale, ...values });

	return template.replace(/\{(user|username|server|count)\}/g, (_, key) => values[key]);
};
