import { MessageFlags } from "discord.js";
import { buildLayoutDemo } from "../../../utils/componentsDemo.js";

/** @type {import("../../../../types/index.d.ts").Button} */
export default {
	customId: /^components_refresh:/,
	type: "button",
	options: {
		cooldown: 2,
	},

	async execute(interaction) {
		if (!interaction.isButton()) return;

		const [, theme] = interaction.customId.split(":");

		await interaction.update({
			flags: MessageFlags.IsComponentsV2,
			components: [buildLayoutDemo({ client: interaction.client, user: interaction.user, locale: interaction.locale, theme })],
		});
	},
};
