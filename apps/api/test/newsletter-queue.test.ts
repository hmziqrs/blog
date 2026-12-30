import { env, createExecutionContext, createMessageBatch, getQueueResult } from "cloudflare:test";
import { describe, expect, it, beforeAll, beforeEach, afterEach } from "vitest";
import worker from "#src/index";
import { deriveUnsubscribeToken } from "#src/lib/tokens";

describe("handleQueueBatch", () => {
  beforeAll(async () => {
    await env.DB.prepare(
      "INSERT OR IGNORE INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?)",
    )
      .bind("queue-sub-1", "queue-1@example.com", "hash-q1")
      .run();
    await env.DB.prepare(
      "INSERT OR IGNORE INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?)",
    )
      .bind("queue-sub-2", "queue-2@example.com", "hash-q2")
      .run();
  });

  beforeEach(async () => {
    await env.DB.prepare(
      "UPDATE subscribers SET status = 'active', unsubscribed_at = NULL WHERE id IN ('queue-sub-1', 'queue-sub-2')",
    ).run();
  });

  afterEach(async () => {
    await env.DB.prepare("DELETE FROM newsletter_deliveries").run();
    await env.DB.prepare("DELETE FROM blacklist").run();
  });

  it("processes message, sends email, records delivery as 'sent'", async () => {
    const batch = createMessageBatch("newsletter-send", [
      {
        id: "msg-1",
        timestamp: new Date(),
        attempts: 1,
        body: {
          issueSlug: "queue-test-post",
          subject: "Queue Test",
          htmlBody: "<p>Excerpt</p>",
          subscriberId: "queue-sub-1",
          subscriberEmail: "queue-1@example.com",
        },
      },
    ]);

    const ctx = createExecutionContext();
    await worker.queue(batch, env);
    const result = await getQueueResult(batch, ctx);

    expect(result.ackAll).toBe(false);
    expect(result.retryBatch).toMatchObject({ retry: false });
    expect(result.explicitAcks).toStrictEqual(["msg-1"]);
    expect(result.retryMessages).toStrictEqual([]);

    const delivery = await env.DB.prepare(
      "SELECT status FROM newsletter_deliveries WHERE issue_slug = ? AND subscriber_id = ?",
    )
      .bind("queue-test-post", "queue-sub-1")
      .first<{ status: string }>();

    expect(delivery?.status).toBe("sent");
  });

  it("acks but does not record delivery for inactive subscriber", async () => {
    const batch = createMessageBatch("newsletter-send", [
      {
        id: "msg-2",
        timestamp: new Date(),
        attempts: 1,
        body: {
          issueSlug: "queue-test-post-2",
          subject: "Queue Test 2",
          htmlBody: "<p>Excerpt</p>",
          subscriberId: "nonexistent-sub",
          subscriberEmail: "nobody@example.com",
        },
      },
    ]);

    const ctx = createExecutionContext();
    await worker.queue(batch, env);
    const result = await getQueueResult(batch, ctx);

    expect(result.retryBatch).toMatchObject({ retry: false });
    expect(result.explicitAcks).toStrictEqual(["msg-2"]);
    expect(result.retryMessages).toStrictEqual([]);

    const delivery = await env.DB.prepare(
      "SELECT id FROM newsletter_deliveries WHERE issue_slug = ? AND subscriber_id = ?",
    )
      .bind("queue-test-post-2", "nonexistent-sub")
      .first();

    expect(delivery).toBeNull();
  });

  it("retries message when email send fails", async () => {
    const originalSend = Reflect.get(env.SEND_EMAIL, "send");
    env.SEND_EMAIL.send = () => Promise.reject(new Error("Simulated SMTP failure"));

    try {
      const batch = createMessageBatch("newsletter-send", [
        {
          id: "msg-retry",
          timestamp: new Date(),
          attempts: 1,
          body: {
            issueSlug: "fail-post",
            subject: "Fail Test",
            htmlBody: "<p>Excerpt</p>",
            subscriberId: "queue-sub-1",
            subscriberEmail: "queue-1@example.com",
          },
        },
      ]);

      const ctx = createExecutionContext();
      await worker.queue(batch, env);
      const result = await getQueueResult(batch, ctx);

      expect(result.retryBatch).toMatchObject({ retry: false });
      expect(result.explicitAcks).toStrictEqual([]);
      expect(result.retryMessages).toStrictEqual([{ msgId: "msg-retry" }]);

      const delivery = await env.DB.prepare(
        "SELECT id FROM newsletter_deliveries WHERE issue_slug = ? AND subscriber_id = ?",
      )
        .bind("fail-post", "queue-sub-1")
        .first();

      expect(delivery).toBeNull();
    } finally {
      env.SEND_EMAIL.send = originalSend;
    }
  });

  it("handles mixed batch with ack and retry", async () => {
    const originalSend = Reflect.get(env.SEND_EMAIL, "send");
    let callCount = 0;
    env.SEND_EMAIL.send = () => {
      callCount++;
      if (callCount === 1) {
        throw new Error("First send fails");
      }
      return Promise.resolve({ messageId: "test-id" });
    };

    try {
      const batch = createMessageBatch("newsletter-send", [
        {
          id: "msg-fail",
          timestamp: new Date(),
          attempts: 1,
          body: {
            issueSlug: "mixed-post",
            subject: "Mixed",
            htmlBody: "<p>Excerpt</p>",
            subscriberId: "queue-sub-1",
            subscriberEmail: "queue-1@example.com",
          },
        },
        {
          id: "msg-ok",
          timestamp: new Date(),
          attempts: 1,
          body: {
            issueSlug: "mixed-post",
            subject: "Mixed",
            htmlBody: "<p>Excerpt</p>",
            subscriberId: "queue-sub-2",
            subscriberEmail: "queue-2@example.com",
          },
        },
      ]);

      const ctx = createExecutionContext();
      await worker.queue(batch, env);
      const result = await getQueueResult(batch, ctx);

      expect(result.retryBatch).toMatchObject({ retry: false });
      expect(result.explicitAcks).toStrictEqual(["msg-ok"]);
      expect(result.retryMessages).toStrictEqual([{ msgId: "msg-fail" }]);

      const okDelivery = await env.DB.prepare(
        "SELECT status FROM newsletter_deliveries WHERE issue_slug = ? AND subscriber_id = ?",
      )
        .bind("mixed-post", "queue-sub-2")
        .first<{ status: string }>();
      expect(okDelivery?.status).toBe("sent");

      const failDelivery = await env.DB.prepare(
        "SELECT id FROM newsletter_deliveries WHERE issue_slug = ? AND subscriber_id = ?",
      )
        .bind("mixed-post", "queue-sub-1")
        .first();
      expect(failDelivery).toBeNull();
    } finally {
      env.SEND_EMAIL.send = originalSend;
    }
  });

  it("sends HTML email with raw htmlBody and unsubscribe link", async () => {
    const sentEmails: { to: string; from: string; subject: string; html: string }[] = [];
    const originalSend = Reflect.get(env.SEND_EMAIL, "send");
    env.SEND_EMAIL.send = (...args) => {
      const m = args[0];
      const address = Array.isArray(m.to) ? m.to[0] : m.to;
      const toLine = typeof address === "string" ? address : (address?.email ?? "");
      sentEmails.push({
        to: toLine,
        from: typeof m.from === "string" ? m.from : m.from.email,
        subject: "subject" in m ? (m.subject ?? "") : "",
        html: "html" in m ? (m.html ?? "") : "",
      });
      return Promise.resolve({ messageId: "test-id" });
    };

    try {
      const batch = createMessageBatch("newsletter-send", [
        {
          id: "msg-html",
          timestamp: new Date(),
          attempts: 1,
          body: {
            issueSlug: "html-test",
            subject: "HTML <Test>",
            htmlBody: "<p>Hello <strong>world</strong></p>",
            subscriberId: "queue-sub-1",
            subscriberEmail: "html@example.com",
          },
        },
      ]);

      const ctx = createExecutionContext();
      await worker.queue(batch, env);
      await getQueueResult(batch, ctx);

      expect(sentEmails.length).toBe(1);
      expect(sentEmails[0]?.to).toBe("html@example.com");
      expect(sentEmails[0]?.subject).toBe("HTML <Test>");
      expect(sentEmails[0]?.html).toContain("<p>Hello <strong>world</strong></p>");
      const expectedToken = await deriveUnsubscribeToken(env.NEWSLETTER_SEND_SECRET, "queue-sub-1");
      expect(sentEmails[0]?.html).toContain(expectedToken);
      expect(sentEmails[0]?.html).toContain(env.SITE_URL);
    } finally {
      env.SEND_EMAIL.send = originalSend;
    }
  });

  it("acks inactive subscriber and retries active one in same batch", async () => {
    const originalSend = Reflect.get(env.SEND_EMAIL, "send");
    env.SEND_EMAIL.send = () => Promise.reject(new Error("SMTP down"));

    try {
      const batch = createMessageBatch("newsletter-send", [
        {
          id: "msg-inactive",
          timestamp: new Date(),
          attempts: 1,
          body: {
            issueSlug: "same-batch",
            subject: "Same Batch",
            htmlBody: "<p>Excerpt</p>",
            subscriberId: "nonexistent-sub",
            subscriberEmail: "nobody@example.com",
          },
        },
        {
          id: "msg-active-fail",
          timestamp: new Date(),
          attempts: 1,
          body: {
            issueSlug: "same-batch",
            subject: "Same Batch",
            htmlBody: "<p>Excerpt</p>",
            subscriberId: "queue-sub-1",
            subscriberEmail: "queue-1@example.com",
          },
        },
      ]);

      const ctx = createExecutionContext();
      await worker.queue(batch, env);
      const result = await getQueueResult(batch, ctx);

      expect(result.explicitAcks).toStrictEqual(["msg-inactive"]);
      expect(result.retryMessages).toStrictEqual([{ msgId: "msg-active-fail" }]);
    } finally {
      env.SEND_EMAIL.send = originalSend;
    }
  });

  it("retries a message however often it failed and keeps the subscriber", async () => {
    const originalSend = Reflect.get(env.SEND_EMAIL, "send");
    env.SEND_EMAIL.send = () => Promise.reject(new Error("Permanent SMTP failure"));

    try {
      const batch = createMessageBatch("newsletter-send", [
        {
          id: "msg-max-retry",
          timestamp: new Date(),
          attempts: 5,
          body: {
            issueSlug: "failing-post",
            subject: "Failing Test",
            htmlBody: "<p>Excerpt</p>",
            subscriberId: "queue-sub-1",
            subscriberEmail: "failing@example.com",
          },
        },
      ]);

      const ctx = createExecutionContext();
      await worker.queue(batch, env);
      const result = await getQueueResult(batch, ctx);

      expect(result.explicitAcks).toStrictEqual([]);
      expect(result.retryMessages).toStrictEqual([{ msgId: "msg-max-retry" }]);

      const blacklisted = await env.DB.prepare("SELECT 1 FROM blacklist WHERE email = ?")
        .bind("failing@example.com")
        .first();
      expect(blacklisted).toBeNull();

      const sub = await env.DB.prepare("SELECT status FROM subscribers WHERE id = ?")
        .bind("queue-sub-1")
        .first<{ status: string }>();
      expect(sub?.status).toBe("active");
    } finally {
      env.SEND_EMAIL.send = originalSend;
    }
  });

  const deadLetter = (id: string, issueSlug: string, queue = "newsletter-dlq") =>
    createMessageBatch(queue, [
      {
        id,
        timestamp: new Date(),
        attempts: 1,
        body: {
          issueSlug,
          subject: "Dead Letter",
          htmlBody: "<p>Excerpt</p>",
          subscriberId: "queue-sub-1",
          subscriberEmail: "queue-1@example.com",
        },
      },
    ]);

  const deliveryStatus = async (issueSlug: string) => {
    const row = await env.DB.prepare(
      "SELECT status FROM newsletter_deliveries WHERE issue_slug = ? AND subscriber_id = 'queue-sub-1'",
    )
      .bind(issueSlug)
      .first<{ status: string }>();
    return row?.status;
  };

  it.each(["newsletter-dlq", "newsletter-dlq-staging"])(
    "records a message from %s as failed without sending it",
    async (queue) => {
      let sendCalled = false;
      const originalSend = Reflect.get(env.SEND_EMAIL, "send");
      env.SEND_EMAIL.send = () => {
        sendCalled = true;
        return Promise.resolve({ messageId: "should-not-send" });
      };

      try {
        const batch = deadLetter("msg-dead", "dead-post", queue);
        const ctx = createExecutionContext();
        await worker.queue(batch, env);
        const result = await getQueueResult(batch, ctx);

        expect(result.explicitAcks).toStrictEqual(["msg-dead"]);
        expect(await deliveryStatus("dead-post")).toBe("failed");
        expect(sendCalled).toBe(false);
      } finally {
        env.SEND_EMAIL.send = originalSend;
      }
    },
  );

  it("never downgrades a sent delivery to failed", async () => {
    await env.DB.prepare(
      "INSERT INTO newsletter_deliveries (issue_slug, subscriber_id, status, sent_at) VALUES ('kept-post', 'queue-sub-1', 'sent', datetime('now'))",
    ).run();

    const batch = deadLetter("msg-late", "kept-post");
    const ctx = createExecutionContext();
    await worker.queue(batch, env);

    expect((await getQueueResult(batch, ctx)).explicitAcks).toStrictEqual(["msg-late"]);
    expect(await deliveryStatus("kept-post")).toBe("sent");
  });

  it("retries a dead letter it cannot record", async () => {
    await env.DB.prepare(
      "CREATE TRIGGER refuse_failures BEFORE INSERT ON newsletter_deliveries BEGIN SELECT RAISE(ABORT, 'refused'); END",
    ).run();

    try {
      const batch = deadLetter("msg-kept", "unrecorded-failure");
      const ctx = createExecutionContext();
      await worker.queue(batch, env);
      const result = await getQueueResult(batch, ctx);

      expect(result.explicitAcks).toStrictEqual([]);
      expect(result.retryMessages).toStrictEqual([{ msgId: "msg-kept" }]);
    } finally {
      await env.DB.prepare("DROP TRIGGER refuse_failures").run();
    }
  });

  it("marks a failed delivery as sent when a resend gets through", async () => {
    await worker.queue(deadLetter("msg-first", "resent-post"), env);

    const batch = createMessageBatch("newsletter-send", [
      {
        id: "msg-resend",
        timestamp: new Date(),
        attempts: 1,
        body: {
          issueSlug: "resent-post",
          subject: "Resent",
          htmlBody: "<p>Excerpt</p>",
          subscriberId: "queue-sub-1",
          subscriberEmail: "queue-1@example.com",
        },
      },
    ]);
    const ctx = createExecutionContext();
    await worker.queue(batch, env);
    await getQueueResult(batch, ctx);

    expect(await deliveryStatus("resent-post")).toBe("sent");
  });

  it("does not send an email again when its delivery cannot be recorded", async () => {
    const batch = createMessageBatch("newsletter-send", [
      {
        id: "msg-unrecorded",
        timestamp: new Date(),
        attempts: 1,
        body: {
          issueSlug: "unrecorded-post",
          subject: "Unrecorded",
          htmlBody: "<p>Excerpt</p>",
          subscriberId: "queue-sub-1",
          subscriberEmail: "queue-1@example.com",
        },
      },
    ]);
    await env.DB.prepare(
      "CREATE TRIGGER refuse_deliveries BEFORE INSERT ON newsletter_deliveries BEGIN SELECT RAISE(ABORT, 'refused'); END",
    ).run();

    try {
      const ctx = createExecutionContext();
      await worker.queue(batch, env);
      const result = await getQueueResult(batch, ctx);

      expect(result.explicitAcks).toStrictEqual(["msg-unrecorded"]);
      expect(result.retryMessages).toStrictEqual([]);
    } finally {
      await env.DB.prepare("DROP TRIGGER refuse_deliveries").run();
    }
  });

  it("acks and skips sendMail when subscriberEmail is in blacklist", async () => {
    await env.DB.prepare("INSERT INTO blacklist (email, reason) VALUES (?, ?)")
      .bind("queue-1@example.com", "permanent_delivery_failure")
      .run();

    let sendCalled = false;
    const originalSend = Reflect.get(env.SEND_EMAIL, "send");
    env.SEND_EMAIL.send = () => {
      sendCalled = true;
      return Promise.resolve({ messageId: "should-not-send" });
    };

    try {
      const batch = createMessageBatch("newsletter-send", [
        {
          id: "msg-blacklisted",
          timestamp: new Date(),
          attempts: 1,
          body: {
            issueSlug: "blacklist-skip-post",
            subject: "Should Skip",
            htmlBody: "<p>Excerpt</p>",
            subscriberId: "queue-sub-1",
            subscriberEmail: "queue-1@example.com",
          },
        },
      ]);

      const ctx = createExecutionContext();
      await worker.queue(batch, env);
      const result = await getQueueResult(batch, ctx);

      expect(result.explicitAcks).toStrictEqual(["msg-blacklisted"]);
      expect(result.retryMessages).toStrictEqual([]);
      expect(sendCalled).toBe(false);

      const delivery = await env.DB.prepare(
        "SELECT id FROM newsletter_deliveries WHERE issue_slug = ? AND subscriber_id = ?",
      )
        .bind("blacklist-skip-post", "queue-sub-1")
        .first();
      expect(delivery).toBeNull();
    } finally {
      env.SEND_EMAIL.send = originalSend;
    }
  });

  it("acks and skips sendMail when delivery already recorded as sent", async () => {
    await env.DB.prepare(
      "INSERT INTO newsletter_deliveries (issue_slug, subscriber_id, status, sent_at) VALUES (?, ?, 'sent', datetime('now'))",
    )
      .bind("dup-delivery-post", "queue-sub-1")
      .run();

    let sendCalled = false;
    const originalSend = Reflect.get(env.SEND_EMAIL, "send");
    env.SEND_EMAIL.send = () => {
      sendCalled = true;
      return Promise.resolve({ messageId: "should-not-send" });
    };

    try {
      const batch = createMessageBatch("newsletter-send", [
        {
          id: "msg-dup-delivery",
          timestamp: new Date(),
          attempts: 1,
          body: {
            issueSlug: "dup-delivery-post",
            subject: "Duplicate Delivery",
            htmlBody: "<p>Excerpt</p>",
            subscriberId: "queue-sub-1",
            subscriberEmail: "queue-1@example.com",
          },
        },
      ]);

      const ctx = createExecutionContext();
      await worker.queue(batch, env);
      const result = await getQueueResult(batch, ctx);

      expect(result.explicitAcks).toStrictEqual(["msg-dup-delivery"]);
      expect(result.retryMessages).toStrictEqual([]);
      expect(sendCalled).toBe(false);
    } finally {
      env.SEND_EMAIL.send = originalSend;
    }
  });
});
