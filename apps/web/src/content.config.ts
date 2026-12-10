import { defineCollection } from "astro:content";
import { z } from "zod";
import { glob, type Loader } from "astro/loaders";
import path from "node:path";
import { resolveContentRoot } from "./utils/content-dir";

const contentRoot = resolveContentRoot();
const postsDir = path.join(contentRoot, "posts");

const postsGlob = glob({ pattern: "**/*.md", base: postsDir });

// why: a draft left in the store still has its images emitted into dist/_astro, so production builds drop drafts here.
const postsLoader: Loader = {
  ...postsGlob,
  load: async (context) => {
    await postsGlob.load(context);
    if (!import.meta.env.PROD) return;
    for (const entry of context.store.values()) {
      if (entry.data.draft === true) context.store.delete(entry.id);
    }
  },
};

const posts = defineCollection({
  loader: postsLoader,
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      category: z.string().trim().min(1),
      tags: z.array(z.string()),
      draft: z.boolean().default(false),
      cover: z.union([image(), z.string()]).optional(),
      cover_alt: z.string().trim().min(1).optional(),
      /** The cover is a line drawing made for dark pages: it inverts on light ones. */
      cover_line_art: z.boolean().default(false),
    }),
});

const newslettersDir = path.join(contentRoot, "newsletters");

const newsletters = defineCollection({
  loader: glob({ pattern: "**/*.md", base: newslettersDir }),
  schema: () =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      description: z.string().optional(),
    }),
});

export const collections = { posts, newsletters };
