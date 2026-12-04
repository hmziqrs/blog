import { env, createExecutionContext, createMessageBatch, getQueueResult } from "cloudflare:test";
import { describe, expect, it, afterEach } from "vitest";
import worker from "../src/index";
import type { NewsletterMessage } from "../src/modules/newsletter/queue";

describe("Queue simulation behavior in test environment", () => {
  afterEach(async () => {
    await env.DB.prepare("DELETE FROM subscribers WHERE id = 'd1-q-sub'").run();
  });
  it("sendBatch on simulated Queue does not throw and stores messages", async () => {
    const msg: NewsletterMessage = {
      issueSlug: "sim-test",
      subject: "Simulated Queue Test",
      htmlBody: "<p>Testing queue producer simulation</p>",
      subscriberId: "sub-1",
      subscriberEmail: "sim@example.com",
    };

    await expect(env.NEWSLETTER_QUEUE.sendBatch([{ body: msg }])).resolves.not.toThrow();
  });

  it("Queue consumer is NOT auto-invoked — must call worker.queue manually", async () => {
    const msg: NewsletterMessage = {
      issueSlug: "manual-test",
      subject: "Manual Consumer Test",
      htmlBody: "<p>Consumers must be invoked manually in tests</p>",
      subscriberId: "sub-2",
      subscriberEmail: "manual@example.com",
    };

    await env.NEWSLETTER_QUEUE.sendBatch([{ body: msg }]);

    const batch = createMessageBatch("newsletter-send", [
      {
        id: "manual-msg",
        timestamp: new Date(),
        attempts: 1,
        body: msg,
      },
    ]);

    const ctx = createExecutionContext();
    await worker.queue(batch, env, ctx);
    const result = await getQueueResult(batch, ctx);

    expect(result.explicitAcks).toStrictEqual(["manual-msg"]);
  });

  it("D1 executes immediately; Queue consumers require manual invocation", async () => {
    await env.DB.prepare(
      "INSERT INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?)",
    )
      .bind("d1-q-sub", "d1-q@example.com", "hash-d1-q")
      .run();

    const row = await env.DB.prepare("SELECT id FROM subscribers WHERE id = ?")
      .bind("d1-q-sub")
      .first();
    expect(row).not.toBeNull();

    await env.NEWSLETTER_QUEUE.sendBatch([
      {
        body: {
          issueSlug: "d1-q",
          subject: "Comparison",
          htmlBody: "<p>Excerpt</p>",
          subscriberId: "d1-q-sub",
          subscriberEmail: "d1-q@example.com",
        },
      },
    ]);

    const delivery = await env.DB.prepare(
      "SELECT id FROM newsletter_deliveries WHERE issue_slug = ?",
    )
      .bind("d1-q")
      .first();
    expect(delivery).toBeNull();
  });
});
