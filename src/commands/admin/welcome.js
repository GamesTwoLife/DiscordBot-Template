import { SlashCommandBuilder, InteractionContextType, ApplicationIntegrationType, ChannelType, MessageFlags, PermissionFlagsBits } from "discord.js";
import { t } from "i18next";
import config from "../../../config.js";
import { localizations, text } from "../../utils/localize.js";
import { MAX_WELCOME_LENGTH } from "../../utils/welcome.js";

/** @type {import("../../../types/index.d.ts").Command} */
export default {
	data: new SlashCommandBuilder()
		.setName("welcome")
		.setDescription(text("commands:features.welcome.description"))
		.setDescriptionLocalizations(localizations("commands:features.welcome.description"))
		.setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
		.addSubcommand(subcommand => subcommand
			.setName("set")
			.setDescription(text("commands:features.welcome.set.description"))
			.setDescriptionLocalizations(localizations("commands:features.welcome.set.description"))
			.addChannelOption(option => option
				.setName("channel")
				.setDescription(text("commands:features.welcome.set.channel"))
				.setDescriptionLocalizations(localizations("commands:features.welcome.set.channel"))
				.addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
				.setRequired(true))
			.addStringOption(option => option
				.setName("message")
				.setDescription(text("commands:features.welcome.set.message"))
				.setDescriptionLocalizations(localizations("commands:features.welcome.set.message"))
				.setMaxLength(MAX_WELCOME_LENGTH)))
		.addSubcommand(subcommand => subcommand
			.setName("disable")
			.setDescription(text("commands:features.welcome.disable.description"))
			.setDescriptionLocalizations(localizations("commands:features.welcome.disable.description")))
		.setContexts(InteractionContextType.Guild)
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall),
	options: {
		cooldown: 5,
		ownerOnly: false,
		devGuildOnly: true,
		bot_permissions: [],
	},

	async execute(interaction) {
		const { client, options, guildId, locale } = interaction;
		const member = interaction.user.toString();
		const [settings] = await client.db.Guild.findOrCreate({ where: { guildId } });

		if (options.getSubcommand() === "disable") {
			await settings.update({ welcomeChannelId: null, welcomeMessage: null });

			return interaction.reply({ content: t("commands:features.welcome.disabled", { lng: locale, member }), flags: MessageFlags.Ephemeral });
		}

		const channel = options.getChannel("channel", true);

		await settings.update({ welcomeChannelId: channel.id, welcomeMessage: options.getString("message") });

		const warning = config.features.guildMembers ? "" : `\n${t("commands:features.welcome.intent_warning", { lng: locale })}`;

		await interaction.reply({
			content: t("commands:features.welcome.saved", { lng: locale, member, channel: channel.toString() }) + warning,
			flags: MessageFlags.Ephemeral,
		});
	},
};
