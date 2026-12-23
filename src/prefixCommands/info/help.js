import { t } from "i18next";
import config from "../../../config.js";

/** @type {import("../../../types/index.d.ts").PrefixCommand} */
export default {
	name: "help",
	aliases: ["commands"],
	description: "commands:prefix.help.description",
	cooldown: 10,

	async execute(message, args, { locale, client }) {
		const { prefix } = config.features.messageCommands;
		const lines = client.prefixCommands
			.filter(command => !command.ownerOnly || config.developers.includes(message.author.id))
			.map(command => `\`${prefix}${command.name}\` - ${t(command.description, { lng: locale })}`);

		await message.reply({
			content: `${t("commands:prefix.help.title", { lng: locale })}\n${lines.join("\n")}`,
			allowedMentions: { parse: [], repliedUser: false },
		});
	},
};
