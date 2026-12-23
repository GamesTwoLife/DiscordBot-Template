import { ModalBuilder, TextInputBuilder, TextInputStyle } from "discord.js";
import { t } from "i18next";
import { MAX_STATUS_LENGTH } from "../../../utils/tempVoice.js";
import { getControlledChannel } from "../../../utils/tempVoicePanel.js";

/** @type {import("../../../../types/index.d.ts").MenuAction} */
export default {
	customId: "tempvoice:status",
	type: "menuAction",
	options: {
		cooldown: 3,
		bot_permissions: ["SetVoiceChannelStatus"],
	},

	async execute(interaction) {
		const controlled = await getControlledChannel(interaction);

		if (!controlled) return;

		const lng = interaction.locale;
		const input = new TextInputBuilder()
			.setCustomId("status")
			.setStyle(TextInputStyle.Short)
			.setMaxLength(MAX_STATUS_LENGTH)
			.setRequired(false);

		if (controlled.channel.status) input.setValue(controlled.channel.status);

		await interaction.showModal(new ModalBuilder()
			.setCustomId("tempvoice:status_modal")
			.setTitle(t("commands:features.tempvoice.panel.status", { lng }))
			.addLabelComponents(label => label
				.setLabel(t("commands:features.tempvoice.panel.status_label", { lng }))
				.setDescription(t("commands:features.tempvoice.panel.status_description", { lng }))
				.setTextInputComponent(input)));
	},
};
