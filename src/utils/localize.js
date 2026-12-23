import { t } from "i18next";
import config from "../../config.js";
import { resources } from "../../locales/resources.js";

const DISCORD_LOCALES = { en: "en-US" };

/**
 * @param {string} key
 * @param {Record<string, unknown>} [vars]
 * @returns {string}
 */
export const text = (key, vars = {}) => t(key, { ...vars, lng: config.defaultLocale });

/**
 * @param {string} key
 * @returns {Record<string, string>}
 */
export const localizations = (key) => {
	const result = {};

	for (const lng of Object.keys(resources)) {
		if (lng === config.defaultLocale) continue;

		result[DISCORD_LOCALES[lng] ?? lng] = t(key, { lng });
	}

	return result;
};

/**
 * Sets the description of a command, subcommand or option in every language.
 * @template {{ setDescription: (value: string) => any, setDescriptionLocalizations: (value: any) => any }} T
 * @param {T} builder
 * @param {string} key
 * @returns {T}
 */
export const describe = (builder, key) => builder.setDescription(text(key)).setDescriptionLocalizations(localizations(key));
