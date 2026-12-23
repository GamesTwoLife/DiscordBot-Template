import { SlashCommandBuilder, InteractionContextType, ApplicationIntegrationType } from "discord.js";
import { t } from "i18next";
import { localizations, text } from "../../utils/localize.js";

import { createLogger } from "../../utils/logger.js";

const log = createLogger("ping");

/** @type {import("../../../types/index.d.ts").Command} */
export default {
	data: new SlashCommandBuilder()
		.setName("ping")
		.setDescription(text("commands:info.ping.description"))
		.setDescriptionLocalizations(localizations("commands:info.ping.description"))
		.setContexts(InteractionContextType.Guild)
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall),
	options: {
		cooldown: 30,
		ownerOnly: false,
		devGuildOnly: true,
		bot_permissions: [],
	},

	async execute(interaction) {
		const { client } = interaction;

		await interaction.deferReply();

		const dbStart = Date.now();
		try {
			await client.db.sequelize.query('SELECT 1', { raw: true });
		} catch (error) {
			log.error({ err: error }, "Database ping failed");
		}
		const dbLatency = Date.now() - dbStart;

		const redisStart = Date.now();
		try {
			await client.redis.ping();
		} catch (error) {
			log.error({ err: error }, "Redis ping failed");
		}
		const redisLatency = Date.now() - redisStart;

		const reply = await interaction.fetchReply();

		await interaction.editReply({
			content: t('commands:info.ping.content',
				{
					lng: interaction.locale,
					ping: Math.round(client.ws.ping),
					latency: Math.round(reply.createdTimestamp - interaction.createdTimestamp),
					dbLatency: dbLatency,
					redisLatency: redisLatency,
				}),
		});
	},
};
