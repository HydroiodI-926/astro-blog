export interface ArticleRelation {
	sourceId: string;
	targetId: string;
	type: "wikilink" | "markdown";
	anchor?: string;
	alias?: string;
}

// Only local, JSON-serializable facts are stored in Astro's per-file cache.
export interface LinkReference {
	type: ArticleRelation["type"];
	target: string;
	anchor?: string;
	alias?: string;
	line: number;
	column: number;
	rewrite?: boolean;
	heading?: string;
}

export interface ArticleRecord {
	id: string;
	path: string;
	title: string;
	aliases: string[];
	url: string;
	routes: string[];
	slugs?: string[];
	headings: { text: string; slug: string }[];
}

export interface ArticleSummary {
	id: string;
	title: string;
	url: string;
}

export type Resolution =
	| {
			status: "resolved";
			article: ArticleRecord;
			anchor?: string;
			search?: string;
	  }
	| { status: "ambiguous"; candidates: string[] }
	| { status: "missing" | "missing-heading" | "ambiguous-heading" | "hidden" };

export interface WikiRender {
	href?: string;
	redact?: boolean;
	unresolved?: boolean;
}
