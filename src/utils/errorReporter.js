import { PermissionsBitField } from "discord.js";
import config from "../../config.js";
import { createLogger } from "./logger.js";

const log = createLogger("errors");

/**
 * @param {import("discord.js").Client} client
 * @param {string} title
 * @param {unknown} error
 */
export const reportError = async (client, title, error) => {
	log.error({ err: error }, title);

	if (!config.channelId || !client.isReady()) return;

	try {
		/** @type {import("discord.js").TextChannel | undefined} */
		const channel = /** @type {any} */ (client.channels.cache.get(config.channelId));

		if (!channel?.permissionsFor(client.user.id)?.has(PermissionsBitField.Flags.ManageWebhooks)) return;

		const webhooks = await channel.fetchWebhooks();
		const webhook = webhooks.find(wh => wh.owner?.id === client.user.id)
			?? await channel.createWebhook({ name: `${client.user.username} Logs`, avatar: client.user.displayAvatarURL() });

		const stack = error instanceof Error ? error.stack : String(error);

		await webhook.send({
			embeds: [{
				color: 0xff0000,
				title,
				description: `\`\`\`js\n${stack.slice(0, 3900)}\n\`\`\``,
			}],
		});
	} catch (err) {
		log.error({ err }, "Error trying to send an error report");
	}
};
