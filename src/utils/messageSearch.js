import { ChannelType, escapeMarkdown, MediaGalleryItemBuilder, PermissionFlagsBits, time, TimestampStyles } from "discord.js";

const RESULTS_PER_PAGE = 5;
const PREVIEW_LENGTH = 150;
const FILE_NAME_LENGTH = 30;
const MAX_FILES = 3;
const MAX_MEDIA = 10;

/**
 * The bot usually sees more than the member, so without this check the search would leak private channels.
 * @param {import("discord.js").GuildBasedChannel | null | undefined} channel
 * @param {import("discord.js").GuildMember} member
 */
export const canRead = (channel, member) => {
	const permissions = channel?.permissionsFor(member);

	if (!permissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory])) return false;
	// Without Connect the chat of a voice channel is hidden too.
	if (channel.isVoiceBased() && !permissions.has(PermissionFlagsBits.Connect)) return false;
	// Private threads inherit the permissions of the parent, but are visible only to their members and moderators.
	if (channel.type === ChannelType.PrivateThread && !permissions.has(PermissionFlagsBits.ManageThreads)) return channel.members.cache.has(member.id);

	return true;
};

/**
 * @param {import("discord.js").Guild} guild
 * @param {import("discord.js").GuildMember} member
 * @returns {string[]}
 */
export const readableChannelIds = (guild, member) => [...guild.channels.cache.values()]
	.filter(channel => channel.type !== ChannelType.GuildCategory && !channel.isThread())
	.filter(channel => canRead(channel, member) && canRead(channel, guild.members.me))
	.map(channel => channel.id);

/** @param {import("discord.js").Message} message */
const collectContent = (message) => {
	const sources = [message, ...message.messageSnapshots.values()];
	const attachments = sources.flatMap(source => [...source.attachments.values()]);
	const embeds = sources.flatMap(source => source.embeds);
	// Only files with known dimensions can be previewed (an SVG, for example, cannot).
	const isMedia = attachment => /^(?:image|video)\//.test(attachment.contentType ?? "") && Boolean(attachment.height);

	const text = [
		message.cleanContent,
		...[...message.messageSnapshots.values()].map(snapshot => snapshot.content),
		message.poll?.question.text,
		...embeds.map(embed => embed.title ?? embed.description),
	].find(value => value?.trim()) ?? "";

	const media = [
		...attachments.filter(isMedia).map(({ url, spoiler }) => ({ url, spoiler })),
		...embeds.map(embed => embed.image ?? embed.thumbnail).filter(Boolean).map(image => ({ url: image.proxyURL ?? image.url, spoiler: false })),
	].slice(0, MAX_MEDIA);

	const files = [
		...attachments.filter(attachment => !isMedia(attachment)).map(({ name, size }) => ({ icon: "📎", name, size })),
		...sources.flatMap(source => [...source.stickers.values()]).map(({ name }) => ({ icon: "🏷️", name, size: undefined })),
	];

	return { text, media, files, isPoll: Boolean(message.poll) };
};

const formatSize = bytes => (bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

const shorten = (value, length) => (value.length > length ? `${value.slice(0, length)}…` : value);

/**
 * All limits here keep a page under 4000 characters of text and 40 components.
 * @param {import("discord.js").Message[]} messages
 * @param {string} emptyText Shown for messages without any content that can be displayed
 * @returns {((container: import("discord.js").ContainerBuilder) => void)[]}
 */
export const formatResults = (messages, emptyText) => {
	const results = messages.map((message) => {
		const { text, media, files, isPoll } = collectContent(message);
		const preview = escapeMarkdown(shorten(text.replace(/\s+/g, " ").trim(), PREVIEW_LENGTH));
		const lines = [`**${escapeMarkdown(message.author.displayName)}** · ${message.url} · ${time(message.createdAt, TimestampStyles.RelativeTime)}`];

		if (preview) lines.push(`> ${isPoll ? "📊 " : ""}${preview}`);

		for (const { icon, name, size } of files.slice(0, MAX_FILES)) {
			lines.push(`${icon} ${escapeMarkdown(shorten(name, FILE_NAME_LENGTH))}${size === undefined ? "" : ` (${formatSize(size)})`}`);
		}

		if (files.length > MAX_FILES) lines.push(`+${files.length - MAX_FILES}`);
		if (!preview && !files.length && !media.length) lines.push(`> *${emptyText}*`);

		return { content: lines.join("\n"), media };
	});
	const pages = [];

	for (let i = 0; i < results.length; i += RESULTS_PER_PAGE) {
		const page = results.slice(i, i + RESULTS_PER_PAGE);

		pages.push((container) => {
			page.forEach(({ content, media }, index) => {
				if (index > 0) container.addSeparatorComponents(separator => separator);

				container.addTextDisplayComponents(display => display.setContent(content));

				if (media.length) {
					container.addMediaGalleryComponents(gallery => gallery.addItems(media.map(({ url, spoiler }) => new MediaGalleryItemBuilder().setURL(url).setSpoiler(spoiler))));
				}
			});
		});
	}

	return pages;
};
