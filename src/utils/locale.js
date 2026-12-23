import config from "../../config.js";
import { resources } from "../../locales/resources.js";
import { createLogger } from "./logger.js";

const log = createLogger("locale");

const CACHE_SECONDS = 300;
const NONE = "-";

/** @param {string | null | undefined} locale */
export const isSupportedLocale = (locale) => typeof locale === "string" && locale in resources;

const cacheKey = (scope, id) => `${config.redisPrefix}locale:${scope}:${id}`;

/**
 * @param {import("../../types/index.d.ts").MainClient} client
 * @param {"user" | "guild"} scope
 * @param {string} id
 * @returns {Promise<string | null>}
 */
const readPreference = async (client, scope, id) => {
	const redis = client.redis?.status === "ready" ? client.redis : null;

	try {
		const cached = await redis?.get(cacheKey(scope, id));

		if (cached !== null && cached !== undefined) return cached === NONE ? null : cached;
	} catch (error) {
		log.warn({ err: error }, "Redis read failed");
	}

	const row = scope === "user"
		? await client.db.UserSettings.findOne({ where: { userId: id } })
		: await client.db.Guild.findOne({ where: { guildId: id } });
	const locale = isSupportedLocale(row?.locale) ? row.locale : null;

	try {
		await redis?.set(cacheKey(scope, id), locale ?? NONE, "EX", CACHE_SECONDS);
	} catch (error) {
		log.warn({ err: error }, "Redis write failed");
	}

	return locale;
};

/**
 * Chooses the language: user preference > server preference > Discord client language.
 * @param {import("../../types/index.d.ts").MainClient} client
 * @param {{ userId?: string, guildId?: string | null, fallback?: string }} options
 * @returns {Promise<string>}
 */
export const resolveLocale = async (client, { userId, guildId, fallback }) => {
	const base = fallback ?? config.defaultLocale;

	try {
		const userLocale = userId ? await readPreference(client, "user", userId) : null;

		if (userLocale) return userLocale;

		const guildLocale = guildId ? await readPreference(client, "guild", guildId) : null;

		return guildLocale ?? base;
	} catch (error) {
		log.error({ err: error }, "Could not resolve the locale");

		return base;
	}
};

/** @param {import("discord.js").BaseInteraction} interaction */
export const applyLocale = async (interaction) => {
	interaction.locale = /** @type {import("discord.js").Locale} */ (await resolveLocale(interaction.client, {
		userId: interaction.user.id,
		guildId: interaction.guildId,
		fallback: interaction.locale,
	}));
};

/**
 * @param {import("../../types/index.d.ts").MainClient} client
 * @param {"user" | "guild"} scope
 * @param {string} id
 * @param {string | null} locale
 */
export const setLocale = async (client, scope, id, locale) => {
	if (locale !== null && !isSupportedLocale(locale)) throw new RangeError(`Unsupported locale: ${locale}`);

	const [row] = scope === "user"
		? await client.db.UserSettings.findOrCreate({ where: { userId: id } })
		: await client.db.Guild.findOrCreate({ where: { guildId: id } });

	await row.update({ locale });

	try {
		if (client.redis?.status === "ready") await client.redis.set(cacheKey(scope, id), locale ?? NONE, "EX", CACHE_SECONDS);
	} catch (error) {
		log.warn({ err: error }, "Redis write failed");
	}
};
