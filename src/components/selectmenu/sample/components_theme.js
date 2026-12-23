import { MessageFlags } from "discord.js";
import { buildLayoutDemo } from "../../../utils/componentsDemo.js";

/** @type {import("../../../../types/index.d.ts").StringSelectMenu} */
export default {
	customId: "components_theme",
	type: "selectmenu",
	options: {
		cooldown: 2,
	},

	async execute(interaction) {
		if (!interaction.isStringSelectMenu()) return;

		await interaction.update({
			flags: MessageFlags.IsComponentsV2,
			components: [buildLayoutDemo({ client: interaction.client, user: interaction.user, locale: interaction.locale, theme: interaction.values[0] })],
		});
	},
};
