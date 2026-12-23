import { ACCESS_PERMISSIONS, changeOwner, getControlledChannel, refreshPanel, replyText } from "../../../utils/tempVoicePanel.js";

/** @type {import("../../../../types/index.d.ts").MenuAction} */
export default {
	customId: "tempvoice:claim",
	type: "menuAction",
	options: {
		cooldown: 5,
		bot_permissions: ACCESS_PERMISSIONS,
	},

	async execute(interaction) {
		const controlled = await getControlledChannel(interaction, { ownerOnly: false });

		if (!controlled) return;

		const { row, channel } = controlled;
		const { user } = interaction;

		if (row.get("ownerId") === user.id) return replyText(interaction, "already_owner");
		if (!channel.members.has(user.id)) return replyText(interaction, "not_in_channel");
		if (channel.members.has(row.get("ownerId"))) return replyText(interaction, "owner_present");

		await interaction.deferUpdate();
		await changeOwner(channel, row, user.id);
		await refreshPanel(interaction, channel, user.id);
	},
};
