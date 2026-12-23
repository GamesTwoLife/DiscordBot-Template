# Discord.JS Bot Template — Clean, Scalable and Fully Customizable

![Version](https://img.shields.io/badge/version-v3.2.0-green.svg)
[![npm version](https://img.shields.io/npm/v/discord.js.svg)](https://www.npmjs.com/package/discord.js)
[![Documentation](https://img.shields.io/badge/Documentation-yes-brightgreen.svg)](https://github.com/GamesTwoLife/DiscordBot-Template#readme)
[![Maintained](https://img.shields.io/badge/Maintained%3F-yes-green.svg)](https://github.com/GamesTwoLife/DiscordBot-Template/graphs/commit-activity)

> An **open-source** `discord.js` bot template based on the official [discord.js guide](https://discordjs.guide/) to help you start building your own personal Discord bot!

## [Homepage](https://github.com/GamesTwoLife/DiscordBot-Template#readme)

## Introduction

The Discord Bot Template is an open-source `discord.js` bot template designed to kickstart your new bot project.  
It's a classic JavaScript template built on top of `discord.js`, Sequelize (PostgreSQL), Redis and i18next, not a framework.
With this template, you can scale any bot project (whether for one or multiple servers). It all depends on your creativity!

### Features

This template includes many built-in, useful, and flexible features such as:

#### • **Dynamic Event Handler:**

- All events are stored in the [events](https://github.com/GamesTwoLife/DiscordBot-Template/blob/master/src/events/) folder. You don't need to use `client.on()` in the main `index.js` file to handle events.
- Using a simple event scaffold, you can create as many event files as you want inside the events folder.

#### • **Dynamic Command Handler (for both Slash and Context Menu commands):**

- The template comes with a dynamic command handler that makes it very easy to set up and create commands.
- Commands inside the commands folder receive a [`ChatInputCommandInteraction`](https://discord.js.org/docs/packages/discord.js/14.29.0/ChatInputCommandInteraction:Class) or a [`ContextMenuCommandInteraction`](https://discord.js.org/docs/packages/discord.js/14.29.0/ContextMenuCommandInteraction:Class) object depending on the command type (slash or context menu).
- **IMPORTANT:** In this template, we register commands to Discord in only **one guild**. This is because there are two types of commands: guild and global. Guild commands are restricted to one server but update instantly, while global commands can take up to an hour to update. So, use guild commands during development and global commands in production. (You can change this by setting the `devGuildOnly` option in each command file: `true` for guild-only, `false` for global.)

#### • **Dynamic Button Interaction Handler:**

- This template includes a dynamic button interaction handler to capture and process button interactions.
- Buttons can be organized into different folders.

#### • **Dynamic Select Menu Interaction Handler:**

- This template includes a dynamic select menu interaction handler to capture and process select menu interactions.
- Menus can be organized into different folders.
- Items of overflow menus are handled the same way, from `src/components/menuactions` (`type: "menuAction"`).

#### • **Dynamic Modal Submit Interaction Handler:**

- Easily handle incoming modal submissions using the template's handler!
- Modals can be organized into different folders.

#### • **Dynamic Autocomplete Interaction Handler:**

- Easily handle incoming autocomplete requests using the template's handler!
- Fully dynamic for all your needs!

#### • **Built-in Features:**

- **Language selection** — `/language user|server|show`: every user (and server) can pick the bot language; stored in the database and cached in Redis.
- **Welcome messages** — `/welcome set|disable` (needs `ENABLE_GUILD_MEMBERS=true`).
- **Reaction roles** — `/reactionrole add|remove|list`.
- **Temporary voice channels** — `/tempvoice add|remove`: joining a lobby creates a personal channel that is deleted when empty. `add` accepts an optional `status` for the created channels (the bot needs the Set Voice Channel Status permission). The bot posts a control panel in the chat of the new channel: lock, hide, rename, member limit, allow or kick members, invite chosen users, status, transfer, claim and delete. Access, ownership and invite controls need the Manage Roles permission, invites also need Create Invite.
- **Message search** — `/search`: filters by text, author, channel and content. Shows only messages the user is allowed to read. Needs the Message Content intent enabled in the Developer Portal and the Read Message History permission.
- **Text (prefix) commands** — `src/prefixCommands`, enabled with `ENABLE_MESSAGE_COMMANDS=true` (needs the Message Content intent).
- **Hot reload** — `/reload` (developers only) reloads commands and components on every shard without a restart and re-registers changed commands.
- **Smart command registration** — the commands are sent to Discord only when they changed (hash stored in Redis).
- **Works in DMs and as a user app** — see `/about` for the contexts and integration types.
- **Components V2 examples** — `/components gallery|file|separator|section|container|layout|thumbnail|collapsible|overflow|color` and `/sample pagination_v2|overflow|form|upload`.
- **Privileged intents** (Server Members, Message Content) — can simply be switched on in the Developer Portal while the app can access fewer than 10,000 users. After that Discord has to approve them, and the approval is renewed every year ([details](https://docs.discord.com/developers/events/gateway#privileged-intents)).
- **Redis cooldowns, structured logging (pino), validated `.env` (zod), migrations (umzug), graceful shutdown.**

#### • **Highly Customizable:**

Using the template is easy and fun — you'll see!  
Since the template is written in plain JavaScript, you can customize it however you want. Your creativity is the limit!

#### • **Open-Source and Self-Hosted:**

> It's yours, you have full control.

## Installation

1. Clone the Repository and Move To Folder
```sh
git clone https://github.com/GamesTwoLife/DiscordBot-Template.git
```
```sh
cd DiscordBot-Template
```
2. Install Dependencies
```sh
npm install
```

## Configuration

- Rename `.env-sample` to `.env` and fill in the required environment variables inside it (e.g., database URI, API tokens, or secrets etc).
- `config.js` reads everything from `.env`; extend it according to your needs!
- **REQUIRED VARIABLES:**
- DISCORD_TOKEN=your_bot_token_here
- POSTGRES_URL=your_postgresql_url_connection
- REDIS_URL=your_redis_url_connection
- CLIENT_ID=your_bot_client_id
- GUILD_ID=your_guild_id_for_testing
- DEVELOPERS=comma,separated,user,ids (optional)

Requires Node.js 22+.
Without `POSTGRES_URL` the bot falls back to a local SQLite file (`SQLITE_PATH`, default `database.sqlite`).
Cooldowns are stored in Redis (shared between shards); without a running Redis they fall back to in-memory storage.
Other optional settings (`DEFAULT_LOCALE`, `TIMEZONE`, `DEFAULT_COOLDOWN`, `TIMELY_*`, ...) are listed in `.env-sample`.

## Database migrations

Pending migrations from [`db/migrations`](db/migrations) run automatically on start (once, by the ShardingManager). Useful commands:

```sh
npm run migrate          # apply pending migrations
npm run migrate:down     # revert the last migration
npm run migrate:status   # show executed / pending
```

To change the schema: edit the model in `db/` and add a new numbered file such as `db/migrations/005_add_something.js` exporting `up` and `down`. Databases created by older versions (`sequelize.sync`) are upgraded automatically.

## Run Your Bot

```sh
npm start
```

## Development

```sh
npm run lint        # ESLint
npm run typecheck   # TypeScript checks the JSDoc types (no build step)
npm test            # built-in Node.js test runner
```

All user-facing texts live in [`locales`](locales/) (`en` and `uk`); add a language by creating a folder and registering it in `locales/resources.js`. A test checks that every language has the same keys.

## Support

### Getting Help

- 📚 **Documentation**: [GitHub Wiki](https://github.com/GamesTwoLife/DiscordBot-Template/wiki)
- 💬 **Discord**: [Contact Developer](https://discord.gg/users/713064369705189446)
- 🐛 **Issues**: [GitHub Issues](https://github.com/GamesTwoLife/DiscordBot-Template/issues)

### Community Resources
- [Discord.js Guide](https://discordjs.guide/)
- [Discord.js Documentation](https://discord.js.org/)
- [Discord API Documentation](https://discord.com/developers/docs)
- [Sequelize Documentation](https://sequelize.org/)

---

## Author

**GamesTwoLife**
- GitHub: [@GamesTwoLife](https://github.com/GamesTwoLife)
- Discord: [GamesTwoLife](https://discord.gg/users/713064369705189446)

---

## 🤝 Contributing

We welcome contributions from the community! Here's how you can help:

### Ways to Contribute
- 🐛 Report bugs and issues
- 💡 Suggest new features
- 📝 Improve documentation
- 🔧 Submit pull requests
- ⭐ Star the repository

### Contribution Process

1. **Fork the Repository**
   ```bash
   git clone https://github.com/YourUsername/DiscordBot-Template.git
   ```

2. **Create a Feature Branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```

3. **Commit Your Changes**
   ```bash
   git commit -m "Add: Amazing new feature"
   ```

4. **Push to Your Fork**
   ```bash
   git push origin feature/amazing-feature
   ```

5. **Open a Pull Request**
   - Describe your changes clearly
   - Reference any related issues
   - Make sure `npm run lint` passes

### Code Style Guidelines
- Follow existing code formatting
- Add JSDoc comments to functions
- Write clear commit messages
- Test your changes thoroughly

---

### Contributors

A huge thank you to everyone who has contributed to this project!

<!-- Contributors will be automatically added here -->
<a href="https://github.com/GamesTwoLife/DiscordBot-Template/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=GamesTwoLife/DiscordBot-Template" />
</a>


---

## ⭐ Show Your Support

If this project helped you, please consider:

- ⭐ **Starring** the repository
- 🐛 **Reporting** bugs and issues
- 💡 **Suggesting** new features
- 🔀 **Contributing** code improvements
- 📢 **Sharing** with other developers

Your support motivates continued development and maintenance!

---

## License

Copyright © 2025 [GamesTwoLife](https://github.com/GamesTwoLife)

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

**TL;DR:** You can use, modify, and distribute this template freely, even for commercial projects. Just include the original license and copyright notice.
