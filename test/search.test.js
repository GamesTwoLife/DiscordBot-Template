import { createInteraction } from "./helpers.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { ApplicationFlags, ApplicationFlagsBitField, ChannelType, Collection, ComponentType, ContainerBuilder, DiscordjsErrorCodes, MessageFlags, PermissionFlagsBits, PermissionsBitField } from "discord.js";
import { initI18n } from "../src/utils/i18n.js";
import { formatResults } from "../src/utils/messageSearch.js";

const { ViewChannel, ReadMessageHistory, Connect, ManageThreads } = PermissionFlagsBits;
const READ = [ViewChannel, ReadMessageHistory];

let search;

before(async () => {
	await initI18n();
	({ default: search } = await import("../src/commands/info/search.js"));
});

const user = { id: "100" };
const bot = { id: "bot" };

const createChannel = (id, { member = READ, me = READ, type = ChannelType.GuildText, threadMembers = [] } = {}) => ({
	id,
	type,
	isThread: () => type === ChannelType.PrivateThread,
	isVoiceBased: () => type === ChannelType.GuildVoice,
	members: { cache: new Map(threadMembers.map(memberId => [memberId, {}])) },
	permissionsFor: target => new PermissionsBitField(target === bot ? me : member),
});

const createMessage = (id, channel, content = `text ${id}`) => ({ id, channel, channelId: channel.id, cleanContent: content, url: `https://discord.com/${id}`, createdAt: new Date(0), author: { displayName: "Bob" }, attachments: new Collection(), embeds: [], stickers: new Collection(), messageSnapshots: new Collection(), poll: null });

const run = async ({ options = { query: "hi" }, channels = [createChannel("open")], messages = [], flags = ApplicationFlags.GatewayMessageContentLimited, error } = {}) => {
	const requests = [];
	const edits = [];
	const interaction = createInteraction({
		member: user,
		client: { application: { flags: new ApplicationFlagsBitField(flags) } },
		guild: {
			members: { me: bot },
			channels: { cache: new Map(channels.map(channel => [channel.id, channel])) },
			searchMessages: async (request) => {
				requests.push(request);
				if (error) throw error;

				return { messages: new Collection(messages.map(message => [message.id, message])), threads: new Collection() };
			},
		},
		options: { getString: name => options[name] ?? null, getUser: () => options.author ?? null, getChannel: () => options.channel ?? null },
		deferReply: async (payload) => {
			assert.equal(payload.flags, MessageFlags.Ephemeral);
			Object.assign(interaction, { deferred: true, ephemeral: true });
		},
		editReply: async (payload) => {
			edits.push(payload);

			return { createMessageComponentCollector: () => ({ on: () => null }) };
		},
	});

	await search.execute(interaction);

	return { requests, edits, sent: interaction.sent, output: JSON.stringify(edits.map(edit => edit.components?.map(component => component.toJSON()) ?? edit.content)) };
};

test("only channels readable by both the member and the bot are searched", async () => {
	const { requests } = await run({
		channels: [
			createChannel("open"),
			createChannel("secret", { member: [ViewChannel] }),
			createChannel("bot-blind", { me: [] }),
			createChannel("voice-closed", { type: ChannelType.GuildVoice }),
			createChannel("voice-open", { type: ChannelType.GuildVoice, member: [...READ, Connect], me: [...READ, Connect] }),
			createChannel("category", { type: ChannelType.GuildCategory }),
		],
	});

	assert.deepEqual(requests[0].channelIds, ["open", "voice-open"]);
	assert.equal(requests[0].sortOrder, "desc");
});

test("a channel the member cannot read is never searched", async () => {
	const secret = createChannel("secret", { member: [] });
	const { requests, sent } = await run({ options: { query: "hi", channel: secret }, channels: [createChannel("open"), secret] });

	assert.equal(requests.length, 0);
	assert.match(sent[0].content, /no channels to search/);
});

