import { ACCESS_PERMISSIONS, changeOwner, getControlledChannel, refreshPanel, replyText } from "../../../utils/tempVoicePanel.js";

/** @type {import("../../../../types/index.d.ts").Modal} */
export default {
	customId: "tempvoice:transfer_modal",
	type: "modalSubmit",
	options: {
		cooldown: 5,
		bot_permissions: ACCESS_PERMISSIONS,
	},

	async execute(interaction) {
		if (!interaction.isFromMessage()) return;

		const controlled = await getControlledChannel(interaction);

		if (!controlled) return;

		const { row, channel } = controlled;
		const user = interaction.fields.getSelectedUsers("user", true).first();

		if (!user || user.bot || user.id === interaction.user.id || !channel.members.has(user.id)) return replyText(interaction, "invalid_owner");

		await interaction.deferUpdate();
		await changeOwner(channel, row, user.id);
		await refreshPanel(interaction, channel, user.id);
		await replyText(interaction, "transferred", { owner: user.toString() });
	},
};
