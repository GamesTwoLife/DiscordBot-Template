import { getControlledChannel, refreshPanel } from "../../../utils/tempVoicePanel.js";

/** @type {import("../../../../types/index.d.ts").StringSelectMenu} */
export default {
	customId: "tempvoice:limit",
	type: "selectmenu",
	options: {
		cooldown: 3,
	},

	async execute(interaction) {
		const controlled = await getControlledChannel(interaction);

		if (!controlled) return;

		const { row, channel } = controlled;
		const limit = Number(interaction.values[0]);

		await interaction.deferUpdate();
		await channel.setUserLimit(limit);
		await refreshPanel(interaction, channel, row.get("ownerId"), { limit });
	},
};
