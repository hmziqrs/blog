import { escapeHtml } from "@hmziqrs/brand-core/email";
import { marked } from "marked";

interface ParsedNewsletter {
  title: string;
  subject: string;
  date: string | undefined;
  posts: string[];
  htmlBody: string;
}

function parseFrontmatter(text: string): Omit<ParsedNewsletter, "htmlBody"> {
  const titleMatch = text.match(/title:\s*["'](.+?)["']/);
  const subjectMatch = text.match(/subject:\s*["'](.+?)["']/);
  const dateMatch = text.match(/date:\s*["']?(.+?)["']?(?:\n|$)/);
  const postsMatch = text.match(/posts:\s*\n((?:\s+-\s+.+\n?)+)/);
  const title = titleMatch?.[1] ?? "Newsletter";
  const posts = postsMatch?.[1] ? [...postsMatch[1].matchAll(/-\s+"?([^"\n]+)"?/g)].map((m) => m[1]?.trim() ?? "") : [];
  return {
    title,
    subject: subjectMatch?.[1] ?? title,
    date: dateMatch?.[1]?.trim(),
    posts,
  };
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
  const fmMatch = source.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) return null;

  const frontmatter = parseFrontmatter(fmMatch[1] ?? "");
  const body = source.slice(fmMatch[0].length).trim();
  const htmlBody = (marked.parse(body) as string) + renderFeaturedPosts(frontmatter.posts, siteUrl);

  return { ...frontmatter, htmlBody };
}
