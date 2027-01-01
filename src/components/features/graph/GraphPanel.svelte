<script lang="ts">
import {
	filterGraph,
	type Graph,
	graphNeighbors,
	neighborhood,
	searchNodes,
} from "@utils/knowledge-graph/graph";
import { categories } from "@utils/knowledge-graph/layout";
import { categoryColor, createRenderer } from "@utils/knowledge-graph/renderer";
import { navigateToPage } from "@utils/navigation-utils";
import { onMount, tick } from "svelte";

let {
	graph,
	center = "",
	graphUrl = "",
}: { graph: Graph; center?: string; graphUrl?: string } = $props();
let panel: HTMLElement;
let canvas: HTMLCanvasElement;
let renderer = $state.raw<ReturnType<typeof createRenderer>>();
let motion = $state(false);
let category = $state("");
let tag = $state("");
let query = $state("");
let selected = $state("");
let showTags = $state(false);
let hideIsolated = $state(false);
let arrows = $state(true);
let filters = $state(false);
let expanded = $state(false);
let depth = $state(1);
let searchOpen = $state(false);
const groups = $derived(categories(graph.nodes));
const colors = $derived(
	new Map(groups.map(([name], i) => [name, categoryColor(i)])),
);
const tags = $derived([...new Set(graph.nodes.flatMap((n) => n.tags))].sort());
const visible = $derived(
	center
		? neighborhood(graph, center, depth)
		: filterGraph(graph, { category, tag, showTags, hideIsolated }),
);
const refs = $derived(visible.edges.filter((e) => !e.sharedTag).length);
const current = $derived(visible.nodes.find((n) => n.id === selected));
const neighbors = $derived(
	current ? graphNeighbors(visible, current.id) : null,
);
const matches = $derived(searchNodes(visible.nodes, query));
const glyphs = {
	pause: "M8 5v14M16 5v14",
	play: "M6 4v16l13-8Z",
	map: "M6 10a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm12-3a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Zm-4 15a4 4 0 1 1 0-8 4 4 0 0 1 0 8ZM9 6.5l6.5-1.4M8 9.4l3.8 5.1m3.4-.5L17.5 7",
	search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
	filter: "M3 7h4m4 0h10M3 17h10m4 0h4M7 5v4m10 6v4",
	expand: "M8 3H3v5m13-5h5v5m0 8v5h-5M8 21H3v-5",
	close: "M6 6l12 12M18 6 6 18",
	plus: "M4 12h16M12 4v16",
	minus: "M4 12h16",
	fit: "M12 2v4m0 12v4M2 12h4m12 0h4m-2 0a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 11v2",
	go: "M6 18 18 6M7 6h11v11",
};
function clearFilters() {
	tag = "";
	category = "";
	hideIsolated = false;
	showTags = false;
	selected = "";
	query = "";
	searchOpen = false;
}
function choose(id: string) {
	selected = id;
	query = "";
	searchOpen = false;
	renderer?.focus(id);
}
function leaveFull() {
	if (document.fullscreenElement === panel) void document.exitFullscreen();
	if (panel.hasAttribute("popover")) {
		panel.hidePopover();
		panel.removeAttribute("popover");
	}
	expanded = false;
}
async function full() {
	if (expanded) {
		leaveFull();
		return;
	}
	if (panel.requestFullscreen) {
		try {
			await panel.requestFullscreen();
			return;
		} catch {
			/* Some embedded browsers disable fullscreen. */
		}
	}
	panel.setAttribute("popover", "manual");
	panel.showPopover();
	expanded = true;
}
function navigate(url: string) {
	if (expanded) leaveFull();
	navigateToPage(url);
}
$effect(() => {
	renderer?.update(visible);
});
$effect(() => {
	renderer?.highlight(current?.id ?? "", arrows);
});
$effect(() => {
	renderer?.setMotion(motion);
});

onMount(() => {
	const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
	const syncMotion = () => {
		motion = !reduced.matches;
	};
	syncMotion();
	reduced.addEventListener("change", syncMotion);
	const view = createRenderer(canvas, {
		center,
		colors,
		select: (id) => {
			selected = id;
			searchOpen = false;
		},
		open: (n) => navigate(n.url),
	});
	renderer = view;
	const pending = new URLSearchParams(location.search).get("focus");
	if (!center && pending && graph.nodes.some((n) => n.id === pending))
		void tick().then(() => {
			if (canvas?.isConnected) choose(pending);
		});
	const state = () => {
		expanded = document.fullscreenElement === panel;
	};
	const handleEscape = (e: KeyboardEvent) => {
		if (e.key === "Escape" && expanded) leaveFull();
	};
	// Swup replaces <main> without Astro's native after-swap event.
	const check = () => {
		if (!panel?.isConnected) destroy();
	};
	function destroy() {
		view?.destroy();
		reduced.removeEventListener("change", syncMotion);
		document.removeEventListener("fullscreenchange", state);
		document.removeEventListener("keydown", handleEscape);
		document.removeEventListener("swup:page:view", check);
	}
	document.addEventListener("fullscreenchange", state);
	document.addEventListener("keydown", handleEscape);
	document.addEventListener("swup:page:view", check);
	return destroy;
});
</script>

