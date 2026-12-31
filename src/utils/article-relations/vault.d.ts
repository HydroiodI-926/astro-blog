export declare function postId(path: string, data?: { slug?: unknown }): string;
export declare const imageExtension: RegExp;
export declare function isNotePath(target: string): boolean;
export declare function isPublicArticle(data: {
	draft?: boolean;
	private?: boolean;
	encrypted?: boolean;
	password?: string;
	hideHomeContent?: boolean;
}): boolean;
export declare function scanVault(root: string): {
	images: string[];
	posts: string[];
};
