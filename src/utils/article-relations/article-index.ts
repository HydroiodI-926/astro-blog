import type { ArticleRecord, Resolution } from "./types";

export { isPublicArticle } from "./vault.js";

type Field =
	| "path"
	| "suffix"
	| "file"
	| "folder"
	| "title"
	| "alias"
	| "slug"
	| "route";
const blocked = Symbol("excluded");
type Candidate = ArticleRecord | typeof blocked;
const clean = (value: string) => value.trim().normalize("NFC");

export class ArticleIndex {
	private readonly exact = new Map<string, Set<Candidate>>();
	private readonly folded = new Map<string, Set<Candidate>>();
	private readonly articles = new Map<string, ArticleRecord>();

	constructor(records: ArticleRecord[], hidden: ArticleRecord[] = []) {
		for (const article of records) {
			if (this.articles.has(article.id))
				throw new Error(`Duplicate article ID: ${article.id}`);
			this.articles.set(article.id, article);
			this.add(article, article);
		}
		// Suppress private targets even when a public title matches at lower priority.
		// No excluded article object, ID or path is returned to consumers.
		for (const article of hidden) this.add(article, blocked);
	}

	get(id: string) {
		return this.articles.get(id);
	}

	private add(article: ArticleRecord, candidate: Candidate) {
		const put = (field: Field, value: string) => {
			if (!clean(value)) return;
			const key = `${field}:${clean(value)}`;
			for (const map of [this.exact, this.folded]) {
				const k = map === this.exact ? key : key.toLowerCase();
				if (!map.has(k)) map.set(k, new Set());
				const bucket = map.get(k);
				if (
					field === "route" &&
					candidate !== blocked &&
					bucket?.size &&
					!bucket.has(candidate)
				) {
					throw new Error(`Duplicate article URL: ${value}`);
				}
				bucket?.add(candidate);
			}
		};
		const stem = article.path.replace(/\.mdx?$/i, "");
		put("path", article.path);
		put("path", stem);
		put("file", article.path.split("/").at(-1) ?? "");
		for (const path of [article.path, stem]) {
			const parts = path.split("/");
			while (parts.length > 2) {
				parts.shift();
				put("suffix", parts.join("/"));
			}
		}
		put("file", stem.split("/").at(-1) ?? "");
		if (/\/index$/i.test(stem)) {
			const folder = stem.slice(0, -6);
			put("folder", folder);
			put("folder", folder.split("/").at(-1) ?? "");
		}
		put("title", article.title);
		for (const alias of article.aliases) put("alias", alias);
		put("slug", article.id);
		for (const slug of article.slugs ?? []) put("slug", slug);
		for (const url of [article.url, ...article.routes]) {
			if (!url) continue;
			put("route", url.replace(/\/+$/, ""));
		}
	}

	match(keys: [Field, string][]): Resolution {
		for (const map of [this.exact, this.folded]) {
			for (const [field, value] of keys) {
				const key = `${field}:${clean(value)}`;
				const candidates = map.get(
					map === this.exact ? key : key.toLowerCase(),
				);
				if (!candidates) continue;
				if (candidates.has(blocked)) return { status: "hidden" };
				const found = [...candidates].filter((entry) => entry !== blocked);
				if (found.length > 1) {
					return {
						status: "ambiguous",
						candidates: found.map((a) => a.path).sort(),
					};
				}
				return { status: "resolved", article: found[0] };
			}
		}
		return { status: "missing" };
	}
}
