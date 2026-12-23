import { Events } from "discord.js";
import { handleVoiceStateUpdate } from "../../utils/tempVoice.js";

export default {
	name: Events.VoiceStateUpdate,
	/**
	 * @param {import("discord.js").VoiceState} oldState
	 * @param {import("discord.js").VoiceState} newState
	 * @param {import("../../../types/index.d.ts").MainClient} client
	 */
	async execute(oldState, newState, client) {
		await handleVoiceStateUpdate(client, oldState, newState);
	},
};
