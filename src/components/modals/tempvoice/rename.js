import { MessageFlags } from "discord.js";
import { getControlledChannel, replyText } from "../../../utils/tempVoicePanel.js";

/** @type {import("../../../../types/index.d.ts").Modal} */
export default {
	customId: /^tempvoice:rename_modal:\d+$/,
	type: "modalSubmit",
	options: {
		// Discord allows only about 2 renames of a channel per 10 minutes, further requests would wait in the queue.
		cooldown: 300,
	},

	async execute(interaction) {
		const controlled = await getControlledChannel(interaction);

		if (!controlled) return;

		const name = interaction.fields.getTextInputValue("name").trim();

		if (!name) return replyText(interaction, "empty_name");

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });
		await controlled.channel.setName(name, `Renamed by ${interaction.user.tag}`);
		await replyText(interaction, "renamed");
	},
};
