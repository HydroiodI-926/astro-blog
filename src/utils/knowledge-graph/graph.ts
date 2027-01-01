import type {
	ArticleRelation,
	ArticleSummary,
} from "../article-relations/types";

export interface GraphNode extends ArticleSummary {
	category: string;
	tags: string[];
}
export interface GraphEdge {
	source: string;
	target: string;
	sharedTag?: true;
}
export interface Graph {
	nodes: GraphNode[];
	edges: GraphEdge[];
}

// Prefer a note's own title over incidental matches in its tags.
export function searchNodes(nodes: GraphNode[], query: string) {
	const term = query.trim().toLowerCase();
	if (!term) return nodes;
	const groups: GraphNode[][] = [[], [], [], []];
	for (const node of nodes) {
		const title = node.title.toLowerCase();
		if (title === term) groups[0].push(node);
		else if (title.startsWith(term)) groups[1].push(node);
		else if (title.includes(term)) groups[2].push(node);
		else if (
			[node.category, ...node.tags].some((s) => s.toLowerCase().includes(term))
		)
			groups[3].push(node);
	}
	return groups.flat();
}

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

// Only summaries from the public article index are eligible. Project each
// field explicitly so neither paths nor per-reference metadata leave the server.
export function buildGraph(
	publicArticles: readonly ArticleSummary[],
	links: readonly ArticleRelation[],
	metadata: ReadonlyMap<
		string,
		{ category?: string | null; tags?: readonly string[] }
	>,
): Graph {
	const nodes = publicArticles
		.map(({ id, title, url }) => {
			const data = metadata.get(id);
			return {
				id,
				title,
				url,
				category: data?.category?.trim() || "未分类",
				tags: [
					...new Set(data?.tags?.map((t) => t.trim()).filter(Boolean)),
				].sort(compare),
			};
		})
		.sort((a, b) => compare(a.id, b.id));
	const ids = new Set(nodes.map((n) => n.id));
	const edges = new Map<string, GraphEdge>();
	for (const { sourceId: source, targetId: target } of links) {
		if (source !== target && ids.has(source) && ids.has(target))
			edges.set(JSON.stringify([source, target]), { source, target });
	}
	return {
		nodes,
		edges: [...edges.values()].sort(
			(a, b) => compare(a.source, b.source) || compare(a.target, b.target),
		),
	};
}

function induced(graph: Graph, ids: Set<string>): Graph {
	return {
		nodes: graph.nodes.filter((n) => ids.has(n.id)),
		edges: graph.edges.filter((e) => ids.has(e.source) && ids.has(e.target)),
	};
}

// Both incoming and outgoing links count as one hop, even in cycles.
// Tag similarity must never increase the reach of a local view.
export function neighborhood(
	graph: Graph,
	center: string,
	depth: number,
): Graph {
	const ids = new Set([center]);
	const edges = graph.edges.filter((e) => !e.sharedTag);
	for (let layer = 0; layer < Math.min(3, depth); layer++) {
		const prev = new Set(ids);
		for (const { source, target } of edges) {
			if (prev.has(source)) ids.add(target);
			if (prev.has(target)) ids.add(source);
		}
		if (ids.size === prev.size) break;
	}
	return induced({ nodes: graph.nodes, edges }, ids);
}

export interface GraphFilters {
	category?: string;
	tag?: string;
	showTags?: boolean;
	hideIsolated?: boolean;
}

// Use a tag index only on demand. An actual reference takes precedence
// over a dashed line in either direction. Never mutate the relation index.
function sharedEdges(graph: Graph) {
	const groups = new Map<string, string[]>();
	const pairs = new Set(
		graph.edges.map((e) => JSON.stringify([e.source, e.target].sort())),
	);
	const result: GraphEdge[] = [];
	for (const node of graph.nodes) {
		for (const tag of node.tags) {
			const members = groups.get(tag) ?? [];
			for (const source of members) {
				const key = JSON.stringify([source, node.id].sort());
				if (!pairs.has(key)) {
					pairs.add(key);
					result.push({ source, target: node.id, sharedTag: true });
				}
			}
			members.push(node.id);
			groups.set(tag, members);
		}
	}
	return result;
}

export function filterGraph(graph: Graph, options: GraphFilters): Graph {
	const { category, tag, showTags, hideIsolated } = options;
	const ids = new Set(
		graph.nodes
			.filter(
				(n) =>
					(!category || category === n.category) &&
					(!tag || n.tags.includes(tag)),
			)
			.map((n) => n.id),
	);
	const visible = induced(graph, ids);
	if (showTags) visible.edges.push(...sharedEdges(visible));
	if (!hideIsolated) return visible;
	const connected = new Set(visible.edges.flatMap((e) => [e.source, e.target]));
	return induced(visible, connected);
}

export function graphNeighbors(graph: Graph, id: string) {
	const incoming = new Set<string>();
	const outgoing = new Set<string>();
	const related = new Set<string>();
	for (const e of graph.edges) {
		if (e.source !== id && e.target !== id) continue;
		if (e.sharedTag) related.add(e.source === id ? e.target : e.source);
		else if (e.source === id) outgoing.add(e.target);
		else incoming.add(e.source);
	}
	return {
		incoming: graph.nodes.filter((n) => incoming.has(n.id)),
		outgoing: graph.nodes.filter((n) => outgoing.has(n.id)),
		related: graph.nodes.filter((n) => related.has(n.id)),
	};
}
