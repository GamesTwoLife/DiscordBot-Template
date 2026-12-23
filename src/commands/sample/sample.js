import { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, EmbedBuilder, UserSelectMenuBuilder, ChannelSelectMenuBuilder, MentionableSelectMenuBuilder, RoleSelectMenuBuilder, PollLayoutType, InteractionContextType, ApplicationIntegrationType, LabelBuilder, MessageFlags, ContainerBuilder, escapeMarkdown } from "discord.js";
import { t } from "i18next";
import { describe } from "../../utils/localize.js";
import config from "../../../config.js";
import buttonPagination from "../../utils/buttonPagination.js";
import buttonPaginationV2 from "../../utils/buttonPaginationV2.js";
import buttonWrapper from "../../utils/buttonWrapper.js";
import { buildSampleForm } from "../../utils/sampleForm.js";
import { buildSampleMenu } from "../../utils/sampleMenu.js";

const SAMPLE_CHOICES = ["Popular Topics: Threads", "Sharding: Getting started", "Library: Voice Connections", "Interactions: Replying to slash commands", "Popular Topics: Embed preview"];

/**
 * @param {string} locale
 * @returns {string[]}
 */
const getPageStrings = (locale) => /** @type {string[]} */ (t("commands:sample.sample.pagination.pageStrings", { lng: locale, returnObjects: true }));

/**
 * @param {import("discord.js").SlashCommandSubcommandBuilder} builder
 * @param {string} name
 */
const subcommand = (builder, name) => describe(builder.setName(name), `commands:sample.sample.${name}.description`);

