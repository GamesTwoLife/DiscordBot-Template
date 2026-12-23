/**
 * @param {string} input
 * @returns {{ key: string, reactWith: string } | null} `reactWith` is what can be passed to `message.react()`
 */
export const parseEmoji = (input) => {
	const value = input.trim();
	const custom = value.match(/^<a?:\w{2,32}:(\d{17,20})>$/);

	if (custom) return { key: custom[1], reactWith: value };
	if (/^\d{17,20}$/.test(value)) return { key: value, reactWith: value };

	if (/^\p{Extended_Pictographic}/u.test(value) || /^[\u{1F1E6}-\u{1F1FF}]{2}$/u.test(value) || /^[0-9#*]\uFE0F?\u20E3$/u.test(value)) {
		return { key: value, reactWith: value };
	}

	return null;
};

/**
 * @param {string} input
 * @param {string} fallbackChannelId Channel used when only an id was given
 * @returns {{ channelId: string, messageId: string } | null}
 */
export const parseMessageReference = (input, fallbackChannelId) => {
	const value = input.trim();
	const link = value.match(/channels\/(?:\d{17,20}|@me)\/(\d{17,20})\/(\d{17,20})/);

	if (link) return { channelId: link[1], messageId: link[2] };
	if (/^\d{17,20}$/.test(value)) return { channelId: fallbackChannelId, messageId: value };

	return null;
};

/**
 * @param {import("../../types/index.d.ts").MainClient} client
 * @param {import("discord.js").MessageReaction | import("discord.js").PartialMessageReaction} reaction
 * @param {import("discord.js").User | import("discord.js").PartialUser} user
 * @param {"add" | "remove"} action
 * @returns {Promise<boolean>} whether a role change was attempted
 */
export const handleReactionRole = async (client, reaction, user, action) => {
	if (user.bot || !reaction.message.guildId) return false;

	const row = await client.db.ReactionRole.findOne({
		where: { messageId: reaction.message.id, emoji: reaction.emoji.id ?? reaction.emoji.name },
	});

	if (!row) return false;

	const guild = client.guilds.cache.get(row.guildId);
	const role = guild?.roles.cache.get(row.roleId);

	if (!guild || !role || !role.editable) return false;

	const member = await guild.members.fetch(user.id);

	await (action === "add" ? member.roles.add(role) : member.roles.remove(role));

	return true;
};
