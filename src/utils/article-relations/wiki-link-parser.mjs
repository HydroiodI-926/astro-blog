import { imageExtension } from "./vault.js";

// Parse one eligible mdast text node, never the whole Markdown document.
// Use the source slice only for offsets/escapes that CommonMark has removed.
export function parseWikiLinks(value, source = value) {
	const results = [];
	const raw = [...source.matchAll(/\[\[([^[\]\r\n]+)\]\]/g)];
	let at = 0;
	for (const match of value.matchAll(/\[\[([^[\]\r\n]+)\]\]/g)) {
		const original = raw[at++];
		if (!original) continue;
		const image = value[match.index - 1] === "!";
		if (image && source[original.index - 1] !== "!") continue;
		const prefix = source.slice(0, original.index - (image ? 1 : 0));
		if ((prefix.match(/\\+$/)?.[0].length ?? 0) % 2) continue;
		const [destination, ...display] = match[1].split("|");
		const hash = destination.indexOf("#");
		const target = (hash < 0 ? destination : destination.slice(0, hash)).trim();
		const anchor = hash < 0 ? undefined : destination.slice(hash + 1).trim();
		const alias = display.join("|").trim() || undefined;
		if (!target || (hash >= 0 && !anchor)) continue;
		if (image && (!imageExtension.test(target) || anchor)) continue;
		results.push({
			image,
			start: match.index - (image ? 1 : 0),
			end: match.index + match[0].length,
			sourceOffset: original.index,
			target,
			anchor,
			alias,
			label: alias || destination.trim(),
		});
	}
	return results;
}
