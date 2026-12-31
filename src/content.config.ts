import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { postsLoader } from "./utils/article-relations/posts-loader";

const postsCollection = defineCollection({
	loader: postsLoader,
	schema: z.object({
		title: z.string(),
		published: z.date(),
		updated: z.date().optional(),
		draft: z.boolean().optional().default(false),
		private: z.boolean().optional().default(false),
		description: z.string().optional().default(""),
		image: z.string().optional().default(""),
		tags: z.array(z.string()).optional().default([]),
		category: z.string().optional().nullable().default(""),
		lang: z.string().optional().default(""),
		pinned: z.boolean().optional().default(false),
		comment: z.boolean().optional().default(true),
		priority: z.number().optional(),
		author: z.string().optional().default(""),
		sourceLink: z.string().optional().default(""),
		licenseName: z.string().optional().default(""),
		licenseUrl: z.string().optional().default(""),

		/* Page encryption fields */
		encrypted: z.boolean().optional().default(false),
		password: z.string().optional().default(""),
		passwordHint: z.string().optional().default(""),
		hideHomeContent: z.boolean().optional(),

		/* Posts alias */
		alias: z.string().optional(),
		// Obsidian names are lookup keys, independent of Mizuki's URL alias.
		aliases: z.union([z.string(), z.array(z.string())])
			.transform((value) => typeof value === "string" ? [value] : value)
			.default([]),

		/* Custom permalink - 自定义固定链接，优先级高于 alias */
		permalink: z.string().optional(),

		/* For internal use */
		prevTitle: z.string().default(""),
		prevSlug: z.string().default(""),
		nextTitle: z.string().default(""),
		nextSlug: z.string().default(""),
	}),
});
const specCollection = defineCollection({
	loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/spec" }),
	schema: z.object({}),
});
const text = z.string().trim().min(1);
const cubeFields = {
	cube: text,
	method: text,
	category: text,
	published: z.coerce.date(),
	tags: z.array(text).default([]),
};

export const collections = {
	cubeAlgorithms: defineCollection({
		loader: glob({
			base: "./src/content/cube/algorithms",
			pattern: "**/*.{yaml,yml}",
			generateId: ({ entry }) => entry,
		}),
		schema: ({ image }) =>
			z.object({
				...cubeFields,
				id: text.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
				name: text,
				image: image().optional(),
				recognition: text.optional(),
				tips: text.optional(),
				algorithms: z
					.array(
						z.object({
							formula: text,
							recommended: z.boolean().optional(),
							note: text.optional(),
						}),
					)
					.min(1)
					.refine(
						(items) => items.filter((item) => item.recommended).length <= 1,
						"最多只能推荐一套公式",
					),
			}),
	}),
	cubeTutorials: defineCollection({
		loader: glob({ base: "./src/content/cube/tutorials", pattern: "**/*.md" }),
		schema: ({ image }) =>
			z.object({
				...cubeFields,
				title: text,
				difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
				cover: image().optional(),
			}),
	}),
	posts: postsCollection,
	spec: specCollection,
};
