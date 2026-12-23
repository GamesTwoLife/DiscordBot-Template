import { MessageFlags, OverwriteType } from "discord.js";
import { ACCESS_PERMISSIONS, getControlledChannel, replyText } from "../../../utils/tempVoicePanel.js";

const INVITE_MAX_AGE = 60 * 60;

/** @type {import("../../../../types/index.d.ts").Modal} */
export default {
	customId: "tempvoice:invite_modal",
	type: "modalSubmit",
	options: {
		cooldown: 10,
		bot_permissions: [...ACCESS_PERMISSIONS, "CreateInstantInvite"],
	},

	async execute(interaction) {
		const controlled = await getControlledChannel(interaction);

		if (!controlled) return;

		const { channel } = controlled;
		const users = [...interaction.fields.getSelectedUsers("users", true).values()].filter(user => !user.bot && user.id !== interaction.user.id);

		if (!users.length) return replyText(interaction, "nobody_invited");

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });

		const invite = await channel.createInvite({
			targetUsersFile: users,
			maxAge: INVITE_MAX_AGE,
			unique: true,
			reason: `Invite from the channel owner ${interaction.user.tag}`,
		});

		for (const user of users) {
			await channel.permissionOverwrites.edit(user.id, { ViewChannel: true, Connect: true }, { type: OverwriteType.Member });
		}

		await replyText(interaction, "invited", { users: users.map(user => user.toString()).join(", "), url: invite.url });
	},
};
