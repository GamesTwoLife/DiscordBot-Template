import { paginate } from "./pagination.js";

/**
 * @param {import("discord.js").ChatInputCommandInteraction | import("discord.js").ContextMenuCommandInteraction} interaction
 * @param {import("discord.js").EmbedBuilder[]} pages
 * @param {number} time How long the buttons work, in milliseconds
 * @param {string[]} emojis
 */
export default (interaction, pages, time = 30_000, emojis = ["⏪", "🏠", "⏩"]) => paginate(interaction, {
	total: pages?.length ?? 0,
	time,
	emojis,
	render: (index, navigation) => ({
		embeds: [navigation ? pages[index].setFooter({ text: navigation.footer }) : pages[index]],
		components: navigation ? [navigation.buttons] : [],
	}),
});
