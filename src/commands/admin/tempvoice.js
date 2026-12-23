import { SlashCommandBuilder, InteractionContextType, ApplicationIntegrationType, ChannelType, MessageFlags, PermissionFlagsBits } from "discord.js";
import { t } from "i18next";
import { localizations, text } from "../../utils/localize.js";
import { MAX_STATUS_LENGTH } from "../../utils/tempVoice.js";

const channelOption = option => option
	.setName("channel")
	.setDescription(text("commands:features.tempvoice.option_channel"))
	.setDescriptionLocalizations(localizations("commands:features.tempvoice.option_channel"))
	.addChannelTypes(ChannelType.GuildVoice)
	.setRequired(true);

/** @type {import("../../../types/index.d.ts").Command} */
export default {
	data: new SlashCommandBuilder()
		.setName("tempvoice")
		.setDescription(text("commands:features.tempvoice.description"))
		.setDescriptionLocalizations(localizations("commands:features.tempvoice.description"))
		.setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
		.addSubcommand(subcommand => subcommand
			.setName("add")
			.setDescription(text("commands:features.tempvoice.add.description"))
			.setDescriptionLocalizations(localizations("commands:features.tempvoice.add.description"))
			.addChannelOption(channelOption)
			.addStringOption(option => option
				.setName("status")
				.setDescription(text("commands:features.tempvoice.option_status"))
				.setDescriptionLocalizations(localizations("commands:features.tempvoice.option_status"))
				.setMaxLength(MAX_STATUS_LENGTH)))
		.addSubcommand(subcommand => subcommand
			.setName("remove")
			.setDescription(text("commands:features.tempvoice.remove.description"))
			.setDescriptionLocalizations(localizations("commands:features.tempvoice.remove.description"))
			.addChannelOption(channelOption))
		.setContexts(InteractionContextType.Guild)
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall),
	options: {
		cooldown: 5,
		ownerOnly: false,
		devGuildOnly: true,
		bot_permissions: ["ManageChannels", "MoveMembers"],
	},

	async execute(interaction) {
		const { client, options, guild, guildId, locale } = interaction;
		const member = interaction.user.toString();
		const channel = options.getChannel("channel", true);
		const reply = key => interaction.reply({ content: t(key, { lng: locale, member, channel: channel.toString() }), flags: MessageFlags.Ephemeral });

		if (options.getSubcommand() === "remove") {
			const removed = await client.db.TempVoiceLobby.destroy({ where: { channelId: channel.id } });

			return reply(removed ? "commands:features.tempvoice.removed" : "commands:features.tempvoice.not_a_lobby");
		}

		const status = options.getString("status")?.trim() || null;
		const [lobby, created] = await client.db.TempVoiceLobby.findOrCreate({ where: { channelId: channel.id }, defaults: { guildId, status } });

		if (!created) await lobby.update({ status });

		if (status && !guild?.members.me?.permissions.has(PermissionFlagsBits.SetVoiceChannelStatus)) {
			return reply("commands:features.tempvoice.added_no_status_permission");
		}

		return reply(status ? "commands:features.tempvoice.added_with_status" : "commands:features.tempvoice.added");
	},
};
