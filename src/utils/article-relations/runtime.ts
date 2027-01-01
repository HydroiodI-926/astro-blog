import { type CollectionEntry, getCollection, render } from "astro:content";
import { siteConfig } from "@/config";
import { buildGraph, type Graph } from "../knowledge-graph/graph";
import { getPostUrl, getPostUrlBySlug } from "../url-utils";
import { ArticleIndex, isPublicArticle } from "./article-index";
import { LinkResolver } from "./link-resolver";
import { RelationIndex } from "./relation-index";
import type {
	ArticleRecord,
	ArticleRelation,
	ArticleSummary,
	LinkReference,
	WikiRender,
} from "./types";

type Post = CollectionEntry<"posts">;

function record(post: Post, visible: boolean): ArticleRecord {
	const { id, data } = post;
	const path = post.filePath
		?.replaceAll("\\", "/")
		.replace(/^.*?src\/content\/posts\//, "");
	if (!path)
		throw new Error("The posts collection requires file-backed entries.");
	const slugs = [
		data.alias?.replace(/^\/+|\/+$/g, "").replace(/^posts\//, ""),
		data.permalink?.replace(/^\/+|\/+$/g, ""),
	].filter((slug): slug is string => !!slug);
	return {
		id,
		path,
		title: data.title,
		aliases: data.aliases ?? [],
		slugs,
		url: visible ? getPostUrl(post) : "",
		routes: [getPostUrlBySlug(id)],
		headings: [],
	};
}

async function buildRelations() {
	const posts = await getCollection("posts");
	const hidden: ArticleRecord[] = [];
	const documents = await Promise.all(
		posts
			.filter((post) => {
				if (isPublicArticle(post.data)) return true;
				hidden.push(record(post, false));
				return false;
			})
			.map(async (post) => {
				const article = record(post, true);
				const { headings, remarkPluginFrontmatter: meta } = await render(post);
				article.headings = meta.articleHeadings ?? headings;
				const refs: LinkReference[] = meta.articleLinks ?? [];
				return { article, refs, warnings: meta.imageWarnings ?? [] };
			}),
	);
	documents.sort((a, b) =>
		a.article.id < b.article.id ? -1 : a.article.id > b.article.id ? 1 : 0,
	);
	const articles = new ArticleIndex(
		documents.map((d) => d.article),
		hidden,
	);
	const resolver = new LinkResolver(articles, siteConfig.siteURL);
	// A heading may itself contain a bare private reference. Exclude its
	// generated slug before any other page can resolve a fragment to it.
	for (const { article, refs, warnings } of documents) {
		for (const { line, column, status } of warnings) {
			process.stderr.write(
				`[WikiLinks] ${article.path}:${line}:${column} ${status}-image\n`,
			);
		}
		const suppressed = new Set(
			refs
				.filter(
					(ref) =>
						ref.heading &&
						!ref.alias &&
						resolver.resolve(article, ref).status === "hidden",
				)
				.map((ref) => ref.heading),
		);
		if (suppressed.size)
			article.headings = article.headings.filter(
				(h) => !suppressed.has(h.slug),
			);
	}
	const links: ArticleRelation[] = [];
	const markers = new Map<string, Map<number, WikiRender>>();
	for (const { article, refs } of documents) {
		const targets = new Map<number, WikiRender>();
		refs.forEach((ref, ordinal) => {
			const result = resolver.resolve(article, ref);
			if (result.status !== "resolved") {
				if (ref.type === "markdown" && !ref.rewrite) return;
				const hidden = result.status === "hidden";
				targets.set(ordinal, {
					redact: hidden && !ref.alias,
					unresolved: result.status.endsWith("-heading"),
				});
				const reason = hidden ? "missing" : result.status;
				const candidates =
					result.status === "ambiguous"
						? ` [${result.candidates.join(", ")}]`
						: "";
				// Do not echo raw lookup keys or excluded article metadata into CI logs.
				process.stderr.write(
					"[WikiLinks] " +
						article.path +
						":" +
						ref.line +
						":" +
						ref.column +
						" " +
						reason +
						candidates +
						"\n",
				);
				return;
			}
			const { article: target, anchor } = result;
			if (ref.type === "wikilink" || ref.rewrite) {
				const hash = anchor ? `#${encodeURIComponent(anchor)}` : "";
				targets.set(ordinal, {
					href: target.url + (result.search ?? "") + hash,
				});
			}
			if (article.id !== target.id) {
				links.push({
					sourceId: article.id,
					targetId: target.id,
					type: ref.type,
					...(anchor && { anchor }),
					...(ref.alias && { alias: ref.alias }),
				});
			}
		});
		markers.set(article.id, targets);
	}
	const relations = new RelationIndex(links);
	const summaries = new Map<string, ArticleSummary>();
	for (const {
		article: { id, title, url },
	} of documents)
		summaries.set(id, { id, title, url });
	const list = (ids: string[]) =>
		[...new Set(ids)].flatMap((id) => summaries.get(id) ?? []);
	let graph: Graph | undefined;
	return {
		relations,
		getArticles: () => [...summaries.values()],
		getGraph() {
			graph ??= buildGraph(
				[...summaries.values()],
				relations.getAllRelations(),
				new Map(
					posts
						.filter((post) => summaries.has(post.id))
						.map((post) => [post.id, post.data]),
				),
			);
			return graph;
		},
		forPage(id: string) {
			return {
				markers: markers.get(id),
				outgoing: list(relations.getOutgoing(id).map((r) => r.targetId)),
				backlinks: list(relations.getBacklinks(id).map((r) => r.sourceId)),
			};
		},
	};
}

// Never accumulate edges in Remark callbacks. The collection may reuse cached
// documents or compile MDX later. Share a dev snapshot only within one request.
let production: ReturnType<typeof buildRelations> | undefined;
const requests = new WeakMap<object, ReturnType<typeof buildRelations>>();
export function getArticleRelations(scope?: object) {
	if (import.meta.env.DEV) {
		if (!scope) return buildRelations();
		const snapshot = requests.get(scope) ?? buildRelations();
		requests.set(scope, snapshot);
		return snapshot;
	}
	production ??= buildRelations();
	return production;
}
