import { OverwriteType } from "discord.js";
import { ACCESS_PERMISSIONS, getControlledChannel, refreshPanel, replyText } from "../../../utils/tempVoicePanel.js";

/** @type {import("../../../../types/index.d.ts").UserSelectMenu} */
export default {
	customId: "tempvoice:kick",
	type: "selectmenu",
	options: {
		cooldown: 3,
		bot_permissions: [...ACCESS_PERMISSIONS, "MoveMembers"],
	},

	async execute(interaction) {
		const controlled = await getControlledChannel(interaction);

		if (!controlled) return;

		const { row, channel } = controlled;
		const targets = interaction.values.filter(id => id !== interaction.user.id && id !== interaction.client.user.id);

		await interaction.deferUpdate();

		for (const userId of targets) {
			await channel.permissionOverwrites.edit(userId, { Connect: false }, { type: OverwriteType.Member });
			await channel.members.get(userId)?.voice.disconnect(`Removed by the channel owner ${interaction.user.tag}`);
		}

		await refreshPanel(interaction, channel, row.get("ownerId"));

		if (!targets.length) return replyText(interaction, "nobody_kicked");

		await replyText(interaction, "kicked", { users: targets.map(id => `<@${id}>`).join(", ") });
	},
};
