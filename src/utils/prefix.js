/**
 * @param {string} content
 * @param {string} prefix
 * @returns {{ name: string, args: string[] } | null} `null` if the message is not a command
 */
export const parsePrefixCommand = (content, prefix) => {
	if (!content.startsWith(prefix)) return null;

	const rest = content.slice(prefix.length);

	// "! ping" (a space right after the prefix) is an ordinary message.
	if (/^\s/.test(rest)) return null;

	const [name, ...args] = rest.trim().split(/\s+/);

	return name ? { name: name.toLowerCase(), args } : null;
};
