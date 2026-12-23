import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from "discord.js";
import { t } from "i18next";
import { safeReply } from "./interactionGuard.js";
import { createLogger } from "./logger.js";

const log = createLogger("pagination");

/**
 * @param {string[]} emojis
 * @param {number} index
 * @param {number} total
 * @param {boolean} disabled
 */
const buildButtons = (emojis, index, total, disabled) => {
	const button = (customId, emoji, unavailable) => new ButtonBuilder()
		.setCustomId(customId)
		.setStyle(ButtonStyle.Secondary)
		.setEmoji(emoji)
		.setDisabled(disabled || unavailable);

	return /** @type {ActionRowBuilder<ButtonBuilder>} */ (new ActionRowBuilder()).addComponents(
		button("prev", emojis[0], index === 0),
		button("home", emojis[1], index === 0),
		button("next", emojis[2], index === total - 1),
	);
};

/**
 * Shared logic of `buttonPagination` and `buttonPaginationV2`.
 * The reply is public by default. To show the pages only to the user, call `deferReply({ flags: MessageFlags.Ephemeral })` first.
 *
 * @param {import("discord.js").ChatInputCommandInteraction | import("discord.js").ContextMenuCommandInteraction} interaction
 * @param {{ total: number, time: number, emojis: string[], render: (index: number, navigation: { buttons: ActionRowBuilder<ButtonBuilder>, footer: string } | null) => any }} options
 * `navigation` is `null` when there is only one page
 */
export const paginate = async (interaction, { total, time, emojis, render }) => {
	try {
		if (!total) throw new Error("There are no pages");
		if (emojis.length !== 3) throw new Error("Exactly 3 emojis must be provided");

		if (!interaction.deferred) await interaction.deferReply();

		let index = 0;
		const renderCurrent = (disabled = false) => render(index, total === 1 ? null : {
			buttons: buildButtons(emojis, index, total, disabled),
			footer: t("commands:sample.sample.pagination.footer", { lng: interaction.locale, currentPage: index + 1, totalPages: total }),
		});

		const message = await interaction.editReply(renderCurrent());

		if (total === 1) return message;

		// Ephemeral messages can only be edited with the token of an interaction, and every click brings a fresh one.
		const isEphemeral = Boolean(interaction.ephemeral);
		/** @type {{ editReply: (payload: any) => Promise<unknown> }} */
		let latest = interaction;
		const edit = payload => (isEphemeral ? latest.editReply(payload) : message.edit(payload));
		const ignoreMissing = error => log.debug({ err: error }, "Could not edit the message, it was probably deleted");

		const collector = message.createMessageComponentCollector({ componentType: ComponentType.Button, time });

		collector.on("collect", async (click) => {
			try {
				await click.deferUpdate();

				if (click.user.id !== interaction.user.id) return;

				latest = click;

				if (click.customId === "prev") index = Math.max(index - 1, 0);
				else if (click.customId === "home") index = 0;
				else if (click.customId === "next") index = Math.min(index + 1, total - 1);

				await edit(renderCurrent());
				collector.resetTimer();
			} catch (error) {
				ignoreMissing(error);
			}
		});

		collector.on("end", (_collected, reason) => {
			if (reason === "time" && (isEphemeral || message.editable)) edit(renderCurrent(true)).catch(ignoreMissing);
		});

		return message;
	} catch (error) {
		log.error({ err: error }, "Pagination failed");

		return safeReply(interaction, t("common:errors.wrong_arguments", { lng: interaction.locale }));
	}
};
