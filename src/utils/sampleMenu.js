import { MenuActionItemStyle, SectionBuilder, TextDisplayBuilder, time, TimestampStyles } from "discord.js";
import { t } from "i18next";
import config from "../../config.js";

/**
 * @param {object} options
 * @param {string} options.locale
 * @param {boolean} [options.locked] Disables the refresh action
 * @param {Date} [options.refreshedAt]
 */
export const buildSampleMenu = ({ locale: lng, locked = false, refreshedAt = new Date() }) => new SectionBuilder()
	.addTextDisplayComponents(new TextDisplayBuilder().setContent(t("commands:sample.sample.overflow.content", { lng, time: time(refreshedAt, TimestampStyles.LongTime) })))
	.setOverflowMenuAccessory(menu => menu.addGroups(
		group => group
			.setLabel(t("commands:sample.sample.overflow.group", { lng }))
			.addComponents(
				action => action
					.setStyle(MenuActionItemStyle.Default)
					.setCustomId("sample_menu:refresh")
					.setLabel(t("commands:sample.sample.overflow.refresh", { lng }))
					.setEmoji({ name: "🔄" })
					.setDisabled(locked),
				action => action
					.setStyle(MenuActionItemStyle.Default)
					.setCustomId(locked ? "sample_menu:unlock" : "sample_menu:lock")
					.setLabel(t(locked ? "commands:sample.sample.overflow.unlock" : "commands:sample.sample.overflow.lock", { lng }))
					.setDescription(t("commands:sample.sample.overflow.lock_description", { lng }))
					.setEmoji({ name: locked ? "🔓" : "🔒" }),
				action => action
					.setStyle(MenuActionItemStyle.Danger)
					.setCustomId("sample_menu:delete")
					.setLabel(t("commands:sample.sample.overflow.delete", { lng })),
			),
		group => group.addComponents(action => action.setStyle(MenuActionItemStyle.Link).setLabel("GitHub").setURL(config.repositoryUrl)),
	));
