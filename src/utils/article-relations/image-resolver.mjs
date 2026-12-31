import { posix } from "node:path";
import { imageExtension } from "./vault.js";

const canonical = (s) => s.normalize("NFC").toLowerCase();

export class ImageResolver {
	constructor(images) {
		this.paths = new Map();
		this.suffixes = new Map();
		for (const file of images) {
			const key = canonical(file);
			if (!this.paths.has(key)) this.paths.set(key, []);
			this.paths.get(key).push(file);
			const segments = key.split("/");
			while (segments.length) {
				const suffix = segments.join("/");
				if (!this.suffixes.has(suffix)) this.suffixes.set(suffix, []);
				this.suffixes.get(suffix).push(file);
				segments.shift();
			}
		}
	}

	// Both inputs are vault-relative. Only a matched index entry is ever
	// returned, never an import path constructed from untrusted Markdown.
	resolve(source, target) {
		let name;
		try {
			name = decodeURIComponent(target).replaceAll("\\", "/");
		} catch {
			return { status: "missing" };
		}
		if (
			!imageExtension.test(name) ||
			/[:?#\0]/.test(name) ||
			name.startsWith("//")
		)
			return { status: "missing" };
		const folder = posix.dirname(source);
		const relative = posix.join(folder, name);
		const anchored = name.startsWith("/") || name.startsWith("posts/");
		const explicit = /^\.\.?\//.test(name);
		const root = name.replace(/^\/+/, "");
		const candidates = anchored
			? [root]
			: explicit
				? [relative]
				: name.includes("/")
					? [relative, root, posix.join("posts", name)]
					: [relative, posix.join(folder, "images", name)];
		const choose = (files) => {
			if (files.length !== 1) return { status: "ambiguous" };
			const url = posix.relative(folder, files[0]);
			return {
				status: "resolved",
				url: url.startsWith("../") ? url : `./${url}`,
			};
		};
		for (const path of candidates) {
			const files = this.paths.get(canonical(path));
			if (files) return choose(files);
		}
		const suffix = !anchored && !explicit && this.suffixes.get(canonical(name));
		return suffix ? choose(suffix) : { status: "missing" };
	}
}

export function imageNode(url, display) {
	const dimensions = display?.match(/^([1-9]\d{0,3})(?:[xX]([1-9]\d{0,3}))?$/);
	const props = { className: ["wiki-image"] };
	if (dimensions) {
		props.width = Number(dimensions[1]);
		if (dimensions[2]) props.height = Number(dimensions[2]);
	}
	return {
		type: "image",
		url: encodeURI(url),
		alt:
			display && !dimensions
				? display
				: posix.basename(url, posix.extname(url)),
		data: { hProperties: props },
	};
}
