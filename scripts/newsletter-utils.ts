import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { siteConfig } from "@blog/site/config";
import { parseNewsletter } from "@blog/site/newsletter";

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

  const parsed = parseNewsletter(fs.readFileSync(filePath, "utf-8"), siteUrl);
  if (!parsed) return null;

  return {
    slug,
    ...parsed,
    date: parsed.date === undefined ? new Date() : new Date(parsed.date),
  };
}

export async function queryD1<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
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
