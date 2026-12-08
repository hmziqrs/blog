import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { marked } from "marked";
import { siteConfig } from "../site.config.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, "..");
export const NEWSLETTERS_DIR = path.join(REPO_ROOT, "content", "newsletters");

export interface NewsletterIssue {
  slug: string;
  title: string;
  subject: string;
  date: Date;
  posts: string[];
  htmlBody: string;
}

type NewsletterFrontmatter = { title: string; subject: string; date: Date; posts: string[] };

function parseFrontmatter(text: string): NewsletterFrontmatter {
  const titleMatch = text.match(/title:\s*["'](.+?)["']/);
  const subjectMatch = text.match(/subject:\s*["'](.+?)["']/);
  const dateMatch = text.match(/date:\s*["']?(.+?)["']?(?:\n|$)/);
  const postsMatch = text.match(/posts:\s*\n((?:\s+-\s+.+\n?)+)/);
  const title = titleMatch?.[1] ?? "Newsletter";
  const posts = postsMatch?.[1]
    ? [...postsMatch[1].matchAll(/-\s+"?([^"\n]+)"?/g)].map((m) => m[1]?.trim() ?? "")
    : [];
  return {
    title,
    subject: subjectMatch?.[1] ?? title,
    date: dateMatch?.[1] ? new Date(dateMatch[1].trim()) : new Date(),
    posts,
  };
}

function defaultSiteUrl(): string {
  const fromEnv = process.env.SITE_URL?.trim();
  return fromEnv === undefined || fromEnv === "" ? siteConfig.siteUrl : fromEnv;
}

export function parseNewsletterIssue(
  slug: string,
  dir = NEWSLETTERS_DIR,
  siteUrl = defaultSiteUrl(),
): NewsletterIssue | null {
  const filePath = path.join(dir, `${slug}.md`);
  if (!fs.existsSync(filePath)) return null;

  const content = fs.readFileSync(filePath, "utf-8");
  const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) return null;

  const fm = parseFrontmatter(fmMatch[1] ?? "");

  const body = content.slice(fmMatch[0].length).trim();
  let htmlBody = marked.parse(body) as string;

  if (fm.posts.length > 0) {
    const baseUrl = siteUrl.replace(/\/+$/, "");
    const links = fm.posts
      .map((p) => `<li><a href="${escapeAttr(`${baseUrl}/posts/${p}`)}">${escapeHTML(p)}</a></li>`)
      .join("");
    htmlBody += `\n<h3>Featured Posts</h3>\n<ul>${links}</ul>`;
  }

  return {
    slug,
    ...fm,
    htmlBody,
  };
}

export async function queryD1<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID ?? "";
  const CLOUDFLARE_API_TOKEN = process.env.CLOUDFLARE_API_TOKEN ?? "";
  const D1_DATABASE_ID = process.env.D1_DATABASE_ID ?? "";

  if (!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_API_TOKEN || !D1_DATABASE_ID) {
    throw new Error("Set CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, D1_DATABASE_ID");
  }

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/d1/database/${D1_DATABASE_ID}/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CLOUDFLARE_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sql, params }),
    },
  );

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`D1 query failed (${response.status}): ${response.statusText} — ${body}`);
  }

  const data = (await response.json()) as {
    success: boolean;
    errors: Array<{ message: string }>;
    result: Array<{ results: T[] }>;
  };
  if (!data.success) throw new Error(`D1 error: ${data.errors[0]?.message ?? "unknown"}`);

  const result = data.result[0];
  if (!result) throw new Error("D1 query returned no result set");
  return result.results;
}

export function listNewsletterIssues(dir = NEWSLETTERS_DIR, siteUrl?: string): NewsletterIssue[] {
  if (!fs.existsSync(dir)) return [];

  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
  const issues: NewsletterIssue[] = [];

  for (const file of files) {
    const slug = file.replace(/\.md$/, "");
    const issue = parseNewsletterIssue(slug, dir, siteUrl);
    if (issue) issues.push(issue);
  }

  issues.sort((a, b) => a.date.getTime() - b.date.getTime());
  return issues;
}

export async function getSentSlugs(): Promise<string[]> {
  const rows = await queryD1<{ issue_slug: string }>("SELECT issue_slug FROM newsletter_sent");
  return rows.map((r) => r.issue_slug);
}

function escapeHTML(raw: string): string {
  return raw.replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] ?? ch,
  );
}

export function escapeAttr(raw: string): string {
  return raw.replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] ?? ch,
  );
}
