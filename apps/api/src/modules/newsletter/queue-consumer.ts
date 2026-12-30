import { renderNewsletterEmail } from "@blog/site/newsletter-email";
import type { Bindings } from "#src/env";
import type { NewsletterMessage } from "./queue";
import { sendMail } from "#src/lib/mailer";
import { deriveUnsubscribeToken } from "#src/lib/tokens";

function generateHTML(message: NewsletterMessage, unsubscribeToken: string, siteUrl: string): string {
  return renderNewsletterEmail({
    subject: message.subject,
    siteUrl,
    unsubscribeUrl: `${siteUrl}/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`,
    bodyHtml: message.htmlBody,
  });
}

async function recordDelivery({ issueSlug, subscriberId }: NewsletterMessage, env: Bindings): Promise<void> {
  try {
    await env.DB.prepare(
      "INSERT OR IGNORE INTO newsletter_deliveries (issue_slug, subscriber_id, status, sent_at) VALUES (?, ?, 'sent', datetime('now'))",
    )
      .bind(issueSlug, subscriberId)
      .run();
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "unknown";
    console.error(`Could not record the delivery of issue ${issueSlug} to subscriber ${subscriberId}: ${errorMsg}`);
  }
}

export async function handleQueueBatch(batch: MessageBatch<NewsletterMessage>, env: Bindings): Promise<void> {
  for (const msg of batch.messages) {
    try {
      const sub = await env.DB.prepare("SELECT id FROM subscribers WHERE id = ? AND status = 'active'")
        .bind(msg.body.subscriberId)
        .first<{ id: string }>();

      if (!sub) {
        msg.ack();
        continue;
      }

      const blacklisted = await env.DB.prepare("SELECT 1 FROM blacklist WHERE email = ?")
        .bind(msg.body.subscriberEmail)
        .first();

      if (blacklisted) {
        msg.ack();
        continue;
      }

      const alreadySent = await env.DB.prepare(
        "SELECT 1 FROM newsletter_deliveries WHERE issue_slug = ? AND subscriber_id = ? AND status = 'sent'",
      )
        .bind(msg.body.issueSlug, msg.body.subscriberId)
        .first();

      if (alreadySent) {
        msg.ack();
        continue;
      }

      const token = await deriveUnsubscribeToken(env.NEWSLETTER_SEND_SECRET, msg.body.subscriberId);

      const html = generateHTML(msg.body, token, env.SITE_URL);
      await sendMail(env.SEND_EMAIL, {
        from: env.EMAIL_FROM_ADDRESS,
        to: msg.body.subscriberEmail,
        subject: msg.body.subject,
        html,
      });

      msg.ack();
      await recordDelivery(msg.body, env);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "unknown";
      console.error(
        `Queue delivery failed for subscriber ${msg.body.subscriberId} issue ${msg.body.issueSlug} (attempt ${msg.attempts}): ${errorMsg}`,
      );
      msg.retry();
    }
  }
}
