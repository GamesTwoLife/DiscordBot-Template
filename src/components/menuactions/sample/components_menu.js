import { MessageFlags } from "discord.js";
import { t } from "i18next";

/** @type {import("../../../../types/index.d.ts").MenuAction} */
export default {
	customId: /^components_menu:(?:edit|remove|copy)$/,
	type: "menuAction",
	options: {
		cooldown: 2,
	},

	async execute(interaction) {
		if (!interaction.isMenuActionItem()) return;

		const [, action] = interaction.customId.split(":");
		const lng = interaction.locale;

		await interaction.reply({
			content: t("commands:sample.components.overflow.chosen", { lng, action: t(`commands:sample.components.overflow.${action}`, { lng }) }),
			flags: MessageFlags.Ephemeral,
		});
	},
};
