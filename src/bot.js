import { Client, Collection, GatewayIntentBits, Partials } from "discord.js";
import { Redis } from "ioredis";
import config from "../config.js";
import { db } from "../db/index.js";
import sequelize from "./handlers/database.js";
import Event from "./handlers/Event.js";
import Command from "./handlers/Command.js";
import Component from "./handlers/Component.js";
import PrefixCommand from "./handlers/PrefixCommand.js";
import SlashUpdate from "./handlers/SlashUpdate.js";
import { initI18n } from "./utils/i18n.js";
import { createLogger } from "./utils/logger.js";
import { reportError } from "./utils/errorReporter.js";

const log = createLogger("bot");

const { messageCommands, guildMembers } = config.features;

/**
 * Request only the intents you really need. Privileged intents (GuildMembers, MessageContent)
 * are enabled with ENABLE_GUILD_MEMBERS / ENABLE_MESSAGE_COMMANDS and must also be turned on in the Developer Portal.
 */
const intents = [
	GatewayIntentBits.Guilds,
	GatewayIntentBits.GuildVoiceStates,
	GatewayIntentBits.GuildMessageReactions,
];

if (guildMembers) intents.push(GatewayIntentBits.GuildMembers);
if (messageCommands.enabled) intents.push(GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent);

/** @type {import("./../types/index.d.ts").MainClient} */
const client = new Client({
	failIfNotExists: false,
	allowedMentions: { parse: ["users", "roles"] },
	intents,
	// Needed to receive reactions on messages that are not in the cache (reaction roles).
	partials: [Partials.Message, Partials.Channel, Partials.Reaction, Partials.User],
	presence: {
		status: config.presenceStatus,
	},
});

// Awaited, so translations are ready before the commands (which call t() at import time) are loaded.
client.i18n = await initI18n();

client.db = db;
client.config = config;

client.commands = new Collection();
client.prefixCommands = new Collection();
client.cooldowns = new Collection();
client.components = new Collection();

const redisOptions = { retryStrategy: times => Math.min(times * 50, 2000) };

client.redis = config.redisUri ? new Redis(config.redisUri, redisOptions) : new Redis(redisOptions);

client.redis.on("ready", () => log.info("Connected to Redis"));
client.redis.on("error", error => log.error({ err: error }, "Redis error"));

client.reload = async () => {
	const commands = await Command(client, { fresh: true });
	const components = await Component(client, { fresh: true });

	await PrefixCommand(client, { fresh: true });

	return { commands: commands.loaded, components: components.loaded, failed: commands.failed + components.failed };
};

process.on("unhandledRejection", error => void reportError(client, "Unhandled Rejection", error));
process.on("uncaughtException", error => void reportError(client, "Uncaught Exception", error));

const shutdown = async (signal) => {
	log.info(`Received ${signal}, shutting down.`);

	try {
		await client.destroy();
		client.redis.disconnect();
		await sequelize.close();
	} catch (error) {
		log.error({ err: error }, "Error during shutdown");
	} finally {
		process.exit(0);
	}
};

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));

await sequelize.authenticate();
log.info("Database connected.");

await Event(client);
await Command(client);
await Component(client);
await PrefixCommand(client);

// Every shard loads the same commands, so only one of them needs to register them in Discord.
if (client.shard?.ids.includes(0) ?? true) await SlashUpdate(client);

void client.login(config.token);
