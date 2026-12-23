import { SlashCommandBuilder, InteractionContextType, ApplicationIntegrationType, MessageFlags, PermissionFlagsBits } from "discord.js";
import { t } from "i18next";
import { resources } from "../../../locales/resources.js";
import { localizations, text } from "../../utils/localize.js";
import { setLocale } from "../../utils/locale.js";

const AUTO = "auto";

const choices = () => [
	{
		name: text("commands:settings.language.auto"),
		name_localizations: localizations("commands:settings.language.auto"),
		value: AUTO,
	},
	...Object.entries(resources).map(([value, { common }]) => ({ name: common.language_name, value })),
];

const languageOption = option => option
	.setName("language")
	.setDescription(text("commands:settings.language.option"))
	.setDescriptionLocalizations(localizations("commands:settings.language.option"))
	.setRequired(true)
	.addChoices(...choices());

/** @type {import("../../../types/index.d.ts").Command} */
export default {
	data: new SlashCommandBuilder()
		.setName("language")
		.setDescription(text("commands:settings.language.description"))
		.setDescriptionLocalizations(localizations("commands:settings.language.description"))
		.addSubcommand(subcommand => subcommand
			.setName("user")
			.setDescription(text("commands:settings.language.user.description"))
			.setDescriptionLocalizations(localizations("commands:settings.language.user.description"))
			.addStringOption(languageOption))
		.addSubcommand(subcommand => subcommand
			.setName("server")
			.setDescription(text("commands:settings.language.server.description"))
			.setDescriptionLocalizations(localizations("commands:settings.language.server.description"))
			.addStringOption(languageOption))
		.addSubcommand(subcommand => subcommand
			.setName("show")
			.setDescription(text("commands:settings.language.show.description"))
			.setDescriptionLocalizations(localizations("commands:settings.language.show.description")))
		.setContexts(InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel)
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall),
	options: {
		cooldown: 5,
		ownerOnly: false,
		devGuildOnly: false,
		bot_permissions: [],
	},

	async execute(interaction) {
		const { client, options, user, guildId } = interaction;
		const subcommand = options.getSubcommand();
		const member = user.toString();

		if (subcommand === "show") {
			const [userSettings, guild] = await Promise.all([
				client.db.UserSettings.findOne({ where: { userId: user.id } }),
				guildId ? client.db.Guild.findOne({ where: { guildId } }) : null,
			]);
			const name = locale => (locale ? resources[locale].common.language_name : t("commands:settings.language.not_set", { lng: interaction.locale }));

			return interaction.reply({
				content: t("commands:settings.language.show.content", {
					lng: interaction.locale,
					member,
					user: name(userSettings?.locale),
					server: guildId ? name(guild?.locale) : "-",
					discord: interaction.locale,
				}),
				flags: MessageFlags.Ephemeral,
			});
		}

		const value = options.getString("language", true);
		const locale = value === AUTO ? null : value;

		if (subcommand === "server") {
			if (!guildId) {
				return interaction.reply({ content: t("commands:settings.language.server_only", { lng: interaction.locale, member }), flags: MessageFlags.Ephemeral });
			}

			if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
				return interaction.reply({ content: t("commands:settings.language.no_permission", { lng: interaction.locale, member }), flags: MessageFlags.Ephemeral });
			}
		}

		await setLocale(client, subcommand === "server" ? "guild" : "user", subcommand === "server" ? guildId : user.id, locale);

		const lng = locale ?? interaction.locale;
		const language = locale ? resources[locale].common.language_name : t("commands:settings.language.auto", { lng });

		await interaction.reply({
			content: t(`commands:settings.language.changed_${subcommand}`, { lng, member, language }),
			flags: MessageFlags.Ephemeral,
		});
	},
};
