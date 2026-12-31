import { posix } from "node:path";
import type { ArticleIndex } from "./article-index";
import type { ArticleRecord, LinkReference, Resolution } from "./types";
import { isNotePath } from "./vault.js";

function decode(value: string) {
	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
}

function relativeTo(source: ArticleRecord, path: string) {
	const vaultPath = posix.join("posts", posix.dirname(source.path), path);
	return vaultPath.startsWith("posts/") ? vaultPath.slice(6) : "";
}

function withHeading(result: Resolution, anchor?: string): Resolution {
	if (!anchor || result.status !== "resolved") return result;
	const text = decode(anchor).trim().normalize("NFC");
	const headings = result.article.headings;
	const named = headings.filter((h) => h.text.normalize("NFC") === text);
	if (named.length > 1) return { status: "ambiguous-heading" };
	const match = named[0] ?? headings.find((h) => h.slug === text);
	if (!match) return { status: "missing-heading" };
	return { ...result, anchor: match.slug };
}

export class LinkResolver {
	private readonly origin: string;
	private readonly index: ArticleIndex;

	constructor(index: ArticleIndex, site: string) {
		this.index = index;
		this.origin = new URL(site).origin;
	}

	resolve(source: ArticleRecord, link: LinkReference): Resolution {
		if (link.type === "markdown") return this.markdown(source, link.target);
		const path = decode(link.target).replaceAll("\\", "/").replace(/\/+$/, "");
		const match = this.wiki(source, path);
		return withHeading(match, link.anchor);
	}

	private wiki(source: ArticleRecord, path: string): Resolution {
		const relative = relativeTo(source, path);
		const stem = path.replace(/\.mdx?$/i, "");
		const root = path.replace(/^\/+/, "").replace(/^posts\//, "");
		if (/^\.\.?\//.test(path)) {
			return this.index.match([
				["path", relative],
				["path", `${relative}/index`],
			]);
		}
		if (path.startsWith("/") || path.startsWith("posts/")) {
			return this.index.match([
				["path", root],
				["path", `${root}/index`],
				["route", path],
			]);
		}
		if (path.includes("/")) {
			return this.index.match([
				["path", root],
				["path", relative],
				["path", `${root}/index`],
				["path", `${relative}/index`],
				["suffix", root],
				["title", path],
				["alias", path],
				["slug", stem],
				["route", `/${root}`],
			]);
		}
		return this.index.match([
			["path", relative],
			["file", path],
			["file", stem],
			["folder", path],
			["title", path],
			["alias", path],
			["slug", stem],
		]);
	}

	// Only source-file links opt into rewriting. Existing website URLs are
	// looked up for the graph, and never sent to the HTML renderer.
	private markdown(source: ArticleRecord, target: string): Resolution {
		const missing: Resolution = { status: "missing" };
		if (!target || /^[#?]/.test(target)) return missing;
		let url: URL;
		try {
			url = new URL(target, new URL(source.url, this.origin));
		} catch {
			return missing;
		}
		if (url.origin !== this.origin) return missing;
		const raw = target.split(/[?#]/, 1)[0];
		const path = decode(url.pathname).replace(/\/+$/, "");
		if (isNotePath(target)) {
			const file = decode(raw).replaceAll("\\", "/");
			const root = file.replace(/^\/?posts\//, "").replace(/^\//, "");
			const match = this.index.match(
				file.startsWith("/")
					? [["path", root]]
					: [
							["path", relativeTo(source, file)],
							["path", root],
						],
			);
			const result = withHeading(match, url.hash.slice(1));
			return result.status === "resolved" && url.search
				? { ...result, search: url.search }
				: result;
		}
		const article = this.index.match([["route", path]]);
		if (article.status !== "resolved") return article;
		return { ...article, anchor: decode(url.hash.slice(1)) || undefined };
	}
}
