import {
	ActionRowBuilder,
	ApplicationIntegrationType,
	AttachmentBuilder,
	ButtonBuilder,
	ButtonStyle,
	CollapsibleBuilder,
	ContainerBuilder,
	FileBuilder,
	InteractionContextType,
	MediaGalleryBuilder,
	MenuActionItemStyle,
	MessageFlags,
	ModalBuilder,
	OverflowMenuBuilder,
	SectionBuilder,
	SeparatorBuilder,
	SeparatorSpacingSize,
	SlashCommandBuilder,
	TextDisplayBuilder,
	ThumbnailSize,
} from "discord.js";
import { t } from "i18next";
import config from "../../../config.js";
import { buildLayoutDemo, THEMES } from "../../utils/componentsDemo.js";
import { localizations, text } from "../../utils/localize.js";

const SUBCOMMANDS = ["gallery", "file", "separator", "section", "container", "layout", "thumbnail", "collapsible", "overflow", "color"];

/** @type {(keyof typeof ThumbnailSize)[]} */
const THUMBNAIL_SIZES = ["LargeResponsive", "Large", "MediumResponsive", "Medium", "Small"];

const display = content => new TextDisplayBuilder().setContent(content);

const helloButton = lng => new ButtonBuilder()
	.setCustomId("say_hello")
	.setStyle(ButtonStyle.Success)
	.setLabel(t("commands:sample.sample.buttonwrapper.say_hello", { lng }));

