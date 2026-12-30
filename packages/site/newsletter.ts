import { escapeHtml } from "@hmziqrs/brand-core/email";
import { marked } from "marked";

interface ParsedNewsletter {
  title: string;
  subject: string;
  date: string | undefined;
  posts: string[];
  htmlBody: string;
}

function parseScalar(raw: string): string {
  const doubleQuoted = raw.match(/^"(?:\\.|[^"\\])*"/)?.[0];
  if (doubleQuoted) return (JSON.parse(doubleQuoted) as string).trim();
  const singleQuoted = raw.match(/^'((?:''|[^'])*)'/)?.[1];
  if (singleQuoted !== undefined) return singleQuoted.replaceAll("''", "'").trim();
  return raw.replace(/\s+#.*$/, "").trim();
}

function parseField(text: string, name: string): string | undefined {
  const raw = text.match(new RegExp(`^${name}:[ \\t]+(.*)$`, "m"))?.[1];
  const value = raw === undefined ? "" : parseScalar(raw);
  return value === "" ? undefined : value;
}

function parseFrontmatter(text: string): Omit<ParsedNewsletter, "htmlBody"> {
  const postLines = text.match(/^posts:[ \t]*\n((?:[ \t]*-[ \t]+.+(?:\n|$))+)/m)?.[1] ?? "";
  const title = parseField(text, "title") ?? "Newsletter";
  return {
    title,
    subject: parseField(text, "subject") ?? title,
    date: parseField(text, "date"),
    posts: [...postLines.matchAll(/^[ \t]*-[ \t]+(.+)$/gm)].map((line) => parseScalar(line[1] ?? "")),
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
