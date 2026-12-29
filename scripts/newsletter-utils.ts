import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { siteConfig } from "@blog/site/config";
import { parseNewsletter } from "@blog/site/newsletter";
import { queryD1 } from "./d1.ts";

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
