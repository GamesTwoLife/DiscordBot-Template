import {
	ApplicationFlags,
	ApplicationIntegrationType,
	ChannelType,
	DiscordjsErrorCodes,
	InteractionContextType,
	MessageFlags,
	MessageSearchHasType,
	MessageSearchSortMode,
	SlashCommandBuilder,
} from "discord.js";
import { t } from "i18next";
import buttonPaginationV2 from "../../utils/buttonPaginationV2.js";
import { describe, localizations, text } from "../../utils/localize.js";
import { canRead, formatResults, readableChannelIds } from "../../utils/messageSearch.js";

const HAS_CHOICES = {
	image: MessageSearchHasType.Image,
	video: MessageSearchHasType.Video,
	file: MessageSearchHasType.File,
	link: MessageSearchHasType.Link,
	poll: MessageSearchHasType.Poll,
};

/** @type {Record<string, import("discord.js").GuildSearchMessagesOptions>} */
const SORTING = {
	newest: { sortBy: MessageSearchSortMode.Timestamp, sortOrder: "desc" },
	oldest: { sortBy: MessageSearchSortMode.Timestamp, sortOrder: "asc" },
	relevance: { sortBy: MessageSearchSortMode.Relevance },
};

const choices = (group, values) => values.map(value => ({
	name: text(`commands:info.search.${group}.${value}`),
	name_localizations: localizations(`commands:info.search.${group}.${value}`),
	value,
}));

const withInfo = (option, name) => describe(option.setName(name), `commands:info.search.options.${name}`);

/**
 * The answer is ephemeral, because the results depend on what the user is allowed to read.
 * @type {import("../../../types/index.d.ts").Command}
 */
export default {
	data: new SlashCommandBuilder()
		.setName("search")
		.setDescription(text("commands:info.search.description"))
		.setDescriptionLocalizations(localizations("commands:info.search.description"))
		.addStringOption(option => withInfo(option, "query").setMaxLength(1024))
		.addUserOption(option => withInfo(option, "author"))
		.addChannelOption(option => withInfo(option, "channel")
			.addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildForum, ChannelType.GuildVoice))
		.addStringOption(option => withInfo(option, "has").addChoices(choices("has", Object.keys(HAS_CHOICES))))
		.addStringOption(option => withInfo(option, "sort").addChoices(choices("sort", Object.keys(SORTING))))
		.setContexts(InteractionContextType.Guild)
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall),
	options: {
		cooldown: 10,
		ownerOnly: false,
		devGuildOnly: true,
		bot_permissions: ["ReadMessageHistory"],
	},

	async execute(interaction) {
		const { client, guild, member, options, locale: lng } = interaction;
		const say = key => t(`commands:info.search.${key}`, { lng, member: interaction.user.toString() });
		const refuse = key => interaction.reply({ content: say(key), flags: MessageFlags.Ephemeral });

		const query = options.getString("query")?.trim();
		const author = options.getUser("author");
		const channel = options.getChannel("channel");
		const has = options.getString("has");

		if (!query && !author && !has) return refuse("no_filters");

		const flags = client.application?.flags;

		if (flags && !flags.any([ApplicationFlags.GatewayMessageContent, ApplicationFlags.GatewayMessageContentLimited])) return refuse("no_intent");

		const readable = readableChannelIds(guild, member);
		const channelIds = channel ? readable.filter(id => id === channel.id) : readable;

		// An empty list would mean "every channel".
		if (!channelIds.length) return refuse("no_access");

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });

		let result;

		try {
			result = await guild.searchMessages({
				...SORTING[options.getString("sort") ?? "newest"],
				content: query || undefined,
				authorIds: author ? [author] : undefined,
				has: has ? [HAS_CHOICES[has]] : undefined,
				channelIds,
				includeNsfw: Boolean(interaction.channel?.nsfw),
				limit: 25,
				cache: false,
				retryIfIndexNotYetAvailable: false,
			});
		} catch (error) {
			if (error.code === DiscordjsErrorCodes.SearchIndexNotYetAvailable) return interaction.editReply({ content: say("indexing") });

			throw error;
		}

		// Checked again, because the results may include private threads of the allowed channels.
		const messages = [...result.messages.values()].filter(message => canRead(message.channel ?? result.threads.get(message.channelId), member));

		if (!messages.length) return interaction.editReply({ content: say("nothing_found") });

		await buttonPaginationV2(interaction, formatResults(messages, say("no_preview")), 120_000);
	},
};
