import { getCollection, type CollectionEntry } from "astro:content";
import { getPostUpdatedAt } from "./post-git-activity";

export async function cubeEntries() {
	const formulas = await getCollection("cubeAlgorithms");
	const tutorials = await getCollection("cubeTutorials");
	const seen = new Map<string, string>();
	for (const entry of formulas) {
		const id = entry.data.id;
		if (seen.has(id))
			throw new Error(`重复公式 ID ${id}: ${seen.get(id)} / ${entry.filePath}`);
		seen.set(id, entry.filePath ?? entry.id);
	}
	return [...formulas, ...tutorials].sort(
		(a, b) => b.data.published.getTime() - a.data.published.getTime(),
	);
}
export type CubeEntry =
	| CollectionEntry<"cubeAlgorithms">
	| CollectionEntry<"cubeTutorials">;
export function summary(entry: CubeEntry) {
	const { cube, method, category, tags } = entry.data;
	const formula = entry.collection === "cubeAlgorithms";
	return {
		cube,
		method,
		category,
		tags,
		title: formula ? entry.data.name : entry.data.title,
		kind: formula ? "公式" : "教程",
		path: formula ? "algorithms/" + entry.data.id : "tutorials/" + entry.id,
		picture: formula ? entry.data.image : entry.data.cover,
		preview: formula
			? (
					entry.data.algorithms.find((item) => item.recommended) ??
					entry.data.algorithms[0]
				).formula
			: entry.body?.trim().split("\n")[0].slice(0, 90),
	};
}
export function cubeDates(entry: CubeEntry) {
	const publishedAt = entry.data.published;
	const updated = getPostUpdatedAt({ publishedAt, filePath: entry.filePath });
	const format = new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Shanghai",
	});
	return {
		published: format.format(publishedAt),
		updated: updated ? format.format(new Date(updated)) : null,
	};
}
