import { ModalBuilder, UserSelectMenuBuilder } from "discord.js";
import { t } from "i18next";
import { ACCESS_PERMISSIONS, getControlledChannel } from "../../../utils/tempVoicePanel.js";

/** @type {import("../../../../types/index.d.ts").MenuAction} */
export default {
	customId: "tempvoice:invite",
	type: "menuAction",
	options: {
		cooldown: 3,
		bot_permissions: [...ACCESS_PERMISSIONS, "CreateInstantInvite"],
	},

	async execute(interaction) {
		if (!await getControlledChannel(interaction)) return;

		const lng = interaction.locale;

		await interaction.showModal(new ModalBuilder()
			.setCustomId("tempvoice:invite_modal")
			.setTitle(t("commands:features.tempvoice.panel.invite", { lng }))
			.addLabelComponents(label => label
				.setLabel(t("commands:features.tempvoice.panel.invite_label", { lng }))
				.setDescription(t("commands:features.tempvoice.panel.invite_description", { lng }))
				.setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId("users").setMaxValues(10).setRequired(true))));
	},
};
