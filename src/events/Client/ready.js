import { ActivityType, Events } from "discord.js";
import packageJson from "../../../package.json" with { type: "json" };
import config from "../../../config.js";
import { createLogger } from "../../utils/logger.js";
import { cleanupTempChannels } from "../../utils/tempVoice.js";

const log = createLogger("ready");

export default {
	name: Events.ClientReady,
	once: true,

	/** @param {import("../../../types/index.d.ts").MainClient} client */
	async execute(client) {
		log.info(`Ready! Logged in as ${client.user.tag}`);

		await cleanupTempChannels(client).catch(error => log.error({ err: error }, "Temporary voice cleanup failed"));

		const updatePresence = () => {
			const now = new Date();
			const timeString = now.toLocaleTimeString('en-US', { timeZone: config.timezone, hour12: false, hour: "2-digit", minute: "2-digit" });
			const version = packageJson.version;

			client.user.setPresence({
				status: config.presenceStatus,
				activities: [
					{
						name: "custom",
						state: `v${version} | ${timeString}`,
						type: ActivityType.Custom,
					},
				],
			});
		};

		updatePresence();

		setInterval(updatePresence, config.presenceUpdateInterval);
	},
};
