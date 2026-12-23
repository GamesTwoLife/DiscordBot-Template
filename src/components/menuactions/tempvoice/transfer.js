import { ModalBuilder, UserSelectMenuBuilder } from "discord.js";
import { t } from "i18next";
import { ACCESS_PERMISSIONS, getControlledChannel } from "../../../utils/tempVoicePanel.js";

/** @type {import("../../../../types/index.d.ts").MenuAction} */
export default {
	customId: "tempvoice:transfer",
	type: "menuAction",
	options: {
		cooldown: 3,
		bot_permissions: ACCESS_PERMISSIONS,
	},

	async execute(interaction) {
		if (!await getControlledChannel(interaction)) return;

		const lng = interaction.locale;

		await interaction.showModal(new ModalBuilder()
			.setCustomId("tempvoice:transfer_modal")
			.setTitle(t("commands:features.tempvoice.panel.transfer", { lng }))
			.addLabelComponents(label => label
				.setLabel(t("commands:features.tempvoice.panel.transfer_label", { lng }))
				.setDescription(t("commands:features.tempvoice.panel.transfer_description", { lng }))
				.setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId("user").setRequired(true))));
	},
};
