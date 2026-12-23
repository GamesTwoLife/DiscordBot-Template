import { Events } from "discord.js";
import { handleReactionRole } from "../../utils/reactionRoles.js";

export default {
	name: Events.MessageReactionRemove,
	/**
	 * @param {import("discord.js").MessageReaction | import("discord.js").PartialMessageReaction} reaction
	 * @param {import("discord.js").User | import("discord.js").PartialUser} user
	 * @param {unknown} details
	 * @param {import("../../../types/index.d.ts").MainClient} client
	 */
	async execute(reaction, user, details, client) {
		await handleReactionRole(client, reaction, user, "remove");
	},
};
