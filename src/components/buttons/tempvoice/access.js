import { ACCESS_PERMISSIONS, getControlledChannel, refreshPanel } from "../../../utils/tempVoicePanel.js";

const ACTIONS = {
	lock: { overwrite: { Connect: false }, state: { locked: true } },
	unlock: { overwrite: { Connect: null }, state: { locked: false } },
	hide: { overwrite: { ViewChannel: false }, state: { hidden: true } },
	show: { overwrite: { ViewChannel: null }, state: { hidden: false } },
};

/** @type {import("../../../../types/index.d.ts").Button} */
export default {
	customId: /^tempvoice:(?:lock|unlock|hide|show)$/,
	type: "button",
	options: {
		cooldown: 3,
		bot_permissions: ACCESS_PERMISSIONS,
	},

	async execute(interaction) {
		const controlled = await getControlledChannel(interaction);

		if (!controlled) return;

		const { row, channel } = controlled;
		const { overwrite, state } = ACTIONS[interaction.customId.split(":")[1]];

		await interaction.deferUpdate();
		await channel.permissionOverwrites.edit(channel.guild.id, overwrite);
		await refreshPanel(interaction, channel, row.get("ownerId"), state);
	},
};
