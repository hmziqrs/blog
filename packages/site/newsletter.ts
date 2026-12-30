import { escapeHtml } from "@hmziqrs/brand-core/email";
import { marked } from "marked";
import { parse as parseYaml } from "yaml";
import { z } from "zod";

interface ParsedNewsletter {
  title: string;
  subject: string;
  date: string | undefined;
  posts: string[];
  htmlBody: string;
}

const frontmatterSchema = z.object({
  title: z.string().trim().min(1),
  subject: z.string().trim().min(1).optional(),
  date: z.string().trim().optional(),
  posts: z.array(z.string()).default([]),
});

function parseFrontmatter(text: string): Omit<ParsedNewsletter, "htmlBody"> {
  const { title, subject = title, date, posts } = frontmatterSchema.parse(parseYaml(text));
  return { title, subject, date: date === "" ? undefined : date, posts };
}

function renderFeaturedPosts(posts: string[], siteUrl: string): string {
  if (posts.length === 0) return "";
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const links = posts
    .map((p) => `<li><a href="${escapeHtml(`${baseUrl}/posts/${p}`)}">${escapeHtml(p)}</a></li>`)
    .join("");
  return `\n<h3>Featured Posts</h3>\n<ul>${links}</ul>`;
}

export function parseNewsletter(source: string, siteUrl: string): ParsedNewsletter | null {
  const fmMatch = source.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) return null;

  const frontmatter = parseFrontmatter(fmMatch[1] ?? "");
  const body = source.slice(fmMatch[0].length).trim();
  const htmlBody = (marked.parse(body) as string) + renderFeaturedPosts(frontmatter.posts, siteUrl);

  return { ...frontmatter, htmlBody };
}
