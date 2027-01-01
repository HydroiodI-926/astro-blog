import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	renameSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "node-html-parser";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const scratch = resolve(root, "cache");

// Run the actual post routes, Markdown pipeline and theme without inserting
// test notes in the author's collection or touching their build artifacts.
test("static MD / MDX and backlink pages under a Pages subpath", async (t) => {
	mkdirSync(scratch, { recursive: true });
	const dir = mkdtempSync(join(scratch, "wiki-test-"));
	t.after(() => {
		if (dirname(dir) === scratch) rmSync(dir, { recursive: true, force: true });
	});
	for (const file of [
		"src",
		"package.json",
		"tsconfig.json",
		"postcss.config.mjs",
		"svelte.config.js",
		"astro.config.mjs",
	]) {
		cpSync(join(root, file), join(dir, file), {
			recursive: true,
			filter: (p) =>
				!["posts", ".obsidian"].some(
					(name) => p === join(root, "src/content", name),
				),
		});
	}
	const write = (path, content) => {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), content);
	};
	write(
		"fixture.mjs",
		`import config from "./astro.config.mjs";
config.base = "/astro-blog/";
config.fonts[0] = { ...config.fonts[1], cssVariable: "--font-jetbrains-mono" };
export default config;`,
	);
	function note(file, title, text, extra = "") {
		write(
			`src/content/posts/${file}`,
			"---\ntitle: " +
				title +
				"\npublished: 2026-02-03\n" +
				extra +
				"\n---\n\n" +
				text +
				"\n",
		);
	}
	const png = await sharp({
		create: { width: 800, height: 480, channels: 3, background: "#76aabb" },
	})
		.png()
		.toBuffer();
	write("src/content/posts/images/图 示.png", png);
	write("src/content/根目录.png", png);
	for (const name of ["甲", "乙"])
		write(`src/content/posts/${name}/重名.png`, png);
	note(
		"来源.md",
		"开始",
		[
			"[[目标]] [[别名#中文 标题|章节跳转]] [[目标|再次引用]]",
			"[[不存在|可读文本]] [[同名]] [[隐藏文件]]",
			"[标准](/astro-blog/posts/ordinary/) [外站](https://example.org/)",
			"[**文件跳转**](目录/目标.mdx?from=a&to=b#中文%20标题) [参考][ref]",
			"[私有](隐藏文件.md) [附件](other.md) [外部](https://example.org/foo.md)",
			"![[图 示.png]] ![[images/图 示.png|500]] ![[posts/images/图 示.png|500x250]]",
			"![[根目录.png|图注]] ![传统](./images/图%20示.png)",
			"![[迟到.png]] ![[重名.png]]",
			"![[嵌入]] `[[行内]]` $[[公式]]$",
			"\n```js\n// [[代码]]\n```",
			"\n## 小节 [[隐藏文件]]",
			"\n[ref]: posts/普通.md",
		].join("\n"),
	);
	note(
		"目录/目标.mdx",
		"另一标题",
		"## 中文 标题\n\n[[posts/来源|返回]]\n\n![[图 示.png|320]]\n\n## 同一标题\n\n## 同一标题",
		"permalink: deep/article\naliases: [别名]",
	);
	note("普通.md", "普通", "标准 Markdown", "slug: ordinary");
	note("甲/同名.md", "甲", "独立");
	note("乙/同名.md", "乙", "独立");
	note("隐藏文件.md", "秘密标题", "[[来源]]", "private: true");
	note("草稿.md", "草稿", "[[来源]]", "draft: true");
	note("加密.md", "加密", "[[来源]]", "encrypted: true\npassword: fixture");
	const build = () =>
		spawnSync(
			process.execPath,
			[
				join(root, "node_modules/astro/bin/astro.mjs"),
				"build",
				"--config",
				"fixture.mjs",
			],
			{
				cwd: dir,
				encoding: "utf8",
				maxBuffer: 8 * 1024 * 1024,
				env: {
					...process.env,
					ASTRO_TELEMETRY_DISABLED: "1",
					ENABLE_CONTENT_SYNC: "false",
					NO_COLOR: "1",
				},
			},
		);
	const result = build();
	const log = result.stdout + result.stderr;
	assert.equal(result.status, 0, log.slice(-4000));
	const read = (path) => readFileSync(join(dir, "dist", path), "utf8");
	const source = parse(read("posts/来源/index.html"));
	const body = source.querySelector("#post-container .custom-md");
	const target = parse(read("deep/article/index.html"));
	const board = parse(read("graph/index.html"));
	const panel = board.querySelector(".graph");
	assert.match(panel.querySelector(".stats").text, /5 篇笔记 · 3 条引用/);
	assert.equal(panel.querySelectorAll(".list a").length, 5);
	assert.ok(panel.querySelector('a[href="/astro-blog/deep/article/"]'));
	assert.ok(board.querySelector('a[href="/astro-blog/graph/"]'));
	assert.doesNotMatch(
		panel.closest("astro-island").getAttribute("props"),
		/秘密标题|隐藏文件|草稿|加密|未解析|src\/content|\.mdx?\b/,
	);
	assert.match(source.querySelector(".graph.local .stats").text, /3 篇笔记/);
	assert.match(
		target.querySelector(".graph.local .jump").getAttribute("href"),
		/^\/astro-blog\/graph\/\?focus=/,
	);
	assert.equal(
		parse(read("posts/甲/同名/index.html")).querySelector(".graph.local"),
		null,
	);
	assert.equal(
		parse(read("index.html")).querySelector(
			"astro-island[component-url*=GraphPanel]",
		),
		null,
	);
	const links = body.querySelectorAll("a.wikilink");
	const images = body.querySelectorAll("img.wiki-image");
	assert.equal(images.length, 4, body.innerHTML);
	assert.equal(images[1].getAttribute("width"), "500");
	assert.equal(images[2].getAttribute("height"), "250");
	assert.equal(images[3].getAttribute("alt"), "图注");
	const mdxImage = target.querySelector(".custom-md img.wiki-image");
	assert.equal(
		mdxImage?.getAttribute("width"),
		"320",
		target.querySelector(".custom-md").innerHTML,
	);
	for (const image of [
		...images,
		mdxImage,
		body.querySelector('img[alt="传统"]'),
	]) {
		const url = image.getAttribute("src");
		assert.match(url, /^\/astro-blog\/_astro\//);
		assert.ok(
			existsSync(
				join(dir, "dist", decodeURIComponent(url.slice("/astro-blog/".length))),
			),
			url,
		);
	}
	assert.equal(
		decodeURIComponent(
			body.querySelector("a strong").parentNode.getAttribute("href"),
		),
		"/astro-blog/deep/article/?from=a&to=b#中文-标题",
	);
	assert.equal(
		body.querySelectorAll('a[href="/astro-blog/posts/ordinary/"]').length,
		2,
	);
	assert.ok(body.querySelector('a[href="other.md"]'));
	assert.ok(body.querySelector('a[href="https://example.org/foo.md"]'));
	assert.doesNotMatch(body.innerHTML, /data-post-ref|迟到\.png|重名\.png/);
	assert.equal(links.length, 3, body.innerHTML);
	assert.equal(links[0].getAttribute("href"), "/astro-blog/deep/article/");
	const heading = target.querySelector(".custom-md h2");
	assert.equal(
		decodeURIComponent(links[1].getAttribute("href")),
		`/astro-blog/deep/article/#${heading.id}`,
	);
	assert.equal(links[1].text, "章节跳转");
	assert.equal(
		target.querySelector(".custom-md a.wikilink").getAttribute("href"),
		"/astro-blog/posts/来源/",
	);
	assert.equal(body.querySelector(".unresolved-link").text, "可读文本");
	assert.match(body.text, /!\[\[嵌入\]\]/);
	assert.match(body.text, /\[\[行内\]\]/);
	assert.match(body.text, /\[\[代码\]\]/);
	assert.equal(
		body.querySelector('a[href="/astro-blog/posts/ordinary/"]').text,
		"标准",
	);
	assert.equal(
		body.querySelector('a[href="https://example.org/"]').getAttribute("target"),
		"_blank",
	);
	assert.equal(source.querySelectorAll(".article-relations a").length, 3);
	assert.equal(target.querySelectorAll(".article-relations a").length, 2);
	assert.equal(
		parse(read("posts/甲/同名/index.html")).querySelector(".article-relations"),
		null,
	);
	assert.equal(existsSync(join(dir, "dist/posts/隐藏文件/index.html")), false);
	assert.doesNotMatch(
		read("content-manifest/latest.json"),
		/秘密标题|隐藏文件/,
	);
	assert.doesNotMatch(body.innerHTML, /data-wiki-ref|秘密标题|隐藏文件/);
	assert.doesNotMatch(read("posts/来源/index.html"), /秘密标题|隐藏文件/);
	assert.doesNotMatch(read("index.html"), /秘密标题|隐藏文件/);
	const diagnostics = log
		.split("\n")
		.filter((line) => line.includes("[WikiLinks]"))
		.join("\n");
	assert.match(diagnostics, /来源\.md:8:1 missing/);
	assert.match(diagnostics, /来源\.md:8:\d+ ambiguous.*同名/);
	assert.match(diagnostics, /来源\.md:14:1 missing-image/);
	assert.match(diagnostics, /来源\.md:14:\d+ ambiguous-image/);
	assert.doesNotMatch(log, /\[WikiLinks\].*(?:隐藏文件|秘密标题)/);

	// Keep the source unchanged while the vault inventory changes.
	write("src/content/posts/images/迟到.png", png);
	renameSync(
		join(dir, "src/content/posts/普通.md"),
		join(dir, "src/content/posts/移动.md"),
	);
	note(
		"目录/目标.mdx",
		"另一标题",
		"## 新章节",
		"alias: /posts/moved/\naliases: 别名",
	);
	const updated = build();
	assert.equal(
		updated.status,
		0,
		(updated.stdout + updated.stderr).slice(-2000),
	);
	const cached = parse(read("posts/来源/index.html"));
	const nextBoard = parse(read("graph/index.html"));
	assert.match(
		nextBoard.querySelector(".graph .stats").text,
		/5 篇笔记 · 2 条引用/,
	);
	assert.ok(
		nextBoard.querySelector('.graph a[href="/astro-blog/posts/moved/"]'),
	);
	assert.equal(cached.querySelectorAll(".custom-md img.wiki-image").length, 5);
	assert.equal(
		cached.querySelectorAll('.custom-md a[href="/astro-blog/posts/ordinary/"]')
			.length,
		1,
	);
	assert.ok(existsSync(join(dir, "dist/posts/ordinary/index.html")));
	assert.equal(
		cached.querySelector(".custom-md a.wikilink").getAttribute("href"),
		"/astro-blog/posts/moved/",
	);
	assert.equal(cached.querySelectorAll(".custom-md a.wikilink").length, 2);
	assert.equal(cached.querySelectorAll(".article-relations a").length, 2);
	assert.equal(
		parse(read("posts/moved/index.html")).querySelectorAll(
			".article-relations a",
		).length,
		1,
	);
	assert.match(updated.stderr, /来源\.md:7:\d+ missing-heading/);
	note("Ordinary.md", "冲突文章", "不会覆盖已发布文章");
	const collision = build();
	assert.notEqual(collision.status, 0);
	assert.match(collision.stdout + collision.stderr, /Duplicate article ID/);
});
