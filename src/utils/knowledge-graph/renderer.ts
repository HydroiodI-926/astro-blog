import { createDrift } from "./drift";
import type { Graph, GraphNode } from "./graph";
import { clamp, layout, type Point, type Vertex } from "./layout";

const palette = [
	"#5686ea",
	"#1aad99",
	"#eb9653",
	"#ae79d8",
	"#e0678e",
	"#758c54",
	"#7974db",
	"#be7c54",
];
export function categoryColor(index: number) {
	return palette[index % palette.length];
}

interface Box {
	x: number;
	y: number;
	w: number;
	h: number;
}
function overlaps(a: Box, b: Box) {
	return (
		a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
	);
}

interface RenderOptions {
	center?: string;
	colors: Map<string, string>;
	select: (id: string) => void;
	open: (node: GraphNode) => void;
}

// One controller per island. All pointer locations and label boxes are in
// CSS pixels; the backing store alone depends on the device pixel ratio.
export function createRenderer(
	canvas: HTMLCanvasElement,
	options: RenderOptions,
) {
	const context = canvas.getContext("2d");
	if (!context) return;
	const ctx = context;
	let graph: Graph = { nodes: [], edges: [] };
	let scene = layout(graph, 1, 1);
	let width = 0;
	let height = 0;
	let scale = 1;
	let tx = 0;
	let ty = 0;
	let selected = "";
	let hovered = "";
	let arrows = true;
	let frame = 0;
	let motion = false;
	let inView = false;
	let dirty = true;
	let lastFrame = 0;
	const drift = new Map<Vertex, ReturnType<typeof createDrift>>();
	const points = new Map<Vertex, Point>();
	const labels: {
		base: Box;
		box: Box;
		vertex: Vertex;
		text: string;
		font: string;
		priority: number;
	}[] = [];
	const screen = (p: Point) => ({ x: p.x * scale + tx, y: p.y * scale + ty });
	const radius = (v: Vertex) => v.radius * clamp(Math.sqrt(scale), 0.7, 1.5);
	const color = (v: Vertex) =>
		options.colors.get(v.node.category) ?? palette[0];
	const circle = (p: Point, r: number) => {
		ctx.beginPath();
		ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
	};
	function draw(now: number) {
		frame = 0;
		if (!inView || document.hidden || !canvas.isConnected || signal.aborted)
			return;
		// Cap idle redraws at about 30 fps. Pointer input stays responsive.
		if (!dirty && now - lastFrame < 32) {
			frame = requestAnimationFrame(draw);
			return;
		}
		const elapsed = lastFrame ? Math.min((now - lastFrame) / 1000, 0.08) : 0;
		lastFrame = now;
		let moving = false;
		for (const [v, path] of drift) {
			if (
				motion &&
				v !== drag &&
				v.node.id !== hovered &&
				v.node.id !== selected
			) {
				path.advance(elapsed);
				moving = true;
			}
			const p = screen(v);
			p.x += path.offset.x;
			p.y += path.offset.y;
			points.set(v, p);
		}
		ctx.clearRect(0, 0, width, height);
		const dark = document.documentElement.classList.contains("dark");
		const active = hovered || selected;
		const neighbors = new Set<string>([active]);
		const line = dark ? "#91bef9" : "#396ec6";
		const faint = dark ? "#a8bfd8" : "#6c859f";
		const paper = dark ? "#212632" : "#f9fbff";
		const text = dark ? "#e6eaf1" : "#24354c";
		const secondary = dark ? "#b6c3d4" : "#516279";
		ctx.lineJoin = "round";
		for (const { from, to, shared } of scene.links) {
			const a = points.get(from);
			const b = points.get(to);
			if (!a || !b) continue;
			const near = from.node.id === active || to.node.id === active;
			if (near) {
				neighbors.add(from.node.id);
				neighbors.add(to.node.id);
			}
			const angle = Math.atan2(b.y - a.y, b.x - a.x);
			const sin = Math.sin(angle);
			const cos = Math.cos(angle);
			const gap = radius(to) + 3;
			const endX = b.x - gap * cos;
			const endY = b.y - gap * sin;
			ctx.strokeStyle = ctx.fillStyle = shared ? faint : line;
			ctx.globalAlpha = active && !near ? 0.12 : shared && !near ? 0.44 : 0.94;
			ctx.lineWidth = near ? 2.3 : shared ? 1.1 : 1.9;
			ctx.setLineDash(shared ? [4, 5] : []);
			ctx.beginPath();
			ctx.moveTo(a.x, a.y);
			ctx.lineTo(endX, endY);
			ctx.stroke();
			if (arrows && !shared) {
				ctx.beginPath();
				ctx.moveTo(endX, endY);
				ctx.lineTo(endX - 8 * cos - 4 * sin, endY - 8 * sin + 4 * cos);
				ctx.lineTo(endX - 8 * cos + 4 * sin, endY - 8 * sin - 4 * cos);
				ctx.fill();
			}
		}
		ctx.setLineDash([]);
		for (const v of scene.vertices) {
			const p = points.get(v);
			if (!p) continue;
			const r = radius(v);
			const focus = v.node.id === active || v.node.id === options.center;
			ctx.globalAlpha = active && !neighbors.has(v.node.id) ? 0.32 : 1;
			const hue = color(v);
			if (v.degree || focus) {
				circle(p, r + (focus ? 9 : 6));
				ctx.fillStyle = `${hue}28`;
				ctx.fill();
			}
			circle(p, r);
			ctx.fillStyle = hue;
			ctx.fill();
			ctx.strokeStyle = paper;
			ctx.lineWidth = 1.6;
			ctx.stroke();
			if (focus) {
				circle(p, r + 4);
				ctx.strokeStyle = hue;
				ctx.lineWidth = 1.6;
				ctx.stroke();
				circle(p, 2.6);
				ctx.fillStyle = "#fff";
				ctx.fill();
			}
		}
		if (dirty) placeLabels(active, neighbors);
		dirty = false;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.lineWidth = 4;
		ctx.strokeStyle = paper;
		for (const { base, box, vertex, text: label, font, priority } of labels) {
			const offset = drift.get(vertex)?.offset;
			box.x = clamp(base.x + (offset?.x ?? 0), 2, width - box.w - 2);
			box.y = base.y + (offset?.y ?? 0);
			ctx.globalAlpha = active && !priority ? 0.38 : 1;
			ctx.font = font;
			ctx.fillStyle = priority ? text : secondary;
			const x = box.x + box.w / 2;
			const y = box.y + box.h / 2;
			ctx.strokeText(label, x, y);
			ctx.fillText(label, x, y);
		}
		ctx.globalAlpha = 1;
		if (moving) frame = requestAnimationFrame(draw);
	}
	// Resolve collisions only on layout or interaction changes. Using resting
	// positions prevents labels from flipping above/below a drifting node.
	function placeLabels(active: string, neighbors: Set<string>) {
		labels.length = 0;
		const occupied: Box[] = [{ x: width - 60, y: height - 146, w: 60, h: 146 }];
		for (const v of scene.vertices) {
			const p = screen(v);
			const r = radius(v) + 4;
			occupied.push({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r });
		}
		const rank = (v: Vertex) =>
			v.node.id === active
				? 4
				: v.node.id === options.center
					? 3
					: neighbors.has(v.node.id)
						? 2
						: v.degree
							? 1
							: 0;
		for (const v of [...scene.vertices].sort((a, b) => rank(b) - rank(a))) {
			const p = screen(v);
			if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) continue;
			const priority = rank(v);
			if (scale < 0.68 && !priority) continue;
			const bold = priority > 0;
			const size = bold ? 14 : 12;
			ctx.font = `${(bold ? "600 " : "500 ") + size}px system-ui, sans-serif`;
			const max = Math.min(
				width - 20,
				priority >= 3 ? 340 : clamp((width < 480 ? 96 : 142) * scale, 80, 250),
			);
			let label = v.node.title;
			// Repeated topic prefixes can hide the distinguishing part of a
			// title on narrow screens. Always keep the full title on selection.
			if (priority < 3 && ctx.measureText(label).width > max) {
				const compact = label.replace(/^[\p{Script=Han}]{2,8}[-－]/u, "");
				if (compact) label = compact;
			}
			if (ctx.measureText(label).width > max) {
				const chars = Array.from(label);
				let start = 1;
				let end = chars.length;
				while (start < end) {
					const mid = Math.ceil((start + end) / 2);
					if (ctx.measureText(`${chars.slice(0, mid).join("")}…`).width > max)
						end = mid - 1;
					else start = mid;
				}
				label = `${chars.slice(0, start).join("")}…`;
			}
			const w = ctx.measureText(label).width + 10;
			const h = size + 8;
			const x = clamp(p.x - w / 2, 3, width - w - 3);
			const offset = radius(v) + (priority >= 3 ? 8 : 4);
			const choices = [p.y + offset, p.y - offset - h].map((y) => ({
				x,
				y,
				w,
				h,
			}));
			const box =
				choices.find(
					(b) =>
						b.y > 0 &&
						b.y + h < height &&
						!occupied.some((o) => overlaps(b, o)),
				) ??
				(priority >= 3
					? choices[0].y + h < height
						? choices[0]
						: choices[1]
					: undefined);
			if (!box) continue;
			labels.push({
				base: box,
				box: { ...box },
				vertex: v,
				font: ctx.font,
				text: label,
				priority,
			});
			occupied.push(box);
		}
	}
	function redraw() {
		dirty = true;
		if (!frame && inView && !document.hidden && !signal.aborted)
			frame = requestAnimationFrame(draw);
	}
	function syncVisibility() {
		cancelAnimationFrame(frame);
		frame = 0;
		lastFrame = 0;
		redraw();
	}
	function fit() {
		scale = 1;
		tx = ty = 0;
		hovered = "";
		scene = layout(graph, width, height, options.center);
		points.clear();
		drift.clear();
		labels.length = 0;
		for (const v of scene.vertices)
			drift.set(v, createDrift(width < 480 ? 3 : 4.2));
		redraw();
	}
	function resize() {
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		if (!w || !h || (w === width && h === height)) return;
		width = w;
		height = h;
		const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
		canvas.width = Math.round(width * ratio);
		canvas.height = Math.round(height * ratio);
		ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
		fit();
	}
	function zoom(factor: number, p: Point = { x: width / 2, y: height / 2 }) {
		const next = clamp(scale * factor, 0.45, 5);
		tx = p.x - ((p.x - tx) * next) / scale;
		ty = p.y - ((p.y - ty) * next) / scale;
		scale = next;
		redraw();
	}
	const local = (event: MouseEvent) => {
		const rect = canvas.getBoundingClientRect();
		return {
			x: ((event.clientX - rect.left) * width) / rect.width,
			y: ((event.clientY - rect.top) * height) / rect.height,
		};
	};
	function hit(p: Point) {
		let found: Vertex | undefined;
		let best = Number.POSITIVE_INFINITY;
		for (const v of scene.vertices) {
			const center = points.get(v) ?? screen(v);
			const dist = Math.hypot(p.x - center.x, p.y - center.y);
			if (dist < best && dist <= Math.max(14, radius(v) + 5)) {
				found = v;
				best = dist;
			}
		}
		return (
			found ?? labels.find((l) => overlaps(l.box, { ...p, w: 1, h: 1 }))?.vertex
		);
	}
	const pointers = new Map<number, Point>();
	let drag: Vertex | undefined;
	let origin: Point | undefined;
	let moved = false;
	let lastTap = "";
	let lastTime = 0;
	const abort = new AbortController();
	const { signal } = abort;
	canvas.addEventListener(
		"pointerdown",
		(e) => {
			if (e.button !== 0) return;
			canvas.setPointerCapture(e.pointerId);
			origin = local(e);
			pointers.set(e.pointerId, origin);
			moved = pointers.size > 1;
			drag = moved ? undefined : hit(origin);
			canvas.style.cursor = "grabbing";
		},
		{ signal },
	);
	canvas.addEventListener(
		"pointermove",
		(e) => {
			const p = local(e);
			const prev = pointers.get(e.pointerId);
			if (!prev) {
				const node = hit(p);
				canvas.style.cursor = node ? "pointer" : "grab";
				canvas.title = node?.node.title ?? "";
				if (hovered !== (node?.node.id ?? "")) {
					hovered = node?.node.id ?? "";
					redraw();
				}
				return;
			}
			if (!moved && origin && Math.hypot(p.x - origin.x, p.y - origin.y) < 4)
				return;
			moved = true;
			hovered = "";
			pointers.set(e.pointerId, p);
			const other = [...pointers.entries()].find(
				([key]) => key !== e.pointerId,
			)?.[1];
			if (other) {
				const before = Math.hypot(prev.x - other.x, prev.y - other.y);
				if (before > 1)
					zoom(Math.hypot(p.x - other.x, p.y - other.y) / before, other);
			} else if (drag) {
				drag.x += (p.x - prev.x) / scale;
				drag.y += (p.y - prev.y) / scale;
			} else {
				tx += p.x - prev.x;
				ty += p.y - prev.y;
			}
			redraw();
		},
		{ signal },
	);
	const release = (e: PointerEvent) => {
		if (!pointers.delete(e.pointerId)) return;
		canvas.style.cursor = "grab";
		if (!moved && e.type === "pointerup") {
			const id = drag?.node.id ?? "";
			const now = performance.now();
			if (drag && id === lastTap && now - lastTime < 350)
				options.open(drag.node);
			else options.select(id);
			lastTime = now;
			lastTap = id;
		}
		drag = undefined;
		origin = undefined;
		redraw();
	};
	canvas.addEventListener("pointerup", release, { signal });
	canvas.addEventListener("lostpointercapture", release, { signal });
	canvas.addEventListener("pointercancel", release, { signal });
	canvas.addEventListener(
		"pointerleave",
		() => {
			hovered = "";
			redraw();
		},
		{ signal },
	);
	canvas.addEventListener(
		"wheel",
		(e) => {
			if (options.center && !e.ctrlKey && !e.metaKey) return;
			e.preventDefault();
			zoom(Math.exp(-clamp(e.deltaY, -130, 130) * 0.0025), local(e));
		},
		{ signal, passive: false },
	);
	const observer = new ResizeObserver(resize);
	observer.observe(canvas);
	const intersection = new IntersectionObserver(([entry]) => {
		inView = entry.isIntersecting;
		syncVisibility();
	});
	intersection.observe(canvas);
	document.addEventListener("visibilitychange", syncVisibility, { signal });
	const theme = new MutationObserver(redraw);
	theme.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["class"],
	});
	resize();
	return {
		setMotion(enabled: boolean) {
			motion = enabled;
			lastFrame = 0;
			redraw();
		},
		update(data: Graph) {
			graph = data;
			fit();
		},
		highlight(id: string, direction: boolean) {
			selected = id;
			arrows = direction;
			redraw();
		},
		focus(id: string) {
			const node = scene.vertices.find((v) => v.node.id === id);
			if (!node) return;
			hovered = "";
			scale = Math.max(1.18, scale);
			const offset = drift.get(node)?.offset;
			tx = width / 2 - node.x * scale - (offset?.x ?? 0);
			ty = height / 2 - node.y * scale - (offset?.y ?? 0);
			redraw();
		},
		zoom,
		fit,
		destroy() {
			abort.abort();
			observer.disconnect();
			intersection.disconnect();
			theme.disconnect();
			cancelAnimationFrame(frame);
			pointers.clear();
		},
	};
}
