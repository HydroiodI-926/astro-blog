import type { ArticleRelation } from "./types";

function key(edge: ArticleRelation) {
	return JSON.stringify([
		edge.sourceId,
		edge.targetId,
		edge.type,
		edge.anchor,
		edge.alias,
	]);
}

// One bounded pass over real edges. Cycles never cause recursive traversal.
export class RelationIndex {
	private readonly outgoing = new Map<string, ArticleRelation[]>();
	private readonly incoming = new Map<string, ArticleRelation[]>();
	private readonly edges: ArticleRelation[];

	constructor(links: ArticleRelation[]) {
		const unique = new Map(links.map((link) => [key(link), link]));
		this.edges = [...unique.entries()]
			.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
			.map(([, edge]) => edge);
		for (const edge of this.edges) {
			if (!this.outgoing.has(edge.sourceId))
				this.outgoing.set(edge.sourceId, []);
			if (!this.incoming.has(edge.targetId))
				this.incoming.set(edge.targetId, []);
			this.outgoing.get(edge.sourceId)?.push(edge);
			this.incoming.get(edge.targetId)?.push(edge);
		}
	}

	getOutgoing(id: string): readonly ArticleRelation[] {
		return this.outgoing.get(id) ?? [];
	}

	getBacklinks(id: string): readonly ArticleRelation[] {
		return this.incoming.get(id) ?? [];
	}

	getAllRelations(): readonly ArticleRelation[] {
		return this.edges;
	}

	getNeighbors(id: string): string[] {
		return [
			...new Set([
				...this.getOutgoing(id).map((edge) => edge.targetId),
				...this.getBacklinks(id).map((edge) => edge.sourceId),
			]),
		].sort();
	}
}
