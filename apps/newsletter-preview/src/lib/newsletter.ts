import { routes, siteConfig } from "@blog/site/config";
import { parseNewsletter } from "@blog/site/newsletter";
import { renderNewsletterEmail } from "@blog/site/newsletter-email";

export interface NewsletterIssue {
  slug: string;
  title: string;
  subject: string;
  date: string;
  htmlBody: string;
  rawBody: string;
}

export function parseNewsletterIssue(slug: string, content: string): NewsletterIssue | null {
  const parsed = parseNewsletter(content, siteConfig.siteUrl);
  if (!parsed) return null;

  return {
    slug,
    title: parsed.title,
    subject: parsed.subject,
    date: parsed.date ?? "",
    htmlBody: renderNewsletterEmail({
      subject: parsed.subject,
      siteUrl: siteConfig.siteUrl,
      unsubscribeUrl: new URL(`${routes.newsletter}unsubscribe`, siteConfig.publicSiteUrl).toString(),
      bodyHtml: parsed.htmlBody,
    }),
    rawBody: parsed.htmlBody,
  };
}
