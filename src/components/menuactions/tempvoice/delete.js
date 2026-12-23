import { getControlledChannel } from "../../../utils/tempVoicePanel.js";

/** @type {import("../../../../types/index.d.ts").MenuAction} */
export default {
	customId: "tempvoice:delete",
	type: "menuAction",
	options: {
		cooldown: 3,
	},

	async execute(interaction) {
		const controlled = await getControlledChannel(interaction);

		if (!controlled) return;

		await interaction.deferUpdate();
		await controlled.channel.delete(`Deleted by its owner ${interaction.user.tag}`);
		await controlled.row.destroy();
	},
};
