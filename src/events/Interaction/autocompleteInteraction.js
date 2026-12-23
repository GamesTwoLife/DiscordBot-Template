import { Events } from "discord.js";
import config from "../../../config.js";

import { createLogger } from "../../utils/logger.js";

const log = createLogger("autocomplete");

export default {
	name: Events.InteractionCreate,
	/** @param {import("discord.js").AutocompleteInteraction & { client: import("../../../types/index.d.ts").MainClient }} interaction */
	async execute(interaction) {
		if (!interaction.isAutocomplete()) return;

		try {
			const command = interaction.client.commands.get(interaction.commandName);

			if (!command?.autocomplete) return await interaction.respond([]);

			if (command.options?.ownerOnly && !config.developers.includes(interaction.user.id)) {
				return await interaction.respond([]);
			}

			await command.autocomplete(interaction);
		} catch (error) {
			log.error({ err: error }, "Autocomplete failed");
			await interaction.respond([]).catch(() => null);
		}
	},
};
