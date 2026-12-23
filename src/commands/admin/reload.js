import { SlashCommandBuilder, InteractionContextType, ApplicationIntegrationType, MessageFlags } from "discord.js";
import { t } from "i18next";
import SlashUpdate from "../../handlers/SlashUpdate.js";
import { localizations, text } from "../../utils/localize.js";

/** @type {import("../../../types/index.d.ts").Command} */
export default {
	data: new SlashCommandBuilder()
		.setName("reload")
		.setDescription(text("commands:admin.reload.description"))
		.setDescriptionLocalizations(localizations("commands:admin.reload.description"))
		.setContexts(InteractionContextType.Guild)
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall),
	options: {
		cooldown: 10,
		ownerOnly: true,
		devGuildOnly: true,
		bot_permissions: [],
	},

	async execute(interaction) {
		const { client, locale } = interaction;
		const started = Date.now();

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });

		const results = client.shard ? await client.shard.broadcastEval(shardClient => shardClient.reload()) : [await client.reload()];
		const failed = results.reduce((sum, result) => sum + result.failed, 0);
		const registration = await SlashUpdate(client);

		await interaction.editReply({
			content: t("commands:admin.reload.done", {
				lng: locale,
				commands: results[0].commands,
				components: results[0].components,
				failed,
				registration,
				ms: Date.now() - started,
			}),
		});
	},
};
