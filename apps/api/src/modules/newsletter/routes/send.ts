import { Hono } from "hono";
import type { Context } from "hono";
import { z } from "zod";
import type { Bindings } from "#src/env";
import { isJsonRequest } from "#src/lib/http";
import type { NewsletterMessage } from "#src/modules/newsletter/queue";

export const sendSchema = z.object({
  slug: z
    .string()
    .min(1, "Missing slug, subject, or htmlBody")
    .max(256, "Field too long")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format"),
  subject: z.string().min(1, "Missing slug, subject, or htmlBody").max(256, "Field too long"),
  htmlBody: z.string().min(1, "Missing slug, subject, or htmlBody").max(100_000, "Field too long"),
  force: z.boolean().optional(),
});

type SendContext = Context<{ Bindings: Bindings }>;
type SendBody = z.infer<typeof sendSchema>;

export async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(new Uint8Array(hashA), new Uint8Array(hashB));
}

async function queueCampaign(c: SendContext, body: SendBody): Promise<Response> {
  const subscribers = await c.env.DB.prepare(
    "SELECT id, email FROM subscribers WHERE status = 'active' AND NOT EXISTS (SELECT 1 FROM blacklist WHERE blacklist.email = subscribers.email)",
  ).all<{ id: string; email: string }>();

  const rows = subscribers.results ?? [];

  const messages: MessageSendRequest<NewsletterMessage>[] = rows.map((sub) => ({
    body: {
      issueSlug: body.slug,
      subject: body.subject,
      htmlBody: body.htmlBody,
      subscriberId: sub.id,
      subscriberEmail: sub.email,
    },
  }));

  const SEND_BATCH_CHUNK = 100;
  for (let i = 0; i < messages.length; i += SEND_BATCH_CHUNK) {
    await c.env.NEWSLETTER_QUEUE.sendBatch(messages.slice(i, i + SEND_BATCH_CHUNK));
  }

  return c.json({ queued: messages.length }, 200);
}

async function rollbackCampaign(c: SendContext, slug: string): Promise<void> {
  try {
    await c.env.DB.prepare("DELETE FROM newsletter_sent WHERE issue_slug = ?").bind(slug).run();
  } catch (rollbackError) {
    console.error("Newsletter rollback error:", rollbackError instanceof Error ? rollbackError.message : "unknown");
  }
}

const app = new Hono<{ Bindings: Bindings }>();

app.post("/", async (c) => {
  if (!c.env.NEWSLETTER_SEND_SECRET) {
    return c.json({ error: "Newsletter send not configured" }, 503);
  }

  const secret = c.req.header("X-Send-Secret");
  if (!secret || !(await timingSafeEqual(secret, c.env.NEWSLETTER_SEND_SECRET))) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  if (!isJsonRequest(c.req.header("Content-Type") ?? null)) {
    return c.json({ error: "Content-Type must be application/json" }, 415);
  }

  let rawBody: unknown;
  try {
    rawBody = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  try {
    const body = sendSchema.parse(rawBody);

    if (body.force) {
      await c.env.DB.prepare("DELETE FROM newsletter_sent WHERE issue_slug = ?").bind(body.slug).run();
    }

    const insertResult = await c.env.DB.prepare(
      "INSERT INTO newsletter_sent (issue_slug) VALUES (?) ON CONFLICT (issue_slug) DO NOTHING",
    )
      .bind(body.slug)
      .run();

    if (insertResult.meta.changes === 0) {
      return c.json({ message: "Already sent" }, 200);
    }

    try {
      return await queueCampaign(c, body);
    } catch (sendError) {
      await rollbackCampaign(c, body.slug);
      throw sendError;
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({ error: error.issues[0]?.message ?? "Validation error" }, 400);
    }
    console.error("Newsletter send error:", error instanceof Error ? error.message : "unknown");
    return c.json({ error: "Internal server error" }, 500);
  }
});

export default app;