{#snippet icon(name:keyof typeof glyphs, size=18)}
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={glyphs[name]}/></svg>
{/snippet}

<section class="graph card-base" class:local={!!center} class:expanded bind:this={panel} aria-label={center?"局部知识图谱":"知识图谱"}>
	<header>
		<span class="mark">{@render icon("map",22)}</span>
		<div class="headline">
			{#if center}<h2>局部图谱</h2>{:else}<h1>知识图谱</h1>{/if}
			<span class="stats" aria-live="polite">{visible.nodes.length} 篇笔记 · {refs} 条引用{showTags?" · "+(visible.edges.length-refs)+" 条同标签关系":""}</span>
		</div>
		{#if center}
			<a class="jump" href={graphUrl+"?focus="+encodeURIComponent(center)} onclick={()=>{if(expanded)leaveFull();}}>全局图谱 {@render icon("go",15)}</a>
		{/if}
		<button class="square motion" aria-label={motion?"暂停节点漂移":"开启节点漂移"} title={motion?"暂停节点漂移":"开启节点漂移"} onclick={()=>motion=!motion}>
			{@render icon(motion?"pause":"play")}
		</button>
		<button class="square" aria-label={expanded?"退出全屏":"全屏查看"} title={expanded?"退出全屏":"全屏查看"} onclick={full}>
			{@render icon(expanded?"close":"expand")}
		</button>
	</header>
	{#if center}
		<div class="layers">
			<span>关联深度</span>
			{#each [1,2,3] as level}
				<button aria-pressed={depth===level} onclick={()=>{depth=level;selected="";}}>{level} 层</button>
			{/each}
		</div>
	{:else}
		<div class="tools">
			<div class="search" onfocusout={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))searchOpen=false;}}>
				{@render icon("search")}
				<input type="search" aria-label="搜索笔记" placeholder="搜索标题、分类或标签" bind:value={query}
					onfocus={()=>searchOpen=true} oninput={()=>searchOpen=true}
					onkeydown={e=>{
						if(e.key==="Enter"&&matches[0])choose(matches[0].id);
						if(e.key==="Escape")searchOpen=false;
					}}/>
				{#if searchOpen}
					<div class="results">
						{#each matches as node}
							<button onmousedown={e=>e.preventDefault()} onclick={()=>choose(node.id)}>
								<i style:background={colors.get(node.category)}></i>
								<span>{node.title}</span><small>{node.category}</small>
							</button>
						{:else}<p>没有匹配的笔记</p>{/each}
					</div>
				{/if}
			</div>
			<button class="toggle" aria-pressed={showTags} onclick={()=>{showTags=!showTags;}}>
				<span class="dash"></span>同标签<span class="wide">连线</span>
			</button>
			<button class="toggle" aria-expanded={filters} class:active={filters||!!tag||hideIsolated||!arrows} onclick={()=>filters=!filters}>
				{@render icon("filter")}筛选
			</button>
		</div>
		{#if filters}
			<div class="filters">
				<select aria-label="按标签筛选" bind:value={tag}>
					<option value="">全部标签</option>
					{#each tags as name}<option value={name}>{name}</option>{/each}
				</select>
				<label><input type="checkbox" bind:checked={hideIsolated}/>隐藏孤立笔记</label>
				<label><input type="checkbox" bind:checked={arrows}/>引用方向</label>
				<button onclick={()=>{clearFilters();arrows=true;}}>重置</button>
			</div>
		{/if}
	{/if}

	<div class="board">
		<canvas bind:this={canvas} aria-label="笔记引用关系图，可使用下方的笔记列表浏览文章"></canvas>
		{#if visible.nodes.length}
			<div class="zoom">
				<button aria-label="放大" title="放大" onclick={()=>renderer?.zoom(1.25)}>{@render icon("plus")}</button>
				<button aria-label="缩小" title="缩小" onclick={()=>renderer?.zoom(.8)}>{@render icon("minus")}</button>
				<button aria-label="重置视图" title="重置视图" onclick={()=>renderer?.fit()}>{@render icon("fit")}</button>
			</div>
		{:else}
			<div class="empty">
				{@render icon("map",30)}
				{#if graph.nodes.length}没有符合条件的笔记<button onclick={clearFilters}>清空筛选</button>
				{:else}还没有公开笔记{/if}
			</div>
		{/if}
	</div>
	{#if !center}
		<div class="legend">
			<button aria-pressed={!category} onclick={()=>category=""}>全部</button>
			{#each groups as [name,count]}
				<button aria-pressed={category===name} onclick={()=>category=category===name?"":name}>
					<i style:background={colors.get(name)}></i>{name} <small>{count}</small>
				</button>
			{/each}
		</div>
	{/if}
	{#if current && neighbors}
		<div class="info" aria-live="polite">
			<div class="info-title">
				<i style:background={colors.get(current.category)}></i>
				<strong>{current.title}</strong>
				<a href={current.url} onclick={()=>{if(expanded)leaveFull();}}>阅读文章 {@render icon("go",15)}</a>
				<button aria-label="取消选择" onclick={()=>selected=""}>{@render icon("close",16)}</button>
			</div>
			{#each [{label:"本文引用",nodes:neighbors.outgoing}, {label:"引用本文",nodes:neighbors.incoming}, {label:"同标签",nodes:neighbors.related}] as pair}
				{#if pair.nodes.length}
					<div class="related"><span>{pair.label}</span>
						{#each pair.nodes as item}
							<button onclick={()=>choose(item.id)}>{item.title}</button>
						{/each}
					</div>
				{/if}
			{/each}
			{#if !neighbors.incoming.length&&!neighbors.outgoing.length}
				<p>当前视图中暂无直接引用</p>
			{/if}
		</div>
	{:else if visible.nodes.length}
		<p class="hint">点选笔记查看关系，双击打开文章</p>
	{/if}
	{#if !center}
		<details>
			<summary>笔记列表 · {visible.nodes.length}</summary>
			<div class="list">
				{#each visible.nodes as node}
					<div><button aria-label={"定位 "+node.title} title="定位" onclick={()=>choose(node.id)}>{@render icon("fit",16)}</button>
					<a href={node.url} onclick={()=>{if(expanded)leaveFull();}}>{node.title}</a></div>
				{/each}
			</div>
		</details>
	{/if}
</section>

<style>
	.graph {
		--ink: #243346;
		--muted: #637386;
		--surface: var(--card-bg);
		--accent: color-mix(in srgb, var(--primary) 75%, #20354b);
		--wash: color-mix(in srgb, var(--primary) 12%, var(--surface));
		--border: var(--line-divider);
		--paper: #f7faff;
		--dot: #c4d1e56e;
		--pad: clamp(12px,3.2cqw,24px);
		container-type:inline-size;
		position:relative;
		width:100%;
		min-width:0;
		color:var(--ink);
		background:var(--surface);
		font-size:.875rem;
		line-height:1.5;
		border-radius:var(--radius-large);
		overflow:hidden;
	}
	:global(.dark) .graph {
		--ink:#e4eaf3;
		--muted:#a8b6c9;
		--paper:#1b2331;
		--dot:#42557775;
		--accent:var(--primary);
	}
	.graph:fullscreen,.graph.expanded {
		position:fixed;
		inset:0;
		display:flex;
		flex-direction:column;
		width:100vw;
		height:100dvh;
		max-height:none;
		max-width:none;
		border:0;
		border-radius:0;
		overflow:auto;
	}
	.expanded>*{flex-shrink:0}
	.expanded .board{flex:1 0 320px;height:auto;}
	header,.tools,.filters,.legend,.layers,.info-title,.related,.list div {
		display:flex;
		align-items:center;
		gap:.6rem;
	}
	header{padding:1.15rem var(--pad) .95rem;gap:.8rem}
	.mark,.square,.zoom button,.info-title button,.list button {
		display:grid;
		place-items:center;
		flex-shrink:0;
		width:2.35rem;
		height:2.35rem;
		border-radius:.75rem;
	}
	.mark{background:var(--wash);color:var(--accent);width:2.65rem;height:2.65rem}
	.headline{display:flex;flex-wrap:wrap;gap:0 .95rem;align-items:baseline;flex:1}
	h1,h2{font-size:1.28rem;font-weight:700;letter-spacing:.02em}
	h2{font-size:1.1rem}
	.stats,.hint,small,.info p,.related span,.layers span{color:var(--muted);font-size:.81rem}
	small{font-variant-numeric:tabular-nums;white-space:nowrap}
	button,summary,select,label,input[type="checkbox"]{cursor:pointer}
	button,.jump,.info-title a{
		display:inline-flex;align-items:center;justify-content:center;
		flex-shrink:0;gap:.4rem;
		border-radius:.65rem;
		transition:background .15s,color .15s;
		color:var(--muted);font-weight:550;
	}
	a:hover,summary:hover,.filters button,.jump,.info-title a {color:var(--accent)}
	button:hover,button.active,button[aria-pressed="true"]{background:var(--wash);color:var(--accent)}
	:focus-visible{outline:2px solid var(--primary);outline-offset:2px}
	.tools,.layers {padding:0 var(--pad) 1rem}
	.search,.toggle,select {
		display:flex;
		align-items:center;
		gap:.5rem;
		height:2.55rem;
		padding:0 .8rem;
		border:1px solid var(--border);
		border-radius:.8rem;
		color:var(--muted);
		background:var(--surface);
	}
	.search{flex:1;min-width:0;position:relative}
	.search:focus-within{border-color:var(--primary)}
	.search input{width:100%;min-width:0;color:var(--ink);outline:none;background:transparent}
	.search input::placeholder{color:var(--muted);opacity:.85}
	.search svg{flex-shrink:0}
	.dash{width:17px;border-top:2px dashed}
	.toggle{gap:.35rem}
	.wide{margin-left:-.35rem}
	.results{
		position:absolute;top:calc(100% + .5rem);left:0;z-index:4;
		width:max(100%,min(310px,89cqw));
		background:var(--surface);color:var(--ink);max-height:15rem;overflow:auto;
		border:1px solid var(--border);border-radius:.875rem;
		padding:.45rem;box-shadow:0 12px 26px #0f234521;
	}
	.results button {width:100%;justify-content:flex-start;padding:.65rem .7rem;gap:.55rem;}
	.results span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink)}
	.results small{margin-left:auto}
	.results p{padding:.8rem}
	.filters,.legend,.layers,.related{flex-wrap:wrap}
	.filters{padding:0 var(--pad) 1rem;gap:1rem;font-size:.85rem}
	.filters label{display:flex;align-items:center;gap:.4rem}
	.filters input{accent-color:var(--accent);width:1rem;height:1rem;}
	select{max-width:100%;height:2.25rem}
	.board{
		position:relative;
		height:clamp(420px,63vh,720px);
		background-color:var(--paper);
		background-image:radial-gradient(circle,var(--dot) .85px,transparent 1px),
			radial-gradient(ellipse at 70% 30%,color-mix(in srgb,var(--primary) 6%,transparent),transparent 72%);
		background-size:19px 19px,100% 100%;
		border-block:1px solid var(--border);
	}
	.local:not(.expanded) .board{height:clamp(230px,32vh,365px)}
	canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab;user-select:none}
	.zoom{
		position:absolute;bottom:.75rem;right:.75rem;
		border:1px solid var(--border);border-radius:.8rem;padding:.18rem;
		background:var(--surface);box-shadow:0 3px 14px #19366512;
	}
	.zoom button{width:2.15rem;height:2.15rem;border-radius:.55rem}
	.empty{position:absolute;inset:0;display:grid;place-items:center;align-content:center;gap:.75rem;color:var(--muted)}
	.empty button{padding:.5rem 1rem;background:var(--wash);color:var(--accent)}
	.legend{padding:.85rem var(--pad) .3rem;gap:.3rem;}
	.legend button,.layers button,.related button{padding:.32rem .65rem;min-height:2rem;font-size:.84rem}
	.layers button{border:1px solid var(--border)}
	i{display:inline-block;flex-shrink:0;width:.63rem;height:.63rem;border-radius:100%}
	.hint{padding:.6rem var(--pad) 1rem}
	.local .hint{padding-block:.85rem}
	.info{margin:.7rem var(--pad) 1rem;background:var(--paper);border-radius:.8rem;padding:.7rem 1rem}
	.info-title strong{font-size:1rem;overflow-wrap:anywhere}
	.info-title a{margin-left:auto}
	.info-title button,.list button{width:1.9rem;height:1.9rem}
	.related{margin-top:.35rem;gap:.3rem}
	.related button{background:var(--surface);max-width:100%;overflow-wrap:anywhere;text-align:left}
	.info p{margin-top:.45rem}
	details{border-top:1px solid var(--border);padding:0 var(--pad)}
	summary{padding:.88rem 0;color:var(--muted);font-weight:550}
	.list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:.5rem;padding-bottom:1rem;}
	.list div{gap:.25rem;overflow-wrap:anywhere;}
	@container(max-width:540px){
		.headline{display:block}
		h1,h2{font-size:1.15rem}
		.stats{font-size:.76rem}
		.tools{flex-wrap:wrap;gap:.5rem}
		.search{flex-basis:100%;height:2.85rem}
		.search input{font-size:16px}
		.toggle{height:2.3rem;flex:1}
		.filters{gap:.8rem}
		.legend{gap:.1rem}
		.legend button{padding:.25rem .48rem}
		.info{padding:.6rem .8rem}
		.info-title{gap:.3rem}
		.mark{width:2.3rem;height:2.3rem}
		.board{height:clamp(385px,58svh,560px)}
		.zoom button{width:2.5rem;height:2.5rem}
		.layers{gap:.4rem}
	}
</style>
