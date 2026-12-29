// Run after astro build.
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { parse } from "node-html-parser";

const read = (path) =>
	readFileSync(new URL("../dist/" + path, import.meta.url), "utf8");
const library = parse(read("cube/index.html")).querySelector("cube-library");

test("cube links and images resolve outside the blog collection", () => {
	const posts = JSON.parse(read("api/calendar-data.json"));
	for (const link of library.querySelectorAll("a[data-index]")) {
		const path = decodeURI(link.getAttribute("href"));
		const page = parse(read(path.slice(1) + "index.html"));
		assert.equal(
			page.querySelector("main h1").text,
			link.querySelector("h2").text,
		);
		assert.ok(!posts.some((post) => post.id === path.slice(1, -1)));
		for (const image of [
			...link.querySelectorAll("img"),
			...page.querySelectorAll("main article img"),
		]) {
			const src = image.getAttribute("src");
			if (src.startsWith("/_astro/"))
				assert.ok(existsSync(new URL("../dist" + src, import.meta.url)), src);
		}
	}
	assert.match(read("english/index.html"), /\/cube\//);
});
