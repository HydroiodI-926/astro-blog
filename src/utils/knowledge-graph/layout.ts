import type { Graph, GraphNode } from "./graph";
export interface Point {
	x: number;
	y: number;
}
export interface Vertex extends Point {
	node: GraphNode;
	degree: number;
	radius: number;
}
export interface Link {
	from: Vertex;
	to: Vertex;
	shared: boolean;
}

export function categories(nodes: GraphNode[]) {
	const counts = new Map<string, number>();
	for (const { category } of nodes)
		counts.set(category, (counts.get(category) ?? 0) + 1);
	return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

export function clamp(value: number, min: number, max: number) {
	return Math.max(min, Math.min(max, value));
}

// The force layout settles once. The renderer applies visual drift separately.
export function layout(
	graph: Graph,
	width: number,
	height: number,
	center?: string,
) {
	const groups = categories(graph.nodes);
	const count = graph.nodes.length;
	const cx = width / 2;
	const cy = height / 2 - 5;
	const space = clamp(
		Math.sqrt((width * height) / (count || 1)) * 0.91,
		24,
		146,
	);
	const degree = new Map<string, number>();
	for (const e of graph.edges)
		if (!e.sharedTag) {
			for (const id of [e.source, e.target])
				degree.set(id, (degree.get(id) ?? 0) + 1);
		}
	const ranked = [...graph.nodes].sort(
		(a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0),
	);
	const hub = ranked.find((n) => n.id === center);
	const seeds = new Map(
		groups.map(([name], index) => {
			const angle = index * 2.4 - 0.35;
			return [
				name,
				{
					x:
						cx +
						(groups.length === 1 || center
							? 0
							: Math.cos(angle) * width * 0.21),
					y:
						cy +
						(groups.length === 1 || center
							? 0
							: Math.sin(angle) * height * 0.19),
				},
			];
		}),
	);
	const sites = ranked.map((node, i) => {
		const d = degree.get(node.id) ?? 0;
		const anchor = seeds.get(node.category) ?? { x: cx, y: cy };
		const distance = Math.sqrt((i + 0.5) / Math.max(1, count));
		const angle = i * 2.399963;
		const attracts = d > 0 && !center;
		const x0 = attracts ? cx : anchor.x;
		const y0 = attracts ? cy : anchor.y;
		const fixed = node === hub;
		const radius = clamp(5.7 + Math.sqrt(d) * 3.6 + (fixed ? 3 : 0), 5, 17);
		return {
			node,
			degree: d,
			radius,
			x0,
			y0,
			dx: 0,
			dy: 0,
			fixed,
			x: fixed
				? cx
				: x0 +
					Math.cos(angle) *
						Math.min(width * 0.39, space * Math.sqrt(count) * 0.52) *
						distance,
			y: fixed
				? cy
				: y0 +
					Math.sin(angle) *
						Math.min(height * 0.4, space * Math.sqrt(count) * 0.52) *
						distance,
		};
	});
	const byId = new Map(sites.map((s) => [s.node.id, s]));
	const links = graph.edges.flatMap((e) => {
		const from = byId.get(e.source);
		const to = byId.get(e.target);
		return from && to ? [{ from, to, shared: !!e.sharedTag }] : [];
	});
	const step = (
		a: (typeof sites)[number],
		b: (typeof sites)[number],
		ideal: number,
		power: number,
		repel = false,
	) => {
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		const len = Math.hypot(dx, dy) || 0.01;
		if (repel && len >= ideal) return;
		const k = ((len - ideal) * power) / len;
		a.dx += dx * k;
		a.dy += dy * k;
		b.dx -= dx * k;
		b.dy -= dy * k;
	};
	// Grid bins bound the number of collision tests for larger collections.
	const range = space * 1.14;
	const columns = Math.ceil(width / range) + 3;
	const padX = Math.min(cx * 0.5, Math.max(29, space * 0.51));
	const padY = Math.min(cy * 0.5, Math.max(29, space * 0.4));
	for (let t = 0; t < (count > 400 ? 38 : 82); t++) {
		const bins = new Map<number, typeof sites>();
		for (const s of sites) {
			s.dx = (s.x0 - s.x) * 0.026;
			s.dy = (s.y0 - s.y) * 0.026;
			const cell = Math.floor(s.y / range) * columns + Math.floor(s.x / range);
			for (let row = -1; row <= 1; row++)
				for (let col = -1; col <= 1; col++) {
					const others = bins.get(cell + row * columns + col);
					if (others)
						for (const other of others)
							step(
								s,
								other,
								Math.max(s.radius + other.radius + 9, range),
								0.26,
								true,
							);
				}
			if (!bins.has(cell)) bins.set(cell, []);
			bins.get(cell)?.push(s);
		}
		for (const link of links)
			step(
				link.from,
				link.to,
				space * (link.shared ? 1.2 : 1),
				link.shared ? 0.029 : 0.17,
			);
		const cooling = 1 / (1 + t * 0.026);
		for (const s of sites)
			if (!s.fixed) {
				s.x = clamp(s.x + clamp(s.dx, -14, 14) * cooling, padX, width - padX);
				if (s.y > height - 146 && width > 210) s.x = Math.min(width - 74, s.x);
				s.y = clamp(
					s.y + clamp(s.dy, -14, 14) * cooling,
					padY,
					height - padY - 9,
				);
			}
	}
	return { vertices: sites as Vertex[], links: links as Link[] };
}
