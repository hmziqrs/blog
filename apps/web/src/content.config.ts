import { defineCollection } from "astro:content";
import { z } from "zod";
import { glob } from "astro/loaders";
import path from "node:path";
import { fileURLToPath } from "node:url";

const monorepoRoot = path.resolve(fileURLToPath(import.meta.url), "../../../../");

const defaultContentDir = import.meta.env.DEV ? "content-staging" : "content";
const envContentDir = process.env.CONTENT_DIR;
const contentRoot = envContentDir
  ? path.isAbsolute(envContentDir)
    ? envContentDir
    : path.join(monorepoRoot, envContentDir)
  : path.join(monorepoRoot, defaultContentDir);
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

const changelogsDir = path.join(monorepoRoot, "changelog");

const changelogs = defineCollection({
  loader: glob({ pattern: "v*.md", base: changelogsDir }),
  schema: () =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      version: z.string().optional(),
      added: z.array(z.string()).optional(),
      changed: z.array(z.string()).optional(),
      deprecated: z.array(z.string()).optional(),
      removed: z.array(z.string()).optional(),
      fixed: z.array(z.string()).optional(),
      security: z.array(z.string()).optional(),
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

export const collections = { posts, changelogs, newsletters };
