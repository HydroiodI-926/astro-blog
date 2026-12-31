import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import rehypeSlug from "rehype-slug";
import remarkMath from "remark-math";
import { remarkContent } from "../src/plugins/remark-content.mjs";
import { remarkEscapeNumericColons } from "../src/plugins/remark-escape-numeric-colons.mjs";
import {
	rehypeArticleHeadings,
	remarkWikiLinks,
} from "../src/plugins/remark-wikilinks.mjs";
import {
	ImageResolver,
	imageNode,
} from "../src/utils/article-relations/image-resolver.mjs";
import { renderWikiLinks } from "../src/utils/article-relations/render-links.ts";
import { scanVault } from "../src/utils/article-relations/vault.js";

async function compile(t, body, collection = "posts") {
	const dir = mkdtempSync(join(tmpdir(), "mizuki-wiki-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const folder = join(dir, "src/content", collection);
	mkdirSync(folder, { recursive: true });
	const file = join(folder, "测试.md");
	writeFileSync(file, `---\ntitle: 测试\n---\n\n${body}\n`);
	const processor = await createMarkdownProcessor({
		syntaxHighlight: false,
		remarkPlugins: [
			remarkMath,
			remarkWikiLinks,
			remarkContent,
			remarkEscapeNumericColons,
		],
		rehypePlugins: [rehypeSlug, rehypeArticleHeadings],
	});
	const { code, metadata } = await processor.render(body, {
		fileURL: pathToFileURL(file),
	});
	return { html: code, ...metadata.frontmatter };
}

test("five forms, custom labels, source coordinates and heading IDs", async (t) => {
	const result = await compile(
		t,
		"3:4 [[线性 DP]] [[目标|别名]]\n\n[[目标#章节]] [[目标#章节|跳转]] [[目录/文件]]\n\n## 一 节\n\n## 一 节",
	);
	assert.deepEqual(
		result.articleLinks.map(({ target, anchor, alias }) => [
			target,
			anchor,
			alias,
		]),
		[
			["线性 DP", undefined, undefined],
			["目标", undefined, "别名"],
			["目标", "章节", undefined],
			["目标", "章节", "跳转"],
			["目录/文件", undefined, undefined],
		],
	);
	assert.equal(result.articleLinks[0].line, 5);
	assert.equal(result.articleLinks[0].column, 5);
	assert.equal(result.articleLinks[2].line, 7);
	assert.equal(result.excerpt, "3:4 线性 DP 别名");
	assert.deepEqual(
		result.articleHeadings.map((h) => h.slug),
		["一-节", "一-节-1"],
	);
});

test("skip code, math, embedded files, HTML code, escaped brackets, images and link labels", async (t) => {
	const text = [
		"![[嵌入]] `[[内联]]` $[[x]]$ \\[[转义]] <code>[[HTML]]</code>",
		"![图 [[标记]]](image.png) [链接 [[标记]]](https://example.org/)",
		"$$\n[[y]]\n$$",
		"```mermaid\n[[代码]]\n```",
		"[常规][ref] [[有效]]",
		"[ref]: /posts/intro/",
	].join("\n\n");
	const { articleLinks, html } = await compile(t, text);
	assert.deepEqual(
		articleLinks.map((ref) => ref.target),
		["https://example.org/", "/posts/intro/", "有效"],
	);
	assert.match(html, /!\[\[嵌入\]\]/);
	assert.match(html, /href="\/posts\/intro\/"/);
	assert.equal((await compile(t, "[[目标]]", "spec")).articleLinks, undefined);
});

test("server slot filling preserves adjacent markup and escapes labels and attributes", async (t) => {
	const { html } = await compile(
		t,
		"[[A|a & b]] [[B|未找到]] [标准](/normal/)",
	);
	const result = renderWikiLinks(
		html,
		new Map([
			[0, { href: '/a/?q="hello"&b=2' }],
			[1, {}],
		]),
	);
	assert.match(result, /href="\/a\/\?q=&quot;hello&quot;&amp;b=2"/);
	assert.match(result, /a (?:&amp;|&#x26;) b/);
	assert.match(result, /<span class="unresolved-link">未找到<\/span>/);
	assert.match(result, /<a href="\/normal\/">标准<\/a>/);
	assert.doesNotMatch(result, /data-wiki-ref/);
});

test("image lookup respects relative paths, shortest unique suffixes, and vault boundaries", () => {
	const resolver = new ImageResolver([
		"根图.png",
		"posts/甲/images/栈 图.png",
		"posts/乙/images/栈 图.png",
		"posts/乙/图.jpg",
	]);
	const get = (target) => resolver.resolve("posts/甲/笔记.md", target);
	assert.equal(get("栈%20图.png").url, "./images/栈 图.png");
	assert.equal(get("posts/乙/images/栈 图.png").url, "../乙/images/栈 图.png");
	assert.equal(get("乙/图.jpg").url, "../乙/图.jpg");
	assert.equal(get("../../根图.png").url, "../../根图.png");
	assert.equal(
		resolver.resolve("posts/笔记.md", "栈 图.png").status,
		"ambiguous",
	);
	for (const name of [
		"../../../根图.png",
		"https://host/图.jpg",
		"//host/图.jpg",
		"./图.jpg",
		"文档.pdf",
	]) {
		assert.equal(get(name).status, "missing", name);
	}
	assert.equal(imageNode("./图.jpg", "300x200").data.hProperties.height, 200);
	assert.equal(imageNode("./图.jpg", "尺寸说明").alt, "尺寸说明");
});

test("images do not create edges and code, math and note embeds remain literal", async (t) => {
	const { articleLinks, imageWarnings, html } = await compile(
		t,
		"![[丢失.png]] ![[笔记]] ![[文档.pdf]] \\![[转义.png]]\n\n" +
			"$$\n![[公式.png]]\n$$\n\n~~~\n![[代码.png]]\n~~~\n\n" +
			"\x60![[行内.png]]\x60 [[有效]]",
	);
	assert.deepEqual(imageWarnings, [{ line: 5, column: 1, status: "missing" }]);
	assert.deepEqual(
		articleLinks.map((r) => r.target),
		["有效"],
	);
	assert.match(html, /!\[\[笔记\]\]/);
	assert.match(html, /!\[\[文档.pdf\]\]/);
	assert.doesNotMatch(html, /丢失.png/);
});

test("skip private folders and reject normalized IDs before loading the collection", (t) => {
	const dir = mkdtempSync(join(tmpdir(), "mizuki-vault-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const folder = join(dir, "posts", "私密");
	mkdirSync(folder, { recursive: true });
	writeFileSync(join(folder, "秘密.md"), "---\nprivate: true\n---\n");
	writeFileSync(join(folder, "附件.png"), "");
	assert.deepEqual(scanVault(dir).images, []);
	writeFileSync(join(dir, "posts", "A+B.md"), "");
	writeFileSync(join(dir, "posts", "ab.mdx"), "");
	assert.throws(() => scanVault(dir), /Duplicate article ID/);
});
