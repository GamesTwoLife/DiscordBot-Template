import pino from "pino";
import prettyStream from "pino-pretty";
import config from "../../config.js";

const { level, pretty, file } = config.log;

const MODULE_COLORS = ["cyan", "magenta", "blue", "green", "yellow"];

const moduleColor = name => MODULE_COLORS[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % MODULE_COLORS.length];

const createConsole = () => (pretty
	? prettyStream({
		colorize: !process.env.NO_COLOR,
		customColors: "fatal:bgRed,error:red,warn:yellow,info:green,debug:blue,trace:gray,message:reset",
		translateTime: "SYS:HH:MM:ss",
		ignore: "pid,hostname,module",
		messageFormat: (log, messageKey, _label, { colors }) => {
			const tag = log.module ? `${colors[moduleColor(String(log.module))](`[${log.module}]`)} ` : "";

			return `${tag}${log[messageKey] ?? ""}`;
		},
		// Written synchronously, so the last lines are not lost on process.exit().
		sync: true,
	})
	: process.stdout);

const createDestination = () => {
	if (!file) return createConsole();

	return pino.multistream([
		{ level: "trace", stream: createConsole() },
		{ level: "trace", stream: pino.destination({ dest: file, mkdir: true, sync: false }) },
	]);
};

export const logger = pino({ level }, createDestination());

/** @param {string} module */
export const createLogger = (module) => logger.child({ module });
