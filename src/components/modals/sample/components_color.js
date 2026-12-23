import { ContainerBuilder, MessageFlags } from "discord.js";
import { t } from "i18next";
import { toHex } from "../../../utils/color.js";

/** @type {import("../../../../types/index.d.ts").Modal} */
export default {
	customId: "components_color",
	type: "modalSubmit",

	async execute(interaction) {
		if (!interaction.isModalSubmit()) return;

		const { fields, locale: lng } = interaction;
		const accent = fields.getPickedColor("accent", true);
		// Optional pickers return null when nothing was selected. Do not use `||`: black is 0.
		const banner = fields.getPickedColor("banner") ?? accent;

		await interaction.reply({
			flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
			components: [
				new ContainerBuilder()
					.setAccentColor(accent)
					.addTextDisplayComponents(display => display.setContent(t("commands:sample.components.color.picked_accent", { lng, hex: toHex(accent) }))),
				new ContainerBuilder()
					.setAccentColor(banner)
					.addTextDisplayComponents(display => display.setContent(t("commands:sample.components.color.picked_banner", { lng, hex: toHex(banner) }))),
			],
		});
	},
};
