import { escapeHtml, renderEmailShell } from "@hmziqrs/brand-core/email";
import { marked } from "marked";
import { routes, siteConfig } from "../../../../site.config.ts";

export interface NewsletterIssue {
  slug: string;
  title: string;
  subject: string;
  date: string;
  htmlBody: string;
  rawBody: string;
}

function generateEmailHTML(subject: string, htmlBody: string): string {
  return renderEmailShell({
    subject,
    siteName: "blog",
    siteUrl: siteConfig.siteUrl,
    unsubscribeUrl: new URL(`${routes.newsletter}unsubscribe`, siteConfig.publicSiteUrl).toString(),
    bodyHtml: htmlBody,
    strings: {
      reason: (siteName) => `You're receiving this because you subscribed to ${siteName}.`,
      unsubscribe: "Unsubscribe",
    },
  });
}

export function parseNewsletterIssue(slug: string, content: string): NewsletterIssue {
  const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);

  let title = "Newsletter";
  let subject: string | undefined;
  let date = "";
  let posts: string[] = [];

  if (fmMatch?.[1]) {
    const fm = fmMatch[1];
    const titleMatch = fm.match(/title:\s*["'](.+?)["']/);
    const subjectMatch = fm.match(/subject:\s*["'](.+?)["']/);
    const dateMatch = fm.match(/date:\s*["']?(.+?)["']?(?:\n|$)/);
    const postsMatch = fm.match(/posts:\s*\n((?:\s+-\s+.+\n?)+)/);

    if (titleMatch?.[1]) title = titleMatch[1];
    if (subjectMatch?.[1]) subject = subjectMatch[1];
    if (dateMatch?.[1]) date = dateMatch[1].trim();
    if (postsMatch?.[1]) {
      posts = [...postsMatch[1].matchAll(/-\s+"?([^"\n]+)"?/g)].map((m) => m[1]?.trim() ?? "");
    }
  }

  const resolvedSubject = subject ?? title;
  const body = fmMatch ? content.slice(fmMatch[0].length).trim() : content.trim();
  let renderedBody = marked.parse(body) as string;

  if (posts.length > 0) {
    const links = posts
      .map((p) => {
        const postUrl = new URL(routes.post(p), siteConfig.publicSiteUrl).toString();
        return `<li><a href="${escapeHtml(postUrl)}">${escapeHtml(p)}</a></li>`;
      })
      .join("");
    renderedBody += `\n<h3>Featured Posts</h3>\n<ul>${links}</ul>`;
  }

  return {
    slug,
    title,
    subject: resolvedSubject,
    date,
    htmlBody: generateEmailHTML(resolvedSubject, renderedBody),
    rawBody: renderedBody,
  };
}