/** @type {import("../../../types/index.d.ts").Command} */
export default {
	data: SUBCOMMANDS.reduce((builder, name) => builder.addSubcommand(subcommand => subcommand
		.setName(name)
		.setDescription(text(`commands:sample.components.${name}.description`))
		.setDescriptionLocalizations(localizations(`commands:sample.components.${name}.description`))),
	new SlashCommandBuilder()
		.setName("components")
		.setDescription(text("commands:sample.components.description"))
		.setDescriptionLocalizations(localizations("commands:sample.components.description"))
		.setContexts(InteractionContextType.Guild)
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall)),
	options: {
		cooldown: 5,
		ownerOnly: false,
		devGuildOnly: true,
		bot_permissions: [],
	},

	async execute(interaction) {
		const { client, user, guild, locale: lng } = interaction;
		const subcommand = interaction.options.getSubcommand();
		const payload = { flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } };

		switch (subcommand) {
		case "gallery":
			payload.components = [
				new ContainerBuilder()
					.addTextDisplayComponents(display(t("commands:sample.components.gallery.title", { lng })))
					.addMediaGalleryComponents(
						new MediaGalleryBuilder().addItems(
							item => item.setURL(client.user.displayAvatarURL({ size: 512 })).setDescription(client.user.username),
							item => item.setURL(user.displayAvatarURL({ size: 512 })).setDescription(user.username),
							item => item.setURL(guild.iconURL({ size: 512 }) ?? client.user.displayAvatarURL({ size: 512 })).setDescription(guild.name),
							item => item.setURL(user.displayAvatarURL({ size: 512 })).setDescription(t("commands:sample.components.gallery.spoiler", { lng })).setSpoiler(true),
						),
					),
			];
			break;

		case "file": {
			const name = "report.txt";
			const report = t("commands:sample.components.file.report", { lng, user: user.username, date: new Date().toISOString() });

			payload.files = [new AttachmentBuilder(Buffer.from(report, "utf8"), { name })];
			payload.components = [
				new ContainerBuilder()
					.addTextDisplayComponents(display(t("commands:sample.components.file.title", { lng })))
					.addFileComponents(new FileBuilder().setURL(`attachment://${name}`)),
			];
			break;
		}

		case "separator":
			payload.components = [
				new ContainerBuilder()
					.addTextDisplayComponents(display(t("commands:sample.components.separator.small_divider", { lng })))
					.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
					.addTextDisplayComponents(display(t("commands:sample.components.separator.large_divider", { lng })))
					.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large))
					.addTextDisplayComponents(display(t("commands:sample.components.separator.no_divider", { lng })))
					.addSeparatorComponents(new SeparatorBuilder().setDivider(false).setSpacing(SeparatorSpacingSize.Large))
					.addTextDisplayComponents(display(t("commands:sample.components.separator.end", { lng }))),
			];
			break;

		case "section":
			payload.components = [
				new ContainerBuilder()
					.addSectionComponents(
						new SectionBuilder()
							.addTextDisplayComponents(display(t("commands:sample.components.section.with_thumbnail", { lng })))
							.setThumbnailAccessory(thumbnail => thumbnail.setURL(user.displayAvatarURL({ size: 256 })).setDescription(user.username)),
					)
					.addSeparatorComponents(new SeparatorBuilder())
					.addSectionComponents(
						new SectionBuilder()
							.addTextDisplayComponents(display(t("commands:sample.components.section.with_button", { lng })))
							.setButtonAccessory(helloButton(lng)),
					)
					.addSeparatorComponents(new SeparatorBuilder())
					.addSectionComponents(
						new SectionBuilder()
							.addTextDisplayComponents(display(t("commands:sample.components.section.with_link", { lng })))
							.setButtonAccessory(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel("GitHub").setURL(config.repositoryUrl)),
					),
			];
			break;

		case "container":
			payload.components = [
				new ContainerBuilder().setAccentColor(0x57f287).addTextDisplayComponents(display(t("commands:sample.components.container.green", { lng }))),
				new ContainerBuilder().setAccentColor(0xed4245).addTextDisplayComponents(display(t("commands:sample.components.container.red", { lng }))),
				new ContainerBuilder().setSpoiler(true).addTextDisplayComponents(display(t("commands:sample.components.container.spoiler", { lng }))),
				display(t("commands:sample.components.container.plain", { lng })),
			];
			break;

		case "layout":
			payload.components = [buildLayoutDemo({ client, user, locale: lng })];
			break;

		case "thumbnail":
			payload.components = [
				new ContainerBuilder().addSectionComponents(
					THUMBNAIL_SIZES.map(size => new SectionBuilder()
						.addTextDisplayComponents(display(t("commands:sample.components.thumbnail.size", { lng, size })))
						.setThumbnailAccessory(thumbnail => thumbnail
							.setURL(user.displayAvatarURL({ size: 256 }))
							.setDescription(user.username)
							.setSize(ThumbnailSize[size]))),
				),
			];
			break;

		case "collapsible":
			payload.components = [
				display(t("commands:sample.components.collapsible.title", { lng })),
				new CollapsibleBuilder().addItems(
					item => item
						.setLabel(t("commands:sample.components.collapsible.first_label", { lng }))
						.setDescription(t("commands:sample.components.collapsible.first_description", { lng }))
						.setExpanded(true)
						.addTextDisplayComponents(display(t("commands:sample.components.collapsible.first_text", { lng }))),
					item => item
						.setLabel(t("commands:sample.components.collapsible.second_label", { lng }))
						.addSectionComponents(
							new SectionBuilder()
								.addTextDisplayComponents(display(t("commands:sample.components.collapsible.second_text", { lng })))
								.setThumbnailAccessory(thumbnail => thumbnail
									.setURL(user.displayAvatarURL({ size: 256 }))
									.setDescription(user.username)
									.setSize(ThumbnailSize.Small)),
						),
					item => item
						.setLabel(t("commands:sample.components.collapsible.third_label", { lng }))
						.addTextDisplayComponents(display(t("commands:sample.components.collapsible.third_text", { lng })))
						.addSeparatorComponents(new SeparatorBuilder())
						.addActionRowComponents(/** @type {ActionRowBuilder<ButtonBuilder>} */ (new ActionRowBuilder()).addComponents(helloButton(lng))),
				),
			];
			break;

		case "overflow":
			payload.components = [
				new SectionBuilder()
					.addTextDisplayComponents(display(t("commands:sample.components.overflow.title", { lng })))
					.setOverflowMenuAccessory(menu => menu.addGroups(
						group => group
							.setLabel(t("commands:sample.components.overflow.group", { lng }))
							.addComponents(
								action => action
									.setStyle(MenuActionItemStyle.Default)
									.setCustomId("components_menu:edit")
									.setLabel(t("commands:sample.components.overflow.edit", { lng }))
									.setDescription(t("commands:sample.components.overflow.edit_description", { lng }))
									.setEmoji({ name: "✏️" }),
								action => action
									.setStyle(MenuActionItemStyle.Danger)
									.setCustomId("components_menu:remove")
									.setLabel(t("commands:sample.components.overflow.remove", { lng })),
							),
						group => group.addComponents(
							action => action.setStyle(MenuActionItemStyle.Link).setLabel("GitHub").setURL(config.repositoryUrl),
						),
					)),
				display(t("commands:sample.components.overflow.row", { lng })),
				/** @type {ActionRowBuilder<ButtonBuilder | OverflowMenuBuilder>} */ (new ActionRowBuilder()).addComponents(
					helloButton(lng),
					new OverflowMenuBuilder().addGroups(group => group.addComponents(
						action => action
							.setStyle(MenuActionItemStyle.Default)
							.setCustomId("components_menu:copy")
							.setLabel(t("commands:sample.components.overflow.copy", { lng })),
						action => action
							.setStyle(MenuActionItemStyle.Default)
							.setCustomId("components_menu:disabled")
							.setLabel(t("commands:sample.components.overflow.disabled", { lng }))
							.setDisabled(true),
					)),
				),
			];
			break;

		case "color":
			await interaction.showModal(new ModalBuilder()
				.setCustomId("components_color")
				.setTitle(t("commands:sample.components.color.title", { lng }))
				.addLabelComponents(
					label => label
						.setLabel(t("commands:sample.components.color.accent", { lng }))
						.setColorPickerComponent(picker => picker.setCustomId("accent").setDefaultColor(THEMES.blurple).setRequired(true)),
					label => label
						.setLabel(t("commands:sample.components.color.banner", { lng }))
						.setDescription(t("commands:sample.components.color.banner_description", { lng }))
						.setColorPickerComponent(picker => picker.setCustomId("banner").setRequired(false)),
				));
			return;
		}

		await interaction.reply(payload);
	},
};
