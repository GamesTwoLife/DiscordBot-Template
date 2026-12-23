import { ModalBuilder } from "discord.js";
import { t } from "i18next";
import config from "../../config.js";

const LEVELS = ["beginner", "intermediate", "advanced"];
const TOPICS = ["commands", "components", "database"];

/** @param {string} lng */
export const buildSampleForm = (lng) => {
	const label = key => t(`commands:sample.sample.form.${key}`, { lng });

	return new ModalBuilder()
		.setCustomId("sample_form")
		.setTitle(label("title"))
		.addLabelComponents(
			field => field
				.setLabel(label("level"))
				.setRadioGroupComponent(group => group
					.setCustomId("level")
					.setRequired(true)
					.addOptions(LEVELS.map((value, index) => ({ label: label(`levels.${value}`), value, default: index === 0 })))),
			field => field
				.setLabel(label("topics"))
				.setCheckboxGroupComponent(group => group
					.setCustomId("topics")
					.setRequired(false)
					.setMinValues(0)
					.addOptions(TOPICS.map(value => ({ label: label(`topics_list.${value}`), value })))),
			field => field
				.setLabel(label("files"))
				.setDescription(label("files_description"))
				.setFileUploadComponent(upload => upload.setCustomId("files").setFileTypes("image", ".pdf").setRequired(false).setMinValues(0).setMaxValues(3)),
			field => field
				.setLabel(label("color"))
				.setDescription(label("optional"))
				.setColorPickerComponent(picker => picker.setCustomId("color").setRequired(false)),
			field => field
				.setLabel(label("public"))
				.setDescription(label("public_description"))
				.setCheckboxComponent(checkbox => checkbox.setCustomId("public").setDefault(false)),
		);
};

export const DEFAULT_FORM_COLOR = config.color;
