import { MessageFlags } from "discord.js";
import { t } from "i18next";
import { buildSampleMenu } from "../../../utils/sampleMenu.js";

/** @type {import("../../../../types/index.d.ts").MenuAction} */
export default {
	customId: /^sample_menu:(?:refresh|lock|unlock|delete)$/,
	type: "menuAction",
	options: {
		cooldown: 2,
	},

	async execute(interaction) {
		if (!interaction.isMenuActionItem()) return;

		const { locale, message, user } = interaction;

		if (message.interactionMetadata?.user.id !== user.id) {
			return interaction.reply({ content: t("commands:sample.sample.overflow.not_yours", { lng: locale, member: user.toString() }), flags: MessageFlags.Ephemeral });
		}

		const [, action] = interaction.customId.split(":");

		if (action === "delete") {
			await interaction.deferUpdate();
			return interaction.deleteReply();
		}

		await interaction.update({
			flags: MessageFlags.IsComponentsV2,
			components: [buildSampleMenu({ locale, locked: action === "lock" })],
		});
	},
};
