// Must be imported before anything that imports config.js
process.env.DISCORD_TOKEN = "test-token";
process.env.CLIENT_ID = "123456789012345678";
process.env.GUILD_ID = "123456789012345679";
process.env.SQLITE_PATH = ":memory:";
delete process.env.POSTGRES_URL;
delete process.env.REDIS_URL;
delete process.env.CHANNEL_ID;
delete process.env.DEVELOPERS;
process.env.LOG_LEVEL = "silent";

import { Collection } from "discord.js";

export class FakeRedis {
	status = "ready";
	store = new Map();

	async get(key) {
		const entry = this.store.get(key);

		return entry && entry.expires > Date.now() ? entry.value : null;
	}

	async set(key, value, unit, amount, nx) {
		const entry = this.store.get(key);

		if (nx === "NX" && entry && entry.expires > Date.now()) return null;

		const ms = unit === "EX" ? amount * 1000 : unit === "PX" ? amount : Infinity;

		this.store.set(key, { value, expires: Date.now() + ms });
		return "OK";
	}

	async pttl(key) {
		const entry = this.store.get(key);

		return entry && entry.expires > Date.now() ? entry.expires - Date.now() : -2;
	}
}

export const createClient = (overrides = {}) => ({
	commands: new Collection(),
	components: new Collection(),
	cooldowns: new Collection(),
	redis: new FakeRedis(),
	db: { UserSettings: { findOne: async () => null }, Guild: { findOne: async () => null } },
	...overrides,
});

export const createInteraction = (overrides = {}) => {
	const sent = [];
	const interaction = {
		client: createClient(),
		user: { id: "100", toString: () => "<@100>" },
		locale: "en-US",
		guild: null,
		deferred: false,
		replied: false,
		sent,
		reply: async (payload) => {
			interaction.replied = true;
			sent.push(payload);
		},
		followUp: async (payload) => sent.push(payload),
		...overrides,
	};

	return interaction;
};
