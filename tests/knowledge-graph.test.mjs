import assert from "node:assert/strict";
import { test } from "node:test";
import { createDrift } from "../src/utils/knowledge-graph/drift.ts";
import {
	buildGraph,
	filterGraph,
	graphNeighbors,
	neighborhood,
	searchNodes,
} from "../src/utils/knowledge-graph/graph.ts";
import { layout } from "../src/utils/knowledge-graph/layout.ts";

test("drift is bounded over time, smooth, independent and frame-rate invariant", () => {
	const first = createDrift(4.2, () => 0.1);
	const second = createDrift(4.2, () => 0.7);
	const fast = createDrift(4.2, () => 0.1);
	assert.deepEqual(first.offset, { x: 0, y: 0 });
	let farthest = 0;
	for (let i = 0; i < 3600; i++) {
		const { x, y } = first.offset;
		first.advance(1 / 30);
		second.advance(1 / 30);
		fast.advance(1 / 60);
		fast.advance(1 / 60);
		assert.ok(Math.hypot(first.offset.x - x, first.offset.y - y) < 0.4);
		farthest = Math.max(farthest, Math.hypot(first.offset.x, first.offset.y));
	}
	assert.ok(farthest > 3 && farthest < 6);
	assert.notDeepEqual(first.offset, second.offset);
	assert.ok(
		Math.hypot(first.offset.x - fast.offset.x, first.offset.y - fast.offset.y) <
			1e-7,
	);
});

const articles = ["A", "B", "C", "D", "E", "F"].map((id) => ({
	id,
	title: `中文笔记${id}`,
	url: `/astro-blog/posts/${id}/`,
	filePath: "/local/secret.md",
	body: "正文内容",
}));
const edge = (sourceId, targetId, extra = {}) => ({
	sourceId,
	targetId,
	type: "wikilink",
	...extra,
});
const edges = [
	edge("A", "B"),
	edge("B", "A"),
	edge("B", "C"),
	edge("D", "C"),
	edge("D", "E"),
	edge("A", "A"),
	edge("A", "B", { type: "markdown", alias: "别名", anchor: "例题" }),
	edge("X", "A"),
	edge("A", "X"),
];
const meta = new Map([
	["A", { category: "算法", tags: ["动态规划", "基础", "基础"] }],
	["B", { category: "算法", tags: ["基础"] }],
	["F", { category: "笔记", tags: ["动态规划", "基础"] }],
	["X", { category: "秘密", tags: ["保密"] }],
]);
const graph = buildGraph(articles, edges, meta);

test("search prioritizes matching article titles above matching tags", () => {
	const nodes = [
		{ ...graph.nodes[0], title: "集训", tags: ["单调栈"] },
		{ ...graph.nodes[1], title: "数据结构-单调栈" },
	];
	assert.deepEqual(
		searchNodes(nodes, " 单调栈 ").map((n) => n.id),
		["B", "A"],
	);
	assert.equal(searchNodes(graph.nodes, "笔记b")[0].id, "B");
	assert.deepEqual(searchNodes(graph.nodes, "不存在"), []);
});

test("graph projects only public fields and one edge per ordered pair", () => {
	assert.deepEqual(
		graph,
		buildGraph([...articles].reverse(), [...edges].reverse(), meta),
	);
	assert.doesNotMatch(
		JSON.stringify(graph),
		/secret|别名|例题|秘密|保密|正文内容|X/,
	);
	assert.equal(graph.nodes.length, 6);
	assert.equal(graph.edges.length, 5);
	assert.equal(graph.nodes[0].url, "/astro-blog/posts/A/");
	assert.equal(graph.nodes[0].tags.length, 2);
	const links = graphNeighbors(graph, "B");
	assert.deepEqual(
		links.incoming.map((n) => n.id),
		["A"],
	);
	assert.deepEqual(
		links.outgoing.map((n) => n.id),
		["A", "C"],
	);
});

test("local graph traverses incoming and outgoing links up to three hops without tag shortcuts", () => {
	const augmented = filterGraph(graph, { showTags: true });
	for (const [depth, ids] of [
		[1, "AB"],
		[2, "ABC"],
		[3, "ABCD"],
		[5, "ABCD"],
	]) {
		const view = neighborhood(augmented, "A", depth);
		assert.equal(view.nodes.map((n) => n.id).join(""), ids);
		assert.ok(view.edges.every((e) => !e.sharedTag));
	}
	assert.equal(neighborhood(graph, "X", 1).nodes.length, 0);
	assert.equal(neighborhood(graph, "F", 1).nodes.length, 1);
});

test("tag overlay deduplicates shared tags, never replaces references, and respects visible endpoints", () => {
	const view = filterGraph(graph, { showTags: true });
	assert.equal(view.edges.filter((e) => e.sharedTag).length, 2);
	assert.equal(graph.edges.length, 5);
	assert.deepEqual(
		graphNeighbors(view, "A").related.map((n) => n.id),
		["F"],
	);
	assert.equal(filterGraph(graph, { category: "算法" }).edges.length, 2);
	assert.equal(filterGraph(graph, { hideIsolated: true }).nodes.length, 5);
	assert.equal(
		filterGraph(graph, { tag: "动态规划", hideIsolated: true }).nodes.length,
		0,
	);
	assert.equal(
		filterGraph(graph, { tag: "动态规划", showTags: true, hideIsolated: true })
			.nodes.length,
		2,
	);
	assert.deepEqual(filterGraph(graph, { tag: "缺失" }), {
		nodes: [],
		edges: [],
	});
});

test("bounded layout is repeatable, preserves the data and sizes nodes by real links", () => {
	const before = JSON.stringify(graph);
	const sparse = buildGraph(articles, [], meta);
	for (const data of [
		graph,
		sparse,
		filterGraph(graph, { showTags: true }),
		{ nodes: [], edges: [] },
	]) {
		const a = layout(data, 340, 380, "A");
		assert.deepEqual(a, layout(data, 340, 380, "A"));
		assert.equal(a.links.length, data.edges.length);
		for (const v of a.vertices) {
			assert.ok(v.x > 0 && v.x < 340 && v.y > 0 && v.y < 380);
			if (v.node.id === "F") assert.equal(v.degree, 0);
		}
	}
	assert.equal(JSON.stringify(graph), before);
});
