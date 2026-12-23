import {
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
	ContainerBuilder,
	MediaGalleryBuilder,
	SectionBuilder,
	SeparatorBuilder,
	SeparatorSpacingSize,
	StringSelectMenuBuilder,
	TextDisplayBuilder,
	time,
	TimestampStyles,
} from "discord.js";
import { t } from "i18next";

export const THEMES = {
	blurple: 0x5865f2,
	red: 0xed4245,
	green: 0x57f287,
};

export const DEFAULT_THEME = "blurple";

/**
 * @param {object} options
 * @param {import("discord.js").Client} options.client
 * @param {import("discord.js").User} options.user
 * @param {string} options.locale
 * @param {string} [options.theme]
 * @param {Date} [options.refreshedAt]
 * @returns {ContainerBuilder}
 */
export const buildLayoutDemo = ({ client, user, locale, theme = DEFAULT_THEME, refreshedAt = new Date() }) => {
	const lng = locale;
	const safeTheme = theme in THEMES ? theme : DEFAULT_THEME;

	return new ContainerBuilder()
		.setAccentColor(THEMES[safeTheme])
		.addSectionComponents(
			new SectionBuilder()
				.addTextDisplayComponents(
					new TextDisplayBuilder().setContent(`## ${t("commands:sample.components.layout.title", { lng })}`),
					new TextDisplayBuilder().setContent(t("commands:sample.components.layout.intro", { lng, user: user.toString() })),
				)
				.setThumbnailAccessory(thumbnail => thumbnail.setURL(user.displayAvatarURL({ size: 256 })).setDescription(user.username)),
		)
		.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large))
		.addMediaGalleryComponents(
			new MediaGalleryBuilder().addItems(
				item => item.setURL(client.user.displayAvatarURL({ size: 512 })).setDescription(client.user.username),
				item => item.setURL(user.displayAvatarURL({ size: 512 })).setDescription(user.username),
			),
		)
		.addTextDisplayComponents(
			new TextDisplayBuilder().setContent(t("commands:sample.components.layout.refreshed", { lng, time: time(refreshedAt, TimestampStyles.RelativeTime) })),
		)
		.addSeparatorComponents(new SeparatorBuilder().setDivider(false).setSpacing(SeparatorSpacingSize.Small))
		.addActionRowComponents(
			/** @type {ActionRowBuilder<StringSelectMenuBuilder>} */ (new ActionRowBuilder()).addComponents(
				new StringSelectMenuBuilder()
					.setCustomId("components_theme")
					.setPlaceholder(t("commands:sample.components.layout.select_placeholder", { lng }))
					.addOptions(Object.keys(THEMES).map(name => ({
						label: t(`commands:sample.components.themes.${name}`, { lng }),
						value: name,
						default: name === safeTheme,
					}))),
			),
		)
		.addActionRowComponents(
			/** @type {ActionRowBuilder<ButtonBuilder>} */ (new ActionRowBuilder()).addComponents(
				new ButtonBuilder()
					.setCustomId(`components_refresh:${safeTheme}`)
					.setStyle(ButtonStyle.Primary)
					.setLabel(t("commands:sample.components.layout.refresh", { lng })),
			),
		);
};
