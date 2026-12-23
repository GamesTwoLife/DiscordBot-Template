import { SlashCommandBuilder, InteractionContextType, ApplicationIntegrationType, MessageFlags, PermissionFlagsBits } from "discord.js";
import { t } from "i18next";
import { localizations, text } from "../../utils/localize.js";
import { parseEmoji, parseMessageReference } from "../../utils/reactionRoles.js";

const MAX_LIST = 20;

const stringOption = (name, key) => option => option
	.setName(name)
	.setDescription(text(key))
	.setDescriptionLocalizations(localizations(key))
	.setRequired(true);

/** @type {import("../../../types/index.d.ts").Command} */
export default {
	data: new SlashCommandBuilder()
		.setName("reactionrole")
		.setDescription(text("commands:features.reactionrole.description"))
		.setDescriptionLocalizations(localizations("commands:features.reactionrole.description"))
		.setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
		.addSubcommand(subcommand => subcommand
			.setName("add")
			.setDescription(text("commands:features.reactionrole.add.description"))
			.setDescriptionLocalizations(localizations("commands:features.reactionrole.add.description"))
			.addStringOption(stringOption("message", "commands:features.reactionrole.option_message"))
			.addStringOption(stringOption("emoji", "commands:features.reactionrole.option_emoji"))
			.addRoleOption(option => option
				.setName("role")
				.setDescription(text("commands:features.reactionrole.option_role"))
				.setDescriptionLocalizations(localizations("commands:features.reactionrole.option_role"))
				.setRequired(true)))
		.addSubcommand(subcommand => subcommand
			.setName("remove")
			.setDescription(text("commands:features.reactionrole.remove.description"))
			.setDescriptionLocalizations(localizations("commands:features.reactionrole.remove.description"))
			.addStringOption(stringOption("message", "commands:features.reactionrole.option_message"))
			.addStringOption(stringOption("emoji", "commands:features.reactionrole.option_emoji")))
		.addSubcommand(subcommand => subcommand
			.setName("list")
			.setDescription(text("commands:features.reactionrole.list.description"))
			.setDescriptionLocalizations(localizations("commands:features.reactionrole.list.description")))
		.setContexts(InteractionContextType.Guild)
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall),
	options: {
		cooldown: 5,
		ownerOnly: false,
		devGuildOnly: true,
		bot_permissions: ["ManageRoles", "AddReactions"],
	},

	async execute(interaction) {
		const { client, options, guild, guildId, locale } = interaction;
		const member = interaction.user.toString();
		const reply = content => interaction.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
		const subcommand = options.getSubcommand();

		if (subcommand === "list") {
			const rows = await client.db.ReactionRole.findAll({ where: { guildId }, order: [["createdAt", "ASC"]], limit: MAX_LIST });

			if (rows.length === 0) return reply(t("commands:features.reactionrole.list_empty", { lng: locale, member }));

			const lines = rows.map(row => `https://discord.com/channels/${guildId}/${row.channelId}/${row.messageId} ${row.emoji.match(/^\d+$/) ? `<:e:${row.emoji}>` : row.emoji} → <@&${row.roleId}>`);

			return reply(lines.join("\n"));
		}

		const reference = parseMessageReference(options.getString("message", true), interaction.channelId);
		const emoji = parseEmoji(options.getString("emoji", true));

		if (!reference) return reply(t("commands:features.reactionrole.invalid_message", { lng: locale, member }));
		if (!emoji) return reply(t("commands:features.reactionrole.invalid_emoji", { lng: locale, member }));

		if (subcommand === "remove") {
			const removed = await client.db.ReactionRole.destroy({ where: { messageId: reference.messageId, emoji: emoji.key } });

			return reply(t(removed ? "commands:features.reactionrole.removed" : "commands:features.reactionrole.not_found", { lng: locale, member }));
		}

		const role = options.getRole("role", true);
		const guildRole = guild.roles.cache.get(role.id);

		if (!guildRole?.editable || guildRole.managed || role.id === guildId) {
			return reply(t("commands:features.reactionrole.role_too_high", { lng: locale, member, role: role.toString() }));
		}

		const channel = guild.channels.cache.get(reference.channelId);
		const message = await channel?.messages?.fetch(reference.messageId).catch(() => null);

		if (!message) return reply(t("commands:features.reactionrole.message_not_found", { lng: locale, member }));

		try {
			await message.react(emoji.reactWith);
		} catch {
			return reply(t("commands:features.reactionrole.invalid_emoji", { lng: locale, member }));
		}

		const [row] = await client.db.ReactionRole.findOrCreate({
			where: { messageId: message.id, emoji: emoji.key },
			defaults: { guildId, channelId: channel.id, roleId: role.id },
		});

		await row.update({ roleId: role.id });

		return reply(t("commands:features.reactionrole.added", { lng: locale, member, role: role.toString() }));
	},
};
