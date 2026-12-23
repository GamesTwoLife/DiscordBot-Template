import { MessageFlags } from "discord.js";
import { getControlledChannel, replyText } from "../../../utils/tempVoicePanel.js";

/** @type {import("../../../../types/index.d.ts").Modal} */
export default {
	customId: "tempvoice:status_modal",
	type: "modalSubmit",
	options: {
		cooldown: 5,
		bot_permissions: ["SetVoiceChannelStatus"],
	},

	async execute(interaction) {
		const controlled = await getControlledChannel(interaction);

		if (!controlled) return;

		const status = interaction.fields.getTextInputValue("status").trim() || null;

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });
		await controlled.channel.setStatus(status, `Changed by ${interaction.user.tag}`);
		await replyText(interaction, status ? "status_set" : "status_cleared");
	},
};
