import { ContainerBuilder, escapeMarkdown, MessageFlags } from "discord.js";
import { t } from "i18next";
import { toHex } from "../../../utils/color.js";
import { DEFAULT_FORM_COLOR } from "../../../utils/sampleForm.js";

/** @type {import("../../../../types/index.d.ts").Modal} */
export default {
	customId: "sample_form",
	type: "modalSubmit",

	async execute(interaction) {
		if (!interaction.isModalSubmit()) return;

		const { fields, locale: lng } = interaction;
		const none = t("commands:sample.sample.form.none", { lng });

		const level = fields.getRadioGroup("level", true);
		const topics = fields.getCheckboxGroup("topics");
		const files = fields.getUploadedFiles("files");
		const color = fields.getPickedColor("color");
		const isPublic = fields.getCheckbox("public");

		const content = t("commands:sample.sample.form.result", {
			lng,
			level: t(`commands:sample.sample.form.levels.${level}`, { lng }),
			topics: topics.map(topic => t(`commands:sample.sample.form.topics_list.${topic}`, { lng })).join(", ") || none,
			files: files?.map(file => escapeMarkdown(file.name)).join(", ") || none,
			color: color === null ? none : toHex(color),
		});

		await interaction.reply({
			flags: isPublic ? MessageFlags.IsComponentsV2 : MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
			allowedMentions: { parse: [] },
			components: [
				new ContainerBuilder()
					.setAccentColor(color ?? DEFAULT_FORM_COLOR)
					.addTextDisplayComponents(display => display.setContent(content)),
			],
		});
	},
};
