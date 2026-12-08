import { env, createExecutionContext } from "cloudflare:test";
import { describe, expect, it, beforeAll, afterEach } from "vitest";
import app from "../src/app";
import type { NewsletterMessage } from "../src/modules/newsletter/queue";
import type { D1Result, MessageSendRequest } from "@cloudflare/workers-types";

const ctx = createExecutionContext();
type NewsletterQueueMessage = MessageSendRequest<NewsletterMessage>;

function req(path: string, init?: RequestInit) {
  return new Request(`http://localhost${path}`, init);
}

describe("POST /api/newsletter/send", () => {
  const AUTH_HEADER = { "x-send-secret": "local-dev-secret" };

  beforeAll(async () => {
    await env.DB.prepare(
      "INSERT OR IGNORE INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?)",
    )
      .bind("send-sub-1", "sendtest-1@example.com", "hash-send-1")
      .run();
    await env.DB.prepare(
      "INSERT OR IGNORE INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?)",
    )
      .bind("send-sub-2", "sendtest-2@example.com", "hash-send-2")
      .run();
  });

  afterEach(async () => {
    await env.DB.prepare("DELETE FROM newsletter_sent").run();
    await env.DB.prepare("DELETE FROM newsletter_deliveries").run();
    await env.DB.prepare("DELETE FROM blacklist").run();
  });

  it("rejects requests without auth header", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          slug: "my-post",
          subject: "My Post",
          htmlBody: "<p>An excerpt</p>",
        }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(401);
  });

  it("rejects requests with wrong auth header", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-send-secret": "wrong-secret",
        },
        body: JSON.stringify({
          slug: "my-post",
          subject: "My Post",
          htmlBody: "<p>An excerpt</p>",
        }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(401);
  });

  it("rejects missing slug", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: {
          ...AUTH_HEADER,
          "content-type": "application/json",
        },
        body: JSON.stringify({ subject: "My Post", htmlBody: "<p>An excerpt</p>" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
  });

  it("rejects missing subject", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: {
          ...AUTH_HEADER,
          "content-type": "application/json",
        },
        body: JSON.stringify({ slug: "my-post", htmlBody: "<p>An excerpt</p>" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
  });

  it("rejects missing htmlBody", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: {
          ...AUTH_HEADER,
          "content-type": "application/json",
        },
        body: JSON.stringify({ slug: "my-post", subject: "My Post" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
  });

  it("rejects overly long slug", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: {
          ...AUTH_HEADER,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          slug: "a".repeat(257),
          subject: "My Post",
          htmlBody: "<p>An excerpt</p>",
        }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
  });

  it("rejects overly long subject", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: {
          ...AUTH_HEADER,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          slug: "my-post",
          subject: "A".repeat(257),
          htmlBody: "<p>An excerpt</p>",
        }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
  });

  it("rejects overly long htmlBody", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: {
          ...AUTH_HEADER,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          slug: "my-post",
          subject: "My Post",
          htmlBody: "x".repeat(100_001),
        }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
  });

  it("rejects wrong Content-Type", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: {
          ...AUTH_HEADER,
          "content-type": "text/plain",
        },
        body: "hello",
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(415);
  });

  it("rejects invalid slug format", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: { ...AUTH_HEADER, "content-type": "application/json" },
        body: JSON.stringify({
          slug: "My Post",
          subject: "My Post",
          htmlBody: "<p>An excerpt</p>",
        }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
    const body = await res.json<{ error: string }>();
    expect(body.error).toBe("Invalid slug format");
  });

  it("rejects spoofed Content-Type like application/json-pretend", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: { ...AUTH_HEADER, "content-type": "application/json-pretend" },
        body: JSON.stringify({
          slug: "my-post",
          subject: "My Post",
          htmlBody: "<p>An excerpt</p>",
        }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(415);
  });

  it("rejects wrong secret of equal length (timing-safe)", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: {
          "x-send-secret": "wrong-dev-secrax",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          slug: "my-post",
          subject: "My Post",
          htmlBody: "<p>An excerpt</p>",
        }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(401);
  });

  it("returns 'Already sent' when issue was already sent", async () => {
    await env.DB.prepare("INSERT INTO newsletter_sent (issue_slug) VALUES (?)")
      .bind("already-sent-post")
      .run();

    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: {
          ...AUTH_HEADER,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          slug: "already-sent-post",
          subject: "Already Sent",
          htmlBody: "<p>This was already sent</p>",
        }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(200);
    const body = await res.json<{ message: string }>();
    expect(body.message).toBe("Already sent");
  });

  it("queues newsletter messages for all active subscribers", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: {
          ...AUTH_HEADER,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          slug: "send-test-post",
          subject: "Test Newsletter",
          htmlBody: "<p>This is a test newsletter send</p>",
        }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(200);
    const body = await res.json<{ queued: number }>();
    expect(body.queued).toBe(2);

    const sentRow = await env.DB.prepare("SELECT id FROM newsletter_sent WHERE issue_slug = ?")
      .bind("send-test-post")
      .first();
    expect(sentRow).not.toBeNull();
  });

  it("enqueues correct message shape per subscriber", async () => {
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
      const res = await app.fetch(
        req("/api/newsletter/send", {
          method: "POST",
          headers: {
            ...AUTH_HEADER,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            slug: "shape-test-post",
            subject: "Shape Test",
            htmlBody: "<p>Shape excerpt</p>",
          }),
        }),
        env,
        ctx,
      );
      expect(res.status).toBe(200);

      expect(batchCalls.length).toBe(1);
      expect(batchCalls[0]?.length).toBe(2);

      const first = batchCalls[0]?.[0]?.body;
      expect(first?.issueSlug).toBe("shape-test-post");
      expect(first?.subject).toBe("Shape Test");
      expect(first?.htmlBody).toBe("<p>Shape excerpt</p>");
      expect(first?.subscriberId).toBe("send-sub-1");
      expect(first?.subscriberEmail).toBe("sendtest-1@example.com");

      const second = batchCalls[0]?.[1]?.body;
      expect(second?.subscriberId).toBe("send-sub-2");
      expect(second?.subscriberEmail).toBe("sendtest-2@example.com");
    } finally {
      env.NEWSLETTER_QUEUE.sendBatch = originalSendBatch;
    }
  });

  it("returns queued: 0 when there are no subscribers", async () => {
    await env.DB.prepare("DELETE FROM subscribers").run();

    try {
      const res = await app.fetch(
        req("/api/newsletter/send", {
          method: "POST",
          headers: {
            ...AUTH_HEADER,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            slug: "no-subscribers-post",
            subject: "No Subscribers",
            htmlBody: "<p>Nobody here</p>",
          }),
        }),
        env,
        ctx,
      );
      expect(res.status).toBe(200);
      const body = await res.json<{ queued: number }>();
      expect(body.queued).toBe(0);
    } finally {
      await env.DB.prepare(
        "INSERT OR IGNORE INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?)",
      )
        .bind("send-sub-1", "sendtest-1@example.com", "hash-send-1")
        .run();
      await env.DB.prepare(
        "INSERT OR IGNORE INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?)",
      )
        .bind("send-sub-2", "sendtest-2@example.com", "hash-send-2")
        .run();
    }
  });

  it("prevents duplicate enqueue from concurrent send requests", async () => {
    await env.DB.prepare("DELETE FROM newsletter_sent WHERE issue_slug = ?")
      .bind("concurrent-post")
      .run();
    await env.DB.prepare("DELETE FROM newsletter_deliveries WHERE issue_slug = ?")
      .bind("concurrent-post")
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
      const reqBody = JSON.stringify({
        slug: "concurrent-post",
        subject: "Concurrent",
        htmlBody: "<p>Testing race</p>",
      });

      const [res1, res2] = await Promise.all([
        app.fetch(
          req("/api/newsletter/send", {
            method: "POST",
            headers: { ...AUTH_HEADER, "content-type": "application/json" },
            body: reqBody,
          }),
          env,
          ctx,
        ),
        app.fetch(
          req("/api/newsletter/send", {
            method: "POST",
            headers: { ...AUTH_HEADER, "content-type": "application/json" },
            body: reqBody,
          }),
          env,
          ctx,
        ),
      ]);

      expect(res1.status).toBe(200);
      expect(res2.status).toBe(200);

      const bodies = await Promise.all([
        res1.json<{ queued?: number; message?: string }>(),
        res2.json<{ queued?: number; message?: string }>(),
      ]);
      const enqueued = bodies.filter((b) => b.queued !== undefined);
      const alreadySent = bodies.filter((b) => b.message === "Already sent");
      expect(enqueued.length).toBe(1);
      expect(alreadySent.length).toBe(1);

      const count = await env.DB.prepare(
        "SELECT COUNT(*) as c FROM newsletter_sent WHERE issue_slug = ?",
      )
        .bind("concurrent-post")
        .first<{ c: number }>();
      expect(count?.c).toBe(1);
    } finally {
      env.NEWSLETTER_QUEUE.sendBatch = originalSendBatch;
    }
  });

  it("does not enqueue unsubscribed subscribers", async () => {
    await env.DB.prepare("DELETE FROM subscribers").run();
    await env.DB.prepare("DELETE FROM newsletter_sent WHERE issue_slug = ?")
      .bind("unsub-filter-post")
      .run();

    await env.DB.prepare(
      "INSERT INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?)",
    )
      .bind("active-sub", "active@example.com", "hash-a")
      .run();
    await env.DB.prepare(
      "INSERT INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'unsubscribed', ?)",
    )
      .bind("unsub-sub", "unsub@example.com", "hash-u")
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
      const res = await app.fetch(
        req("/api/newsletter/send", {
          method: "POST",
          headers: { ...AUTH_HEADER, "content-type": "application/json" },
          body: JSON.stringify({
            slug: "unsub-filter-post",
            subject: "Unsub Filter",
            htmlBody: "<p>Testing filter</p>",
          }),
        }),
        env,
        ctx,
      );
      expect(res.status).toBe(200);
      const body = await res.json<{ queued: number }>();
      expect(body.queued).toBe(1);

      expect(batchCalls.length).toBe(1);
      expect(batchCalls[0]?.length).toBe(1);
      expect(batchCalls[0]?.[0]?.body.subscriberEmail).toBe("active@example.com");
    } finally {
      env.NEWSLETTER_QUEUE.sendBatch = originalSendBatch;
      await env.DB.prepare("DELETE FROM subscribers").run();
      await env.DB.prepare(
        "INSERT OR IGNORE INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?)",
      )
        .bind("send-sub-1", "sendtest-1@example.com", "hash-send-1")
        .run();
      await env.DB.prepare(
        "INSERT OR IGNORE INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?)",
      )
        .bind("send-sub-2", "sendtest-2@example.com", "hash-send-2")
        .run();
    }
  });

  describe("sendBatch chunking", () => {
    it("chunks into multiple sendBatch calls when subscribers exceed 100", async () => {
      const stmt = env.DB.prepare(
        "INSERT INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?)",
      );
      const batch: Promise<D1Result>[] = [];
      for (let i = 1; i <= 105; i++) {
        batch.push(stmt.bind(`chunk-sub-${i}`, `chunk-${i}@example.com`, `hash-chunk-${i}`).run());
      }
      await Promise.all(batch);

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
        const res = await app.fetch(
          req("/api/newsletter/send", {
            method: "POST",
            headers: {
              ...AUTH_HEADER,
              "content-type": "application/json",
            },
            body: JSON.stringify({
              slug: "chunk-test-post",
              subject: "Chunk Test",
              htmlBody: "<p>Chunk excerpt</p>",
            }),
          }),
          env,
          ctx,
        );
        expect(res.status).toBe(200);
        const body = await res.json<{ queued: number }>();
        expect(body.queued).toBe(107);

        expect(batchCalls.length).toBe(2);
        expect(batchCalls[0]?.length).toBe(100);
        expect(batchCalls[1]?.length).toBe(7);
      } finally {
        env.NEWSLETTER_QUEUE.sendBatch = originalSendBatch;
        await env.DB.prepare(
          "DELETE FROM subscribers WHERE email LIKE 'chunk-%@example.com'",
        ).run();
      }
    });
  });

  it("returns 503 when NEWSLETTER_SEND_SECRET is missing", async () => {
    const originalSecret = env.NEWSLETTER_SEND_SECRET;
    env.NEWSLETTER_SEND_SECRET = "";

    try {
      const res = await app.fetch(
        req("/api/newsletter/send", {
          method: "POST",
          headers: {
            ...AUTH_HEADER,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            slug: "missing-secret",
            subject: "Missing Secret",
            htmlBody: "<p>Body</p>",
          }),
        }),
        env,
        ctx,
      );
      expect(res.status).toBe(503);
      const body = await res.json<{ error: string }>();
      expect(body.error).toBe("Newsletter send not configured");
    } finally {
      env.NEWSLETTER_SEND_SECRET = originalSecret;
    }
  });

  it("returns 400 for malformed JSON body", async () => {
    const res = await app.fetch(
      req("/api/newsletter/send", {
        method: "POST",
        headers: {
          ...AUTH_HEADER,
          "content-type": "application/json",
        },
        body: "{not valid json}",
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
    const body = await res.json<{ error: string }>();
    expect(body.error).toBe("Invalid JSON body");
  });

  it("allows re-sending an already-sent issue when force: true", async () => {
    await env.DB.prepare("INSERT INTO newsletter_sent (issue_slug) VALUES (?)")
      .bind("force-post")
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
      const res = await app.fetch(
        req("/api/newsletter/send", {
          method: "POST",
          headers: {
            ...AUTH_HEADER,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            slug: "force-post",
            subject: "Force Re-send",
            htmlBody: "<p>Forced</p>",
            force: true,
          }),
        }),
        env,
        ctx,
      );
      expect(res.status).toBe(200);
      const body = await res.json<{ queued: number }>();
      expect(body.queued).toBe(2);
      expect(batchCalls.length).toBe(1);
    } finally {
      env.NEWSLETTER_QUEUE.sendBatch = originalSendBatch;
    }
  });

  it("excludes blacklisted emails from queued batch", async () => {
    await env.DB.prepare("INSERT INTO blacklist (email, reason) VALUES (?, ?)")
      .bind("sendtest-2@example.com", "permanent_delivery_failure")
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
      const res = await app.fetch(
        req("/api/newsletter/send", {
          method: "POST",
          headers: {
            ...AUTH_HEADER,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            slug: "blacklist-filter-post",
            subject: "Blacklist Filter",
            htmlBody: "<p>Filtered</p>",
          }),
        }),
        env,
        ctx,
      );
      expect(res.status).toBe(200);
      const body = await res.json<{ queued: number }>();
      expect(body.queued).toBe(1);
      expect(batchCalls[0]?.length).toBe(1);
      expect(batchCalls[0]?.[0]?.body.subscriberEmail).toBe("sendtest-1@example.com");
    } finally {
      env.NEWSLETTER_QUEUE.sendBatch = originalSendBatch;
    }
  });

  it("rolls back newsletter_sent row if sendBatch throws", async () => {
    const originalSendBatch = Reflect.get<typeof env.NEWSLETTER_QUEUE.sendBatch>(
      env.NEWSLETTER_QUEUE,
      "sendBatch",
    );
    env.NEWSLETTER_QUEUE.sendBatch = () => Promise.reject(new Error("Queue unavailable"));

    try {
      const res = await app.fetch(
        req("/api/newsletter/send", {
          method: "POST",
          headers: {
            ...AUTH_HEADER,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            slug: "rollback-post",
            subject: "Rollback",
            htmlBody: "<p>Will fail</p>",
          }),
        }),
        env,
        ctx,
      );
      expect(res.status).toBe(500);

      const sentRow = await env.DB.prepare("SELECT id FROM newsletter_sent WHERE issue_slug = ?")
        .bind("rollback-post")
        .first();
      expect(sentRow).toBeNull();
    } finally {
      env.NEWSLETTER_QUEUE.sendBatch = originalSendBatch;
    }
  });
});
