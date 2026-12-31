import assert from "node:assert/strict";
import test from "node:test";
import {
	ArticleIndex,
	isPublicArticle,
} from "../src/utils/article-relations/article-index.ts";
import { LinkResolver } from "../src/utils/article-relations/link-resolver.ts";
import { RelationIndex } from "../src/utils/article-relations/relation-index.ts";
import { postId } from "../src/utils/article-relations/vault.js";

const article = (id, path, title, extra = {}) => ({
	id,
	path,
	title,
	aliases: [],
	url: `/astro-blog/posts/${id}/`,
	routes: [],
	headings: [],
	...extra,
});
const source = article("source", "算法/来源.md", "来源");
const dp = article("dp", "算法/线性 DP.md", "动态规划/基础", {
	url: "/astro-blog/custom/",
	routes: ["/astro-blog/posts/dp/"],
	aliases: ["线性动态规划"],
	slugs: ["custom"],
	headings: [
		{ text: "53. 最大子数组和", slug: "53-最大子数组和" },
		{ text: "题解", slug: "题解" },
		{ text: "题解", slug: "题解-1" },
	],
});
const records = [
	source,
	dp,
	article("other", "其它/线性 DP.md", "不同"),
	article("vision", "图像分割/index.md", "视觉"),
	article("tree", "树/index.md", "树形问题"),
];
const resolver = new LinkResolver(
	new ArticleIndex(records),
	"https://example.org",
);
const wiki = (target, anchor, from = source) =>
	resolver.resolve(from, { type: "wikilink", target, anchor });
const markdown = (target) =>
	resolver.resolve(source, { type: "markdown", target });

test("path, sibling, directory index, title with slash, aliases and slug", () => {
	for (const name of [
		"线性 DP",
		"./线性 DP.md",
		"算法/线性 DP",
		"动态规划/基础",
		"线性动态规划",
		"dp",
		"custom",
	]) {
		assert.equal(wiki(name).article?.id, dp.id, name);
	}
	assert.equal(wiki("../其它/线性 DP").article.id, "other");
	assert.equal(wiki("图像分割").article.id, "vision");
	assert.equal(wiki("图像分割/index").article.id, "vision");
	assert.equal(wiki("./不存在/线性 DP").status, "missing");
	assert.equal(wiki("index").status, "ambiguous");
	assert.equal(wiki("线性 DP", undefined, records[3]).status, "ambiguous");
});

test("real headings, explicit suffix, missing and ambiguous fragments", () => {
	assert.equal(wiki("dp", "53. 最大子数组和").anchor, "53-最大子数组和");
	assert.equal(wiki("dp", "题解").status, "ambiguous-heading");
	assert.equal(wiki("dp", "题解-1").anchor, "题解-1");
	assert.equal(wiki("dp", "其它").status, "missing-heading");
});

test("vault roots, shortest folder suffixes and URL-encoded source links", () => {
	for (const name of [
		"posts/算法/线性 DP",
		"/posts/算法/线性 DP.md",
		"../../posts/算法/线性 DP",
	]) {
		assert.equal(wiki(name).article?.id, "dp", name);
	}
	const target = markdown("../算法/线性%20DP.md?q=2#53.%20最大子数组和");
	assert.equal(target.anchor, "53-最大子数组和");
	assert.equal(target.search, "?q=2");
	assert.equal(markdown("posts/算法/线性%20DP.md").article?.id, "dp");
	const short = new LinkResolver(
		new ArticleIndex([
			article("foo", "课程/专题/单调栈.md", "栈"),
			article("bar", "章节/栈/单调栈.md", "另一篇"),
		]),
		"https://example.org",
	);
	assert.equal(
		short.resolve(source, { type: "wikilink", target: "专题/单调栈" }).article
			?.id,
		"foo",
	);
});

test("pinned IDs survive renames and conflicting public URLs fail early", () => {
	const slug = postId("结构/线性 DP/index.md");
	assert.equal(slug, "结构/线性-dp");
	assert.equal(postId("专题/移动.mdx", { slug }), slug);
	assert.throws(
		() => postId("文件.md", { slug: "../outside" }),
		/Invalid article ID/,
	);
	assert.throws(
		() => new ArticleIndex([source, { ...dp, url: source.url }]),
		/Duplicate article URL/,
	);
});

test("standard Markdown resolves encoded relative files, base, legacy URL and same origin only", () => {
	for (const target of [
		"线性%20DP.md",
		"/astro-blog/custom/",
		"/astro-blog/posts/dp/#题解",
		"https://example.org/astro-blog/custom/?from=x",
	]) {
		assert.equal(markdown(target).article?.id, dp.id, target);
	}
	for (const target of [
		"#目录",
		"https://outside.net/astro-blog/custom/",
		"/custom/",
		"mailto:a@b.org",
	]) {
		assert.equal(markdown(target).status, "missing");
	}
});

test("private articles cannot be retrieved, linked, or disclosed in diagnostics", () => {
	for (const flag of [
		"draft",
		"encrypted",
		"private",
		"hideHomeContent",
		"password",
	]) {
		assert.equal(
			isPublicArticle({ [flag]: flag === "password" ? "secret" : true }),
			false,
		);
	}
	assert.equal(isPublicArticle({ password: "", draft: false }), true);
	const idx = new ArticleIndex([source], [dp]);
	assert.equal(idx.get(dp.id), undefined);
	assert.deepEqual(
		new LinkResolver(idx, "https://example.org").resolve(source, {
			type: "wikilink",
			target: "dp",
		}),
		{ status: "hidden" },
	);
});

test("cycles, repeated edges and different anchors are order-independent", () => {
	const a = { sourceId: "source", targetId: "dp", type: "wikilink" };
	const b = { sourceId: "dp", targetId: "source", type: "markdown" };
	const edges = [a, b, a, { ...a, anchor: "章节" }];
	const graph = new RelationIndex(edges);
	assert.equal(graph.getOutgoing("source").length, 2);
	assert.deepEqual(graph.getBacklinks("source"), [b]);
	assert.deepEqual(graph.getNeighbors("source"), ["dp"]);
	assert.deepEqual(
		graph.getAllRelations(),
		new RelationIndex(edges.reverse()).getAllRelations(),
	);
});
