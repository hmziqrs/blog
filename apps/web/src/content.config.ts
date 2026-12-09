import { defineCollection } from "astro:content";
import { z } from "zod";
import { glob } from "astro/loaders";
import path from "node:path";
import { resolveContentRoot } from "./utils/content-dir";

const contentRoot = resolveContentRoot();
const postsDir = path.join(contentRoot, "posts");

const posts = defineCollection({
  loader: glob({ pattern: "**/*.md", base: postsDir }),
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
