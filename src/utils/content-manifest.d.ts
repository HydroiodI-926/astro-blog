import type {
	ContentManifestSet,
	ContentManifestSource,
} from "../types/content-manifest";

export declare const CONTENT_MANIFEST_SCHEMA_VERSION: 1;
export declare const CONTENT_MANIFEST_LATEST_LIMIT: 50;
export declare function buildContentManifest(options?: {
	projectRoot?: string;
	postsDir?: string;
	now?: string | number | Date;
	source?: Partial<ContentManifestSource> & { sourceRoot?: string };
}): ContentManifestSet;
export declare function writeContentManifest(
	manifest: ContentManifestSet,
	outputDir: string,
): void;
