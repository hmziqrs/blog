import { renderEmailShell } from "@hmziqrs/brand-core/email";

interface NewsletterEmail {
  subject: string;
  siteUrl: string;
  unsubscribeUrl: string;
  bodyHtml: string;
}

export function renderNewsletterEmail(email: NewsletterEmail): string {
  return renderEmailShell({
    ...email,
    siteName: "blog",
    strings: {
      reason: (siteName) => `You're receiving this because you subscribed to ${siteName}.`,
      unsubscribe: "Unsubscribe",
    },
  });
}
