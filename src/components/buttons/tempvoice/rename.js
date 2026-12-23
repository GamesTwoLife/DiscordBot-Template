import { ModalBuilder, TextInputBuilder, TextInputStyle } from "discord.js";
import { t } from "i18next";
import { getControlledChannel } from "../../../utils/tempVoicePanel.js";

/** @type {import("../../../../types/index.d.ts").Button} */
export default {
	customId: "tempvoice:rename",
	type: "button",
	options: {
		cooldown: 3,
	},

	async execute(interaction) {
		const controlled = await getControlledChannel(interaction);

		if (!controlled) return;

		const { channel } = controlled;
		const lng = interaction.locale;

		await interaction.showModal(new ModalBuilder()
			// The channel id makes the cooldown of the modal separate for every channel.
			.setCustomId(`tempvoice:rename_modal:${channel.id}`)
			.setTitle(t("commands:features.tempvoice.panel.rename", { lng }))
			.addLabelComponents(label => label
				.setLabel(t("commands:features.tempvoice.panel.rename_label", { lng }))
				.setTextInputComponent(new TextInputBuilder()
					.setCustomId("name")
					.setStyle(TextInputStyle.Short)
					.setMaxLength(100)
					.setValue(channel.name)
					.setRequired(true))));
	},
};
