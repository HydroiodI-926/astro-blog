import { parse } from "node-html-parser";
import type { WikiRender } from "./types";

function escapeAttribute(value: string) {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

// Only fill the server-rendered slots emitted by remarkWikiLinks. Copy all
// surrounding HTML byte-for-byte (including MDX, KaTeX, code and HTML comments).
export function renderWikiLinks(
	html: string,
	targets: ReadonlyMap<number, WikiRender>,
) {
	const slots = parse(html, { comment: true }).querySelectorAll(
		"span[data-wiki-ref],a[data-post-ref]",
	);
	const suppressed = new Set<string>();
	const chunks: string[] = [];
	let offset = 0;
	for (const slot of slots) {
		const post = slot.getAttribute("data-post-ref");
		const ordinal = Number(post ?? slot.getAttribute("data-wiki-ref"));
		const target = targets.get(ordinal);
		if (!target) continue;
		if (target.redact) {
			const heading = slot.closest("h1,h2,h3,h4,h5,h6");
			if (heading?.id) suppressed.add(heading.id);
		}
		const [start, end] = slot.range;
		chunks.push(html.slice(offset, start));
		if (post !== undefined && !target.redact && !target.unresolved) {
			slot.removeAttribute("data-post-ref");
			if (target.href) slot.setAttribute("href", escapeAttribute(target.href));
			chunks.push(slot.outerHTML);
			offset = end;
			continue;
		}
		const label = target.redact ? "未解析的笔记" : slot.innerHTML;
		chunks.push(
			target.href
				? '<a class="wikilink" href="' +
						escapeAttribute(target.href) +
						'">' +
						label +
						"</a>"
				: `<span class="unresolved-link">${label}</span>`,
		);
		offset = end;
	}
	const output = chunks.join("") + html.slice(offset);
	if (!suppressed.size) return output;
	// The decorative self-link and id can contain the same excluded name.
	const headings = parse(output, { comment: true }).querySelectorAll(
		"h1,h2,h3,h4,h5,h6",
	);
	let redacted = output;
	for (const heading of headings.reverse()) {
		if (!suppressed.has(heading.id)) continue;
		const [start, end] = heading.range;
		heading.removeAttribute("id");
		heading.querySelector("a.anchor")?.remove();
		redacted =
			redacted.slice(0, start) + heading.outerHTML + redacted.slice(end);
	}
	return redacted;
}
