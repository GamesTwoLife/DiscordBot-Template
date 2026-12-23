import { Events } from "discord.js";
import { findComponents, passesGuards, replyWithError } from "../../utils/interactionGuard.js";

/**
 * @param {import("discord.js").Interaction} interaction
 * @returns {{ type: import("../../../types/index.d.ts").ComponentType, messageKey: string, idName: string } | null}
 */
const getKind = (interaction) => {
	if (interaction.isButton()) return { type: "button", messageKey: "common:events.Interaction.cooldown_button", idName: "buttonId" };
	if (interaction.isAnySelectMenu()) return { type: "selectmenu", messageKey: "common:events.Interaction.cooldown_menu", idName: "menuId" };
	if (interaction.isMenuActionItem()) return { type: "menuAction", messageKey: "common:events.Interaction.cooldown_menu", idName: "menuId" };
	if (interaction.isModalSubmit()) return { type: "modalSubmit", messageKey: "common:events.Interaction.cooldown_modal", idName: "modalId" };

	return null;
};

export default {
	name: Events.InteractionCreate,
	/** @param {any} interaction */
	async execute(interaction) {
		const kind = getKind(interaction);

		if (!kind) return;

		try {
			const { client, customId } = interaction;
			const [handler] = findComponents(client, kind.type, customId);

			if (!handler) return;

			const allowed = await passesGuards(interaction, handler.options, {
				key: customId,
				messageKey: kind.messageKey,
				messageVars: { [kind.idName]: customId },
			});

			if (!allowed) return;

			await handler.execute(interaction);
		} catch (error) {
			await replyWithError(interaction, error);
		}
	},
};
