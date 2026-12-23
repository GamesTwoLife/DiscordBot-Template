import { Events, MessageFlags } from "discord.js";
import { t } from "i18next";
import { passesGuards, replyWithError } from "../../utils/interactionGuard.js";

export default {
	name: Events.InteractionCreate,
	/** @param {import("discord.js").Interaction} interaction */
	async execute(interaction) {
		if (!interaction.isChatInputCommand() && !interaction.isContextMenuCommand()) return;

		try {
			const command = interaction.client.commands.get(interaction.commandName);

			if (!command) {
				return await interaction.reply({
					content: t("common:events.Interaction.no_command", { lng: interaction.locale, member: interaction.user.toString() }),
					flags: MessageFlags.Ephemeral,
				});
			}

			const subcommand = interaction.isChatInputCommand() ? interaction.options.getSubcommand(false) : null;
			const key = subcommand ? `${interaction.commandName} ${subcommand}` : interaction.commandName;

			const allowed = await passesGuards(interaction, command.options, {
				key,
				messageKey: "common:events.Interaction.cooldown_command",
				messageVars: { commandName: key },
			});

			if (!allowed) return;

			await command.execute(interaction);
		} catch (error) {
			await replyWithError(interaction, error);
		}
	},
};
