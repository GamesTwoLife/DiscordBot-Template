import { OverwriteType } from "discord.js";
import { ACCESS_PERMISSIONS, getControlledChannel, refreshPanel, replyText } from "../../../utils/tempVoicePanel.js";

/** @type {import("../../../../types/index.d.ts").UserSelectMenu} */
export default {
	customId: "tempvoice:permit",
	type: "selectmenu",
	options: {
		cooldown: 3,
		bot_permissions: ACCESS_PERMISSIONS,
	},

	async execute(interaction) {
		const controlled = await getControlledChannel(interaction);

		if (!controlled) return;

		const { row, channel } = controlled;

		await interaction.deferUpdate();

		for (const userId of interaction.values) {
			await channel.permissionOverwrites.edit(userId, { ViewChannel: true, Connect: true }, { type: OverwriteType.Member });
		}

		await refreshPanel(interaction, channel, row.get("ownerId"));
		await replyText(interaction, "permitted", { users: interaction.values.map(id => `<@${id}>`).join(", ") });
	},
};