test("private threads are shown only to their members and moderators", async () => {
	const type = ChannelType.PrivateThread;
	const { output } = await run({
		messages: [
			createMessage("foreign", createChannel("t1", { type })),
			createMessage("joined", createChannel("t2", { type, threadMembers: ["100"] })),
			createMessage("moderated", createChannel("t3", { type, member: [...READ, ManageThreads] })),
		],
	});

	assert.doesNotMatch(output, /foreign/);
	assert.match(output, /joined/);
	assert.match(output, /moderated/);
});

test("missing filters, a missing intent and an unfinished index are explained", async () => {
	assert.match((await run({ options: {} })).sent[0].content, /enter a text/);
	assert.match((await run({ flags: 0 })).sent[0].content, /Message Content intent/);
	assert.match((await run({ error: Object.assign(new Error("index"), { code: DiscordjsErrorCodes.SearchIndexNotYetAvailable }) })).output, /still preparing/);
	assert.match((await run()).output, /nothing was found/);
	await assert.rejects(run({ error: new Error("other") }), /other/);
});

const render = (messages) => formatResults(messages, "empty").map((page) => {
	const container = new ContainerBuilder();

	page(container);

	return container.toJSON().components;
});
const textOf = components => components.filter(({ type }) => type === ComponentType.TextDisplay).map(({ content }) => content).join("");
const attachment = (name, contentType, extra = {}) => ({ name, contentType, url: `https://cdn.discordapp.com/${name}`, size: 2048, height: null, spoiler: false, ...extra });
const collect = (...items) => new Collection(items.map((item, index) => [String(index), item]));

test("results are split into pages, shortened and escaped", () => {
	const channel = createChannel("open");
	const many = (count, content, extra) => [...Array(count).keys()].map(index => ({ ...createMessage(String(index), channel, content), ...extra }));

	assert.equal(render(many(6)).length, 2);
	assert.match(textOf(render(many(1, "**bold**\nnext"))[0]), /\\\*\\\*bold\\\*\\\* next/);
	assert.match(textOf(render(many(1, ""))[0]), /\*empty\*/);

	const [longest] = render(many(5, "*".repeat(4000), {
		url: "x".repeat(90),
		author: { displayName: "_".repeat(32) },
		attachments: collect(...[...Array(10).keys()].map(() => attachment("_".repeat(200), "text/plain", { size: 20 * 1024 * 1024 }))),
	}));

	assert.ok(textOf(longest).length <= 3900, "a page with the footer fits into the text limit");
});

test("pictures and videos are shown in a gallery, other files by name", () => {
	const message = createMessage("1", createChannel("open"), "");

	message.attachments = collect(
		attachment("cat.png", "image/png", { height: 10 }),
		attachment("clip.mp4", "video/mp4", { height: 10, spoiler: true }),
		attachment("icon.svg", "image/svg+xml"),
		attachment("report.pdf", "application/pdf"),
	);
	message.stickers = collect({ name: "Wave" });

	const [components] = render([message]);
	const gallery = components.find(({ type }) => type === ComponentType.MediaGallery);

	assert.deepEqual(gallery.items.map(item => [item.media.url, item.spoiler]), [["https://cdn.discordapp.com/cat.png", false], ["https://cdn.discordapp.com/clip.mp4", true]]);
	assert.match(textOf(components), /icon\.svg \(2 KB\)[^]*report\.pdf \(2 KB\)[^]*Wave/);
	assert.doesNotMatch(textOf(components), /empty/);
});

test("polls, embeds and forwarded messages are described", () => {
	const channel = createChannel("open");
	const poll = { ...createMessage("1", channel, ""), poll: { question: { text: "Tea or coffee?" } } };
	const embed = { ...createMessage("2", channel, ""), embeds: [{ title: "News", image: { url: "https://example.com/a.png" } }] };
	const forwarded = { ...createMessage("3", channel, ""), messageSnapshots: collect({ content: "Original", attachments: collect(attachment("dog.png", "image/png", { height: 5 })), embeds: [], stickers: new Collection() }) };
	const [components] = render([poll, embed, forwarded]);

	assert.match(textOf(components), /📊 Tea or coffee\?[^]*News[^]*Original/);
	assert.deepEqual(components.filter(({ type }) => type === ComponentType.MediaGallery).map(({ items }) => items[0].media.url), ["https://example.com/a.png", "https://cdn.discordapp.com/dog.png"]);
});
