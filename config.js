import dotenv from "dotenv";
import { z } from "zod";
import { resources } from "./locales/resources.js";

dotenv.config({ quiet: true });

/**
 * @param {string | undefined} value
 * @returns {string[]}
 */
export const parseList = (value) => (value ?? "").split(",").map(id => id.replace(/[\s"'[\]]/g, "")).filter(Boolean);

/**
 * @param {string | undefined} value
 * @param {number} fallback
 * @returns {number}
 */
export const parseNumber = (value, fallback) => {
	const number = Number(value);

	return Number.isFinite(number) && number > 0 ? number : fallback;
};

const snowflake = z.string().regex(/^\d{17,20}$/, "must be a Discord ID (17-20 digits)");
const flag = z.enum(["true", "false"]).default("false").transform(value => value === "true");
const positive = (fallback) => z.string().optional().transform(value => parseNumber(value, fallback));

const isTimeZone = (value) => {
	try {
		new Intl.DateTimeFormat("en-US", { timeZone: value });
		return true;
	} catch {
		return false;
	}
};

const envSchema = z.object({
	DISCORD_TOKEN: z.string().min(1, "is required"),
	CLIENT_ID: snowflake,
	GUILD_ID: snowflake,
	CHANNEL_ID: snowflake.optional(),
	POSTGRES_URL: z.string().regex(/^postgres(ql)?:\/\//, "must start with postgres:// or postgresql://").optional(),
	REDIS_URL: z.string().regex(/^rediss?:\/\//, "must start with redis:// or rediss://").optional(),
	REDIS_PREFIX: z.string().default("bot:"),
	SQLITE_PATH: z.string().default("database.sqlite"),
	DEVELOPERS: z.string().optional().transform(parseList),

	DEFAULT_LOCALE: z.string().default("en").refine(value => value in resources, `must be one of: ${Object.keys(resources).join(", ")}`),
	TIMEZONE: z.string().default("Europe/Kyiv").refine(isTimeZone, "must be a valid IANA time zone"),
	DEFAULT_COOLDOWN: positive(5),
	PRESENCE_STATUS: z.enum(["online", "idle", "dnd", "invisible"]).default("idle"),

	LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
	// Without a value the format depends on the output: colored text in a terminal, JSON otherwise.
	LOG_PRETTY: z.enum(["true", "false"]).optional().transform(value => (value === undefined ? undefined : value === "true")),
	LOG_FILE: z.string().optional(),

	ENABLE_MESSAGE_COMMANDS: flag,
	MESSAGE_PREFIX: z.string().min(1).max(5).default("!"),
	ENABLE_GUILD_MEMBERS: flag,

	TIMELY_MIN: positive(250),
	TIMELY_MAX: positive(749),
	TIMELY_COOLDOWN_HOURS: positive(12),
});

/** @param {Record<string, string | undefined>} env */
export const parseEnv = (env) => {
	// Empty values in .env ("CHANNEL_ID=") are treated as "not set".
	const cleaned = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== undefined && value !== ""));
	const result = envSchema.safeParse(cleaned);

	if (!result.success) {
		const problems = result.error.issues.map(issue => `  - ${issue.path.join(".")}: ${issue.message}`).join("\n");

		throw new Error(`Invalid environment configuration (.env):\n${problems}`);
	}

	const e = result.data;

	if (e.TIMELY_MIN > e.TIMELY_MAX) throw new Error("Invalid environment configuration (.env):\n  - TIMELY_MIN: must not be greater than TIMELY_MAX");

	return {
		token: e.DISCORD_TOKEN,
		postgresUri: e.POSTGRES_URL,
		redisUri: e.REDIS_URL,
		sqlitePath: e.SQLITE_PATH,
		redisPrefix: e.REDIS_PREFIX,
		developers: e.DEVELOPERS,
		clientId: e.CLIENT_ID,
		guildId: e.GUILD_ID,
		channelId: e.CHANNEL_ID,

		defaultLocale: e.DEFAULT_LOCALE,
		timezone: e.TIMEZONE,
		defaultCooldown: e.DEFAULT_COOLDOWN,
		presenceStatus: e.PRESENCE_STATUS,
		presenceUpdateInterval: 60_000,

		log: { level: e.LOG_LEVEL, pretty: e.LOG_PRETTY ?? Boolean(process.stdout.isTTY), file: e.LOG_FILE },

		features: {
			messageCommands: { enabled: e.ENABLE_MESSAGE_COMMANDS, prefix: e.MESSAGE_PREFIX },
			guildMembers: e.ENABLE_GUILD_MEMBERS,
		},

		color: 3092790,
		transparent_line: "https://cdn.discordapp.com/attachments/772218365413818428/1079003352408543302/11112.png",
		repositoryUrl: "https://github.com/GamesTwoLife/DiscordBot-Template",

		economy: {
			timely: {
				min: e.TIMELY_MIN,
				max: e.TIMELY_MAX,
				cooldownHours: e.TIMELY_COOLDOWN_HOURS,
			},
		},
	};
};

export default parseEnv(process.env);
