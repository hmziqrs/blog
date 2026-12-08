import { env, createExecutionContext, createMessageBatch, getQueueResult } from "cloudflare:test";
import { describe, expect, it, beforeAll, afterEach } from "vitest";
import app from "../src/app";
import worker from "../src/index";
import type { NewsletterMessage } from "../src/modules/newsletter/queue";
import type { MessageSendRequest } from "@cloudflare/workers-types";

const ctx = createExecutionContext();
type NewsletterQueueMessage = MessageSendRequest<NewsletterMessage>;

describe("Newsletter end-to-end", () => {
  beforeAll(async () => {
    await env.DB.prepare(
      "INSERT OR IGNORE INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?)",
    )
      .bind("e2e-sub", "e2e@example.com", "hash-e2e")
      .run();
  });

  afterEach(async () => {
    await env.DB.prepare("DELETE FROM newsletter_sent").run();
    await env.DB.prepare("DELETE FROM newsletter_deliveries").run();
  });

  it("send endpoint enqueues and queue consumer records delivery", async () => {
    const capturedBatch: { body: NewsletterMessage }[] = [];
    const originalSendBatch = Reflect.get<typeof env.NEWSLETTER_QUEUE.sendBatch>(
      env.NEWSLETTER_QUEUE,
      "sendBatch",
    );
    env.NEWSLETTER_QUEUE.sendBatch = (...args) => {
      const [messages] = args;
      capturedBatch.push(...messages);
      return Promise.resolve({ metadata: { metrics: { backlogCount: 0, backlogBytes: 0 } } });
    };

    try {
      const sendRes = await app.fetch(
        new Request("http://localhost/api/newsletter/send", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-send-secret": "local-dev-secret",
          },
          body: JSON.stringify({
            slug: "e2e-post",
            subject: "E2E Test Post",
            htmlBody: "<p>End-to-end newsletter flow</p>",
          }),
        }),
        env,
        ctx,
      );
      expect(sendRes.status).toBe(200);
      const sendBody = await sendRes.json<{ queued: number }>();
      expect(sendBody.queued).toBe(1);

      expect(capturedBatch.length).toBe(1);
      const msg = capturedBatch[0]?.body;
      if (!msg) throw new Error("No captured message");
      expect(msg.issueSlug).toBe("e2e-post");
      expect(msg.subject).toBe("E2E Test Post");
      expect(msg.htmlBody).toBe("<p>End-to-end newsletter flow</p>");
      expect(msg.subscriberId).toBe("e2e-sub");
      expect(msg.subscriberEmail).toBe("e2e@example.com");

      const queueBatch = createMessageBatch("newsletter-send", [
        {
          id: "e2e-msg",
          timestamp: new Date(),
          attempts: 1,
          body: msg,
        },
      ]);

      const queueCtx = createExecutionContext();
      await worker.queue(queueBatch, env, queueCtx);
      const result = await getQueueResult(queueBatch, queueCtx);

      expect(result.explicitAcks).toStrictEqual(["e2e-msg"]);
      expect(result.retryMessages).toStrictEqual([]);

      const delivery = await env.DB.prepare(
        "SELECT status FROM newsletter_deliveries WHERE issue_slug = ? AND subscriber_id = ?",
      )
        .bind("e2e-post", "e2e-sub")
        .first<{ status: string }>();

      expect(delivery).not.toBeNull();
      expect(delivery?.status).toBe("sent");
    } finally {
      env.NEWSLETTER_QUEUE.sendBatch = originalSendBatch;
    }
  });

  it("send endpoint does not enqueue duplicate for already-sent issue", async () => {
    await env.DB.prepare("INSERT INTO newsletter_sent (issue_slug) VALUES (?)")
      .bind("dup-post")
      .run();

    const batchCalls: NewsletterQueueMessage[][] = [];
    const originalSendBatch = Reflect.get<typeof env.NEWSLETTER_QUEUE.sendBatch>(
      env.NEWSLETTER_QUEUE,
      "sendBatch",
    );
    env.NEWSLETTER_QUEUE.sendBatch = (...args) => {
      const [messages] = args;
      batchCalls.push([...messages]);
      return Promise.resolve({ metadata: { metrics: { backlogCount: 0, backlogBytes: 0 } } });
    };

    try {
      const sendRes = await app.fetch(
        new Request("http://localhost/api/newsletter/send", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-send-secret": "local-dev-secret",
          },
          body: JSON.stringify({
            slug: "dup-post",
            subject: "Duplicate",
            htmlBody: "<p>Should not enqueue</p>",
          }),
        }),
        env,
        ctx,
      );
      expect(sendRes.status).toBe(200);
      const body = await sendRes.json<{ message?: string; queued?: number }>();
      expect(body.message).toBe("Already sent");

      expect(batchCalls.length).toBe(0);
    } finally {
      env.NEWSLETTER_QUEUE.sendBatch = originalSendBatch;
    }
  });
});
