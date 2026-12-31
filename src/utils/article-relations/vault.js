import { readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { parseFrontmatter } from "@astrojs/markdown-remark";
import { slug } from "github-slugger";

// Same path segments as Astro's glob loader. An explicit slug survives a move.
export function postId(path, data = {}) {
	const id =
		data.slug ||
		path
			.replaceAll("\\", "/")
			.replace(/\.mdx?$/i, "")
			.split("/")
			.map((part) => slug(part))
			.join("/")
			.replace(/\/index$/, "");
	if (
		typeof id !== "string" ||
		id
			.split("/")
			.some(
				(part) =>
					!part.trim() || part === "." || part === ".." || /[\\?#]/.test(part),
			)
	) {
		throw new Error(
			"[WikiLinks] Invalid article ID. Set a unique relative slug in frontmatter.",
		);
	}
	return id;
}

export const imageExtension = /\.(?:png|jpe?g|gif|webp|avif|svg|tiff?)$/i;

export function isNotePath(target) {
	return (
		!/^(?:[a-z][a-z\d+.-]*:|\/\/|#|\?)/i.test(target) &&
		/\.mdx?$/i.test(target.split(/[?#]/, 1)[0])
	);
}

export function isPublicArticle(data) {
	return !(
		data.private ||
		data.draft ||
		data.encrypted ||
		data.password ||
		data.hideHomeContent
	);
}

// Only regular files under the vault can become image imports. Never follow
// a shortcut outside the vault or search dot folders, spec or cube collections.
export function scanVault(root) {
	const images = [];
	const posts = [];
	const blocked = new Set();
	const ids = new Map();
	function visit(folder) {
		const entries = readdirSync(join(root, folder), { withFileTypes: true });
		for (const entry of entries) {
			if (entry.name.startsWith(".")) continue;
			const path = posix.join(folder, entry.name);
			if (entry.isDirectory()) {
				if (folder || path === "posts" || path === "images") visit(path);
			} else if (entry.isFile() && imageExtension.test(path)) {
				images.push(path);
			} else if (
				entry.isFile() &&
				path.startsWith("posts/") &&
				/\.mdx?$/.test(path)
			) {
				const { frontmatter } = parseFrontmatter(
					readFileSync(join(root, path), "utf8"),
				);
				const visible = isPublicArticle(frontmatter);
				const id = postId(path.slice(6), frontmatter)
					.normalize("NFC")
					.toLowerCase();
				if (ids.has(id)) {
					const paths = [ids.get(id), visible ? path : null]
						.filter(Boolean)
						.sort();
					throw new Error(
						"[WikiLinks] Duplicate article ID. Set distinct slugs. " +
							paths.join(" / "),
					);
				}
				ids.set(id, visible ? path : null);
				if (!visible && folder !== "posts") blocked.add(folder);
				posts.push(path);
			}
		}
	}
	visit("");
	const available = images.filter((file) => {
		for (let dir = posix.dirname(file); dir !== "."; dir = posix.dirname(dir)) {
			if (blocked.has(dir)) return false;
		}
		return true;
	});
	return { images: available.sort(), posts: posts.sort() };
}
