import { RESTEvents } from "discord.js";
import { createLogger } from "../../utils/logger.js";

const log = createLogger("rate-limit");

export default {
	name: RESTEvents.RateLimited,

	/** @param {import('discord.js').RateLimitData} rateLimitInfo */
	execute(rateLimitInfo) {
		log.warn({
			global: rateLimitInfo.global,
			hash: rateLimitInfo.hash,
			limit: rateLimitInfo.limit,
			majorParameter: rateLimitInfo.majorParameter,
			method: rateLimitInfo.method,
			route: rateLimitInfo.route,
			timeToReset: rateLimitInfo.timeToReset,
			url: rateLimitInfo.url,
		}, "Rate limited");
	},
};
