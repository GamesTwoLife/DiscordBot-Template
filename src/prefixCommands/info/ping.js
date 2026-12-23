import { t } from "i18next";

/** @type {import("../../../types/index.d.ts").PrefixCommand} */
export default {
	name: "ping",
	aliases: ["pong"],
	description: "commands:prefix.ping.description",
	cooldown: 5,

	async execute(message, args, { locale, client }) {
		await message.reply({
			content: t("commands:prefix.ping.content", { lng: locale, ping: Math.round(client.ws.ping) }),
			allowedMentions: { repliedUser: false },
		});
	},
};
