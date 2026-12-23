import { SlashCommandBuilder, InteractionContextType, ApplicationIntegrationType, ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, SectionBuilder, ButtonBuilder, ButtonStyle, MessageFlags, version as discordJsVersion, time, TimestampStyles } from "discord.js";
import { t } from "i18next";
import packageJson from "../../../package.json" with { type: "json" };
import { localizations, text } from "../../utils/localize.js";

const countGuilds = async (client) => {
	if (!client.shard) return client.guilds.cache.size;

	const results = await client.shard.fetchClientValues("guilds.cache.size");

	return results.reduce((sum, value) => sum + value, 0);
};

/** @type {import("../../../types/index.d.ts").Command} */
export default {
	data: new SlashCommandBuilder()
		.setName("about")
		.setDescription(text("commands:info.about.description"))
		.setDescriptionLocalizations(localizations("commands:info.about.description"))
		.setContexts(InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel)
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall),
	options: {
		cooldown: 10,
		ownerOnly: false,
		devGuildOnly: false,
		bot_permissions: [],
	},

	async execute(interaction) {
		const { client, locale } = interaction;
		const lng = locale;
		const guilds = await countGuilds(client);
		const startedAt = new Date(Date.now() - client.uptime);

		const lines = [
			t("commands:info.about.version", { lng, value: packageJson.version }),
			t("commands:info.about.libraries", { lng, discordjs: discordJsVersion, node: process.versions.node }),
			t("commands:info.about.servers", { lng, value: guilds }),
			t("commands:info.about.shards", { lng, value: client.shard?.count ?? 1 }),
			t("commands:info.about.uptime", { lng, value: time(startedAt, TimestampStyles.RelativeTime) }),
			t("commands:info.about.memory", { lng, value: (process.memoryUsage().rss / 1024 / 1024).toFixed(1) }),
		];

		await interaction.reply({
			flags: MessageFlags.IsComponentsV2,
			components: [
				new ContainerBuilder()
					.setAccentColor(client.config.color)
					.addSectionComponents(
						new SectionBuilder()
							.addTextDisplayComponents(new TextDisplayBuilder().setContent(`### ${client.user.username}\n${t("commands:info.about.intro", { lng })}`))
							.setThumbnailAccessory(thumbnail => thumbnail.setURL(client.user.displayAvatarURL())),
					)
					.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
					.addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join("\n")))
					.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
					.addSectionComponents(
						new SectionBuilder()
							.addTextDisplayComponents(new TextDisplayBuilder().setContent(t("commands:info.about.source", { lng })))
							.setButtonAccessory(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel("GitHub").setURL(client.config.repositoryUrl)),
					),
			],
		});
	},
};
