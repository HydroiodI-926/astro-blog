import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { glob, type Loader } from "astro/loaders";
import { imageExtension, postId, scanVault } from "./vault.js";

// Astro normally hashes only the Markdown bytes, so a moved post with a
// pinned slug or an added/deleted image can otherwise leave a stale import.
export const postsLoader: Loader = {
	name: "obsidian-posts",
	async load(context) {
		const root = fileURLToPath(new URL("content/", context.config.srcDir));
		const { watcher, generateDigest } = context;
		const posts = glob({
			pattern: "**/*.{md,mdx}",
			base: "./src/content/posts",
			generateId: ({ entry, data }) => postId(entry, data),
		});
		// Reject normalized ID collisions before the parallel glob loader
		// can silently overwrite a previous entry, including cached ones.
		let revision = generateDigest(scanVault(root));
		await posts.load({
			...context,
			generateDigest: (data) => generateDigest({ revision, data }),
		});
		if (!watcher) return;
		let timer: ReturnType<typeof setTimeout>;
		watcher.add(root);
		watcher.on("all", (event, file) => {
			if (!["change", "add", "unlink"].includes(event)) return;
			const path = relative(root, file).replaceAll("\\", "/");
			if (
				path.startsWith("../") ||
				(!imageExtension.test(path) && !/^posts\/.*\.mdx?$/.test(path))
			)
				return;
			clearTimeout(timer);
			timer = setTimeout(() => {
				try {
					const vault = scanVault(root);
					const next = generateDigest(vault);
					if (next === revision) return;
					revision = next;
					for (const post of vault.posts)
						watcher.emit("change", join(root, post));
				} catch (error) {
					context.logger.error(String(error));
				}
			}, 100);
		});
	},
};
