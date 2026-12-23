import { ShardingManager } from "discord.js";
import config from "./config.js";
import { migrateUp } from "./db/migrator.js";
import { createLogger } from "./src/utils/logger.js";

const log = createLogger("sharding");

const manager = new ShardingManager('./src/bot.js', {
	totalShards: "auto",
	respawn: true,
	token: config.token,
	mode: 'process',
});

manager.on("shardCreate", (shard) => {
	log.info(`Shard ${shard.id} launched.`);
	shard.on('message', (message) => {
		if (message === 'respawn') {
			log.warn(`Shard ${shard.id} by requesting a restart.`);
			shard.respawn().then(() => {
				log.info(`Shard ${shard.id} successfully restarted.`);
			}).catch((err) => {
				log.error({ err }, `Error on restart shard ${shard.id}`);
			});
		}
	});
});

// Apply pending database migrations once here, not in every shard.
await migrateUp();

manager.spawn({
	amount: "auto",
	delay: 1500,
	timeout: 30000,
}).then(async () => {
	log.info(`All shards were successfully launched.`);
}).catch((err) => {
	log.error({ err }, "Error when launching shards");
});
