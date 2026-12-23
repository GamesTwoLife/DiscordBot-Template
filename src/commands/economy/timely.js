import { SlashCommandBuilder, InteractionContextType, ApplicationIntegrationType, MessageFlags, ContainerBuilder, SectionBuilder, TextDisplayBuilder, MediaGalleryBuilder, time } from "discord.js";
import { t } from "i18next";
import config from "../../../config.js";
import { localizations, text } from "../../utils/localize.js";

/** @type {import("../../../types/index.d.ts").Command} */
export default {
	data: new SlashCommandBuilder()
		.setName("timely")
		.setDescription(text("commands:economy.timely.description"))
		.setDescriptionLocalizations(localizations("commands:economy.timely.description"))
		.setContexts(InteractionContextType.Guild)
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall),
	options: {
		cooldown: 30,
		ownerOnly: false,
		devGuildOnly: true,
		bot_permissions: [],
	},

	async execute(interaction) {
		const { client, member, guild, locale } = interaction;
		const title = t("commands:economy.timely.title", { lng: locale });

		await interaction.deferReply();

		const { min, max, cooldownHours } = config.economy.timely;
		const reward = Math.floor(Math.random() * (max - min + 1)) + min;
		const cooldownMs = cooldownHours * 60 * 60 * 1000;

		const buildReply = (content) => ({
			flags: MessageFlags.IsComponentsV2,
			components: [
				new ContainerBuilder()
					.addSectionComponents(
						new SectionBuilder()
							.addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
							.setThumbnailAccessory(thumbnail => thumbnail.setURL(member.displayAvatarURL())),
					)
					.addMediaGalleryComponents(
						new MediaGalleryBuilder().addItems(item => item.setURL(client.config.transparent_line)),
					),
			],
			allowedMentions: { parse: [] },
		});

		// A transaction + row lock makes sure two parallel requests cannot claim the reward twice.
		const result = await client.db.sequelize.transaction(async (transaction) => {
			const [user] = await client.db.User.findOrCreate({
				where: { guildId: guild.id, userId: member.id },
				transaction,
				lock: transaction.LOCK.UPDATE,
			});

			const now = Date.now();
			const nextTimelyAt = user.lastTimely ? user.lastTimely.getTime() + cooldownMs : 0;

			if (now < nextTimelyAt) return { claimed: false, nextTimelyAt };

			user.balance += reward;
			user.lastTimely = new Date(now);
			await user.save({ transaction });

			return { claimed: true, nextTimelyAt: now + cooldownMs };
		});

		const next = time(new Date(result.nextTimelyAt), "R");

		if (!result.claimed) {
			return interaction.editReply(buildReply(`### ${title}\n${t("commands:economy.timely.cooldown", { lng: locale, member: member.toString(), time: next })}`));
		}

		await interaction.editReply(buildReply(`### ${title}\n${t("commands:economy.timely.reward", { lng: locale, member: member.toString(), amount: reward, time: next })}`));
	},
};
