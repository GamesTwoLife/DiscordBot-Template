import { MessageFlags } from "discord.js";
import { t } from "i18next";

/** @type {import("../../../../types/index.d.ts").Button} */
export default {
	customId: "say_hello",
	type: "button",

	async execute(interaction) {
		if (!interaction.isButton()) return;

		return interaction.reply({ content: t("commands:sample.sample.buttonwrapper.hello", { lng: interaction.locale, user: interaction.user.toString() }), flags: MessageFlags.Ephemeral });
	},
};
