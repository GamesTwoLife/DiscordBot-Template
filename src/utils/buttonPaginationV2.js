import { ContainerBuilder, MessageFlags } from "discord.js";
import { paginate } from "./pagination.js";

/**
 * @param {import("discord.js").ChatInputCommandInteraction | import("discord.js").ContextMenuCommandInteraction} interaction
 * @param {(string | ((container: ContainerBuilder) => unknown))[]} pages Text of each page, or functions that add components to it
 * @param {number} time How long the buttons work, in milliseconds
 * @param {string[]} emojis
 */
export default (interaction, pages, time = 30_000, emojis = ["⏪", "🏠", "⏩"]) => paginate(interaction, {
	total: pages?.length ?? 0,
	time,
	emojis,
	render: (index, navigation) => {
		const page = pages[index];
		const container = new ContainerBuilder();

		if (typeof page === "function") page(container);
		else container.addTextDisplayComponents(display => display.setContent(page));

		if (navigation) {
			container
				.addActionRowComponents(navigation.buttons)
				.addTextDisplayComponents(display => display.setContent(navigation.footer));
		}

		return { flags: MessageFlags.IsComponentsV2, components: [container] };
	},
});
