import i18next from "i18next";
import config from "../../config.js";
import { resources } from "../../locales/resources.js";

/** @returns {Promise<typeof i18next>} */
export const initI18n = async () => {
	await i18next.init({
		fallbackLng: config.defaultLocale,
		defaultNS: "common",
		interpolation: { escapeValue: false },
		resources,
	});

	return i18next;
};