/** @type {import("../../../types/index.d.ts").Command} */
export default {
	data: describe(new SlashCommandBuilder().setName("sample"), "commands:sample.sample.description")
		.addSubcommand(builder => subcommand(builder, "autocomplete")
			.addStringOption(option => describe(option.setName("input"), "commands:sample.sample.autocomplete.options.input")
				.setAutocomplete(true)
				.setRequired(true)))
		.addSubcommand(builder => subcommand(builder, "button"))
		.addSubcommand(builder => subcommand(builder, "menu"))
		.addSubcommand(builder => subcommand(builder, "modal"))
		.addSubcommand(builder => subcommand(builder, "pagination"))
		.addSubcommand(builder => subcommand(builder, "pagination_v2"))
		.addSubcommand(builder => subcommand(builder, "buttonwrapper"))
		.addSubcommand(builder => subcommand(builder, "create-poll"))
		.addSubcommand(builder => subcommand(builder, "overflow"))
		.addSubcommand(builder => subcommand(builder, "form"))
		.addSubcommand(builder => subcommand(builder, "upload")
			.addAttachmentOption(option => describe(option.setName("image"), "commands:sample.sample.upload.option")
				.setFileTypes("image")
				.setRequired(true)))
		.setContexts(InteractionContextType.Guild)
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall),
	options: {
		cooldown: 10,
		ownerOnly: false,
		devGuildOnly: true,
		bot_permissions: [],
	},

	async execute(interaction) {
		const { options } = interaction;

		switch (options.getSubcommand()) {
		case "autocomplete": {
			const Input = options.getString("input", true);

			await interaction.reply({
				content: `${Input}`,
			});
		} break;

		case "button": {
			const row = new ActionRowBuilder().addComponents(
				new ButtonBuilder()
					.setCustomId("sample")
					.setStyle(ButtonStyle.Secondary)
					.setLabel(t("commands:sample.sample.button.label", { lng: interaction.locale })),
			);

			await interaction.reply({
				components: [row],
			});
		} break;

		case "menu": {
			const row = new ActionRowBuilder().addComponents(
				new StringSelectMenuBuilder()
					.setCustomId("string_sample")
					.setOptions(
						{
							label: "sample option",
							value: "sample_option",
						},
						{
							label: "sample option_two",
							value: "sample_option_two",
						},
					),
			);

			const row2 = new ActionRowBuilder().addComponents(
				new UserSelectMenuBuilder().setCustomId("user_sample"),
			);

			const row3 = new ActionRowBuilder().addComponents(
				new MentionableSelectMenuBuilder().setCustomId("mentionable_sample"),
			);

			const row4 = new ActionRowBuilder().addComponents(
				new ChannelSelectMenuBuilder().setCustomId("channel_sample"),
			);

			const row5 = new ActionRowBuilder().addComponents(
				new RoleSelectMenuBuilder().setCustomId("role_sample"),
			);

			await interaction.reply({
				components: [row, row2, row3, row4, row5],
			});
		} break;

		case "modal": {
			const modal = new ModalBuilder()
				.setCustomId("sample")
				.setTitle(t("commands:sample.sample.modal.title", { lng: interaction.locale }));

			const sampleInput = new TextInputBuilder()
				.setCustomId("sample_input")
				.setStyle(TextInputStyle.Short)
				.setPlaceholder(t("commands:sample.sample.modal.placeholder", { lng: interaction.locale }))
				.setRequired(true);

			const sampleLabel = new LabelBuilder()
				.setLabel(t("commands:sample.sample.modal.label", { lng: interaction.locale }))
				.setDescription(t("commands:sample.sample.modal.input_description", { lng: interaction.locale }))
				.setTextInputComponent(sampleInput);

			modal.setLabelComponents(sampleLabel);

			await interaction.showModal(modal);
		} break;

		case "overflow":
			await interaction.reply({
				flags: MessageFlags.IsComponentsV2,
				components: [buildSampleMenu({ locale: interaction.locale })],
			});
			break;

		case "form":
			await interaction.showModal(buildSampleForm(interaction.locale));
			break;

		case "upload": {
			const image = options.getAttachment("image", true);

			// Discord filters only by the file name, so the type is checked again.
			if (!image.contentType?.startsWith("image/")) {
				await interaction.reply({ content: t("commands:sample.sample.upload.not_image", { lng: interaction.locale, member: interaction.user.toString() }), flags: MessageFlags.Ephemeral });
				break;
			}

			await interaction.reply({
				flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
				components: [
					new ContainerBuilder()
						.addTextDisplayComponents(display => display.setContent(t("commands:sample.sample.upload.result", {
							lng: interaction.locale,
							name: escapeMarkdown(image.name),
							size: Math.ceil(image.size / 1024),
						})))
						.addMediaGalleryComponents(gallery => gallery.addItems(item => item.setURL(image.url))),
				],
			});
		} break;

		case "pagination": {
			const embeds = getPageStrings(interaction.locale).map(page => new EmbedBuilder().setColor(config.color).setDescription(page));

			await buttonPagination(interaction, embeds);
		} break;

		case "pagination_v2":
			{
				await buttonPaginationV2(interaction, getPageStrings(interaction.locale));
			}
			break;

		case "buttonwrapper": {
			const buttons = [
				new ButtonBuilder()
					.setCustomId("say_hello")
					.setStyle(ButtonStyle.Secondary)
					.setLabel(t('commands:sample.sample.buttonwrapper.say_hello', { lng: interaction.locale })),
				new ButtonBuilder()
					.setLabel(t('commands:sample.sample.buttonwrapper.cool_template', { lng: interaction.locale }))
					.setStyle(ButtonStyle.Link)
					.setURL(config.repositoryUrl),
			];

			await interaction.reply({
				content: t('commands:sample.sample.buttonwrapper.content', { lng: interaction.locale }),
				components: buttonWrapper(buttons),
			});
		} break;

		case "create-poll": {
			await interaction.reply({
				poll: {
					question: { text: t("commands:sample.sample.create-poll.question", { lng: interaction.locale }) },
					answers: /** @type {string[]} */ (t("commands:sample.sample.create-poll.answers", { lng: interaction.locale, returnObjects: true })).map(answer => ({ text: answer })),
					allowMultiselect: false,
					duration: 2,
					layoutType: PollLayoutType.Default,
				},
			});
		} break;
		}
	},

	async autocomplete(interaction) {
		const { options } = interaction;

		const choices = SAMPLE_CHOICES;

		const focusedValue = options.getFocused();
		if (focusedValue.length === 0) {
			return interaction.respond(
				choices.map(choice => ({ name: choice, value: choice })),
			);
		}

		const filtered = choices.filter(choice => choice.startsWith(focusedValue));

		return interaction.respond(
			filtered.map(choice => ({ name: choice, value: choice })),
		);
	},
};
