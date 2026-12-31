import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { visit } from "unist-util-visit";
import {
	ImageResolver,
	imageNode,
} from "../utils/article-relations/image-resolver.mjs";
import {
	isNotePath,
	isPublicArticle,
	scanVault,
} from "../utils/article-relations/vault.js";
import { parseWikiLinks } from "../utils/article-relations/wiki-link-parser.mjs";

const skip = new Set([
	"code",
	"inlineCode",
	"math",
	"inlineMath",
	"definition",
	"image",
	"imageReference",
	"html",
	"mdxjsEsm",
	"mdxFlowExpression",
	"mdxTextExpression",
]);

function forPosts(file) {
	return /(?:^|\/)src\/content\/posts\//.test(
		file.path?.replaceAll("\\", "/") ?? "",
	);
}

// .md is trimmed after Astro removes frontmatter. MDX retains the original lines.
// Account for the numeric-colon parser's extra backslashes as well.
function positionMapper(file, parsed) {
	const raw = readFileSync(file.path, "utf8");
	const start =
		file.extname === ".mdx"
			? 0
			: Math.max(0, raw.lastIndexOf(String(file.value)));
	const before = raw.slice(0, start);
	const baseLine = before.split("\n").length;
	const lines = raw.split(/\r?\n/);
	return (offset, wiki = true) => {
		const prefix = parsed.slice(0, offset);
		const line = baseLine + prefix.split("\n").length - 1;
		const column =
			prefix.length -
			prefix.lastIndexOf("\n") +
			(line === baseLine ? before.length - before.lastIndexOf("\n") - 1 : 0);
		if (!wiki) return { line, column };
		const row = lines[line - 1] ?? "";
		const matches = [...row.matchAll(/\[\[/g)];
		const occurrence = (
			prefix.slice(prefix.lastIndexOf("\n") + 1).match(/\[\[/g) ?? []
		).length;
		return {
			line,
			column: matches[occurrence] ? matches[occurrence].index + 1 : column,
		};
	};
}

export function remarkWikiLinks() {
	const images = new Map();
	return (tree, file) => {
		if (!forPosts(file)) return;
		const data = file.data.astro.frontmatter;
		if (!isPublicArticle(data)) return;
		const absolute = resolve(file.path).replaceAll("\\", "/");
		const root = absolute.slice(
			0,
			absolute.lastIndexOf("/src/content/posts/") + "/src/content".length,
		);
		const source = relative(root, absolute).replaceAll("\\", "/");
		let resolver;
		const imageWarnings = [];
		const refs = [];
		const definitions = new Map();
		visit(tree, "definition", (node) => {
			if (!definitions.has(node.identifier))
				definitions.set(node.identifier, node.url);
		});
		let parsed;
		let locate;
		function transform(node) {
			if (skip.has(node.type)) return [node];
			if (node.type === "link" || node.type === "linkReference") {
				const target = node.url ?? definitions.get(node.identifier);
				if (target) {
					const rewrite = isNotePath(target);
					if (rewrite) {
						parsed ??= file.data.numericColonSource ?? String(file.value);
						locate ??= positionMapper(file, parsed);
						node.data ??= {};
						node.data.hProperties ??= {};
						node.data.hProperties["data-post-ref"] = String(refs.length);
					}
					refs.push({
						type: "markdown",
						target,
						rewrite,
						...(rewrite && node.position
							? locate(node.position.start.offset, false)
							: {
									line: node.position?.start.line,
									column: node.position?.start.column,
								}),
					});
				}
				return [node];
			}
			if (node.type === "text" && node.value.includes("[[") && node.position) {
				parsed ??= file.data.numericColonSource ?? String(file.value);
				const offset = node.position.start.offset;
				const raw = parsed.slice(offset, node.position.end.offset);
				const output = [];
				let last = 0;
				for (const link of parseWikiLinks(node.value, raw)) {
					locate ??= positionMapper(file, parsed);
					if (link.start > last)
						output.push({
							type: "text",
							value: node.value.slice(last, link.start),
						});
					last = link.end;
					if (link.image) {
						if (!resolver) {
							resolver =
								images.get(root) ?? new ImageResolver(scanVault(root).images);
							if (process.env.NODE_ENV === "production")
								images.set(root, resolver);
						}
						const result = resolver.resolve(source, link.target);
						if (result.status === "resolved")
							output.push(imageNode(result.url, link.alias));
						else {
							const pos = locate(offset + link.sourceOffset);
							imageWarnings.push({
								...pos,
								column: pos.column - 1,
								status: result.status,
							});
							output.push({ type: "text", value: "[图片未找到]" });
						}
						continue;
					}
					const index = refs.length;
					refs.push({
						type: "wikilink",
						target: link.target,
						anchor: link.anchor,
						alias: link.alias,
						...locate(offset + link.sourceOffset),
					});
					// Keep the label as real text for excerpts and rehype-slug. Only a
					// per-document ordinal crosses the HTML boundary, never the target.
					output.push({
						type: "wikiLink",
						data: {
							hName: "span",
							hProperties: { "data-wiki-ref": String(index) },
						},
						children: [{ type: "text", value: link.label }],
					});
				}
				if (!last) return [node];
				if (last < node.value.length)
					output.push({ type: "text", value: node.value.slice(last) });
				return output;
			}
			if (
				node.type.startsWith("mdxJsx") &&
				["a", "code", "pre", "kbd", "script", "style", "math"].includes(
					node.name,
				)
			)
				return [node];
			if (node.children) {
				let protectedDepth = 0;
				node.children = node.children.flatMap((child) => {
					if (child.type === "html") {
						for (const tag of child.value.matchAll(
							/<(\/?)(?:a|code|pre|script|style|kbd|math)\b[^>]*>/gi,
						)) {
							protectedDepth = Math.max(0, protectedDepth + (tag[1] ? -1 : 1));
						}
					}
					return protectedDepth ? [child] : transform(child);
				});
			}
			return [node];
		}
		transform(tree);
		data.articleLinks = refs;
		data.imageWarnings = imageWarnings;
	};
}

// Capture the ID assigned by rehype-slug before the decorative "#" is appended.
export function rehypeArticleHeadings() {
	return (tree, file) => {
		if (!forPosts(file) || !file.data.astro.frontmatter.articleLinks) return;
		const headings = [];
		visit(tree, "element", (node) => {
			if (!/^h[1-6]$/.test(node.tagName) || !node.properties.id) return;
			let text = "";
			visit(node, (child) => {
				if (child.type === "text") text += child.value;
				const key =
					child.properties?.["data-wiki-ref"] ??
					child.properties?.["data-post-ref"];
				const link = file.data.astro.frontmatter.articleLinks[key];
				if (link) link.heading = node.properties.id;
			});
			headings.push({ text: text.trim(), slug: node.properties.id });
		});
		file.data.astro.frontmatter.articleHeadings = headings;
	};
}
