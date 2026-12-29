import { env, createExecutionContext } from "cloudflare:test";
import { describe, expect, it, afterEach, beforeEach, vi } from "vitest";
import app from "#src/app";
import { req } from "./helpers";

const ctx = createExecutionContext();

const FAKE_TURNSTILE_SECRET = "0x4AAAAAAAfakeSecretKeyForTesting";

let originalFetch: typeof fetch;
let originalEnvironment: string;
let originalTurnstileSecret: string;

beforeEach(() => {
  originalFetch = globalThis.fetch;
  globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : input.toString();
    if (url.includes("challenges.cloudflare.com/turnstile")) {
      return Promise.resolve(
        new Response(JSON.stringify({ success: true }), {
          headers: { "content-type": "application/json" },
        }),
      );
    }
    return originalFetch(input, init);
  };

  originalTurnstileSecret = env.TURNSTILE_SECRET_KEY;
  env.TURNSTILE_SECRET_KEY = FAKE_TURNSTILE_SECRET;
  originalEnvironment = env.ENVIRONMENT;
  env.ENVIRONMENT = "test";
});

afterEach(async () => {
  globalThis.fetch = originalFetch;
  env.TURNSTILE_SECRET_KEY = originalTurnstileSecret;
  env.ENVIRONMENT = originalEnvironment;
  await env.DB.prepare("DELETE FROM subscribers WHERE email LIKE ?").bind("test-%@example.com").run();
  await env.DB.prepare("DELETE FROM subscribers WHERE email = ?").bind("testuser@gmail.com").run();
  await env.DB.prepare("DELETE FROM subscribers WHERE email = ?").bind("testblacklisted@gmail.com").run();
  await env.DB.prepare("DELETE FROM blacklist").run();
  const kvKeys = [
    "rl:sub:ip:1.2.3.4",
    "rl:sub:ip:10.0.0.1",
    "rl:sub:ip:10.0.0.2",
    "rl:sub:ip:10.0.0.3",
    "rl:sub:ip:unknown",
  ];
  await Promise.all(kvKeys.map((k) => env.RATE_LIMIT_KV.delete(k)));
  const emailKeys = [
    "rl:email:test-rl1@example.com",
    "rl:email:test-rl2@example.com",
    "rl:email:test-rl3@example.com",
    "rl:email:test-rl-email@example.com",
    "rl:email:test-happy@example.com",
    "rl:email:test-persist@example.com",
    "rl:email:test-noip@example.com",
    "rl:email:testuser@gmail.com",
    "rl:email:test-dup@example.com",
    "rl:email:test-resub@example.com",
    "rl:email:test-concurrent@example.com",
    "rl:email:test-blacklisted@example.com",
    "rl:email:testblacklisted@gmail.com",
    "rl:email:test-blacklisted-unsub@example.com",
    "rl:email:test-logs@example.com",
  ];
  await Promise.all(emailKeys.map((k) => env.RATE_LIMIT_KV.delete(k)));
});

describe("POST /api/newsletter/subscribe", () => {
  it("logs a failed subscription without the subscriber email", async () => {
    const email = "test-logs@example.com";
    const logged: unknown[] = [];
    const spies = (["debug", "error", "info", "log", "warn"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation((...args: unknown[]) => void logged.push(...args)),
    );
    const originalPrepare = Reflect.get(env.DB, "prepare");
    env.DB.prepare = () => {
      throw Object.assign(new Error("D1 unavailable"), { boundValues: [email] });
    };

    try {
      const res = await app.fetch(
        req("/api/newsletter/subscribe", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, token: "abc123" }),
        }),
        env,
        ctx,
      );
      expect(res.status).toBe(500);
      expect(logged).toEqual(["Subscribe error:", "D1 unavailable"]);
    } finally {
      env.DB.prepare = originalPrepare;
      for (const spy of spies) spy.mockRestore();
    }
  });

  it("rejects wrong Content-Type", async () => {
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: "hello",
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(415);
    const body = await res.json<{ error: string }>();
    expect(body.error).toContain("application/json");
  });

  it("rejects missing Content-Type", async () => {
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        body: JSON.stringify({ email: "a@b.com", token: "xyz" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(415);
  });

  it("rejects spoofed Content-Type like application/json-pretend", async () => {
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json-pretend" },
        body: JSON.stringify({ email: "user@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(415);
  });

  it("returns 503 when Turnstile secret is empty", async () => {
    env.TURNSTILE_SECRET_KEY = "";
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "user@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(503);
    const body = await res.json<{ error: string }>();
    expect(body.error).toBe("Service misconfigured");
  });

  it("returns 503 when Turnstile secret is a test key (1x)", async () => {
    env.TURNSTILE_SECRET_KEY = "1x0000000000000000000000000000000AA";
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "user@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(503);
    const body = await res.json<{ error: string }>();
    expect(body.error).toBe("Service misconfigured");
  });

  it("returns 503 when Turnstile secret is a test key (2x)", async () => {
    env.TURNSTILE_SECRET_KEY = "2x0000000000000000000000000000000AA";
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "user@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(503);
  });

  it("returns 503 when Turnstile secret is a test key (3x)", async () => {
    env.TURNSTILE_SECRET_KEY = "3x0000000000000000000000000000000AA";
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "user@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(503);
  });

  it("rejects invalid email", async () => {
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "notanemail", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
  });

  it("rejects missing email field", async () => {
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
  });

  it("rejects empty CAPTCHA token", async () => {
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "user@example.com", token: "" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
  });

  it("rejects missing CAPTCHA token", async () => {
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "user@example.com" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
  });

  it("returns fake success for non-empty honeypot (bot trap)", async () => {
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "user@example.com",
          token: "abc123",
          honeypot: "bot-value",
        }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(201);
    const body = await res.json<{ message: string }>();
    expect(body.message).toBe("Subscribed");

    const count = await env.DB.prepare("SELECT COUNT(*) as c FROM subscribers WHERE email = ?")
      .bind("user@example.com")
      .first<{ c: number }>();
    expect(count?.c).toBe(0);
  });

  it("subscribes successfully with valid data", async () => {
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "test-happy@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(201);
    const body = await res.json<{ message: string }>();
    expect(body.message).toBe("Subscribed");
  });

  it("persists subscriber in DB after successful subscription", async () => {
    await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "test-persist@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );

    const row = await env.DB.prepare("SELECT email, status FROM subscribers WHERE email = ?")
      .bind("test-persist@example.com")
      .first<{ email: string; status: string }>();

    expect(row).not.toBeNull();
    expect(row?.email).toBe("test-persist@example.com");
    expect(row?.status).toBe("active");
  });

  it("normalizes gmail addresses before storing", async () => {
    await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "Test.User+Newsletter@gmail.com",
          token: "abc123",
        }),
      }),
      env,
      ctx,
    );

    const row = await env.DB.prepare("SELECT email FROM subscribers WHERE email = ?")
      .bind("testuser@gmail.com")
      .first<{ email: string }>();

    expect(row).not.toBeNull();
    expect(row?.email).toBe("testuser@gmail.com");
  });

  it("returns 201 for already subscribed email (no enumeration)", async () => {
    await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "test-dup@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );

    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "test-dup@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(201);
    const body = await res.json<{ message: string }>();
    expect(body.message).toBe("Subscribed");

    const count = await env.DB.prepare("SELECT COUNT(*) as c FROM subscribers WHERE email = ?")
      .bind("test-dup@example.com")
      .first<{ c: number }>();
    expect(count?.c).toBe(1);
  });

  it("re-activates unsubscribed subscriber", async () => {
    await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "test-resub@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );

    await env.DB.prepare(
      "UPDATE subscribers SET status = 'unsubscribed', unsubscribed_at = datetime('now') WHERE email = ?",
    )
      .bind("test-resub@example.com")
      .run();

    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "test-resub@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(201);
    const body = await res.json<{ message: string }>();
    expect(body.message).toBe("Subscribed");

    const row = await env.DB.prepare("SELECT status, unsubscribed_at FROM subscribers WHERE email = ?")
      .bind("test-resub@example.com")
      .first<{ status: string; unsubscribed_at: string | null }>();
    expect(row?.status).toBe("active");
    expect(row?.unsubscribed_at).toBeNull();
  });

  it("handles concurrent subscribe requests for same email gracefully", async () => {
    const reqBody = JSON.stringify({ email: "test-concurrent@example.com", token: "abc123" });

    const [res1, res2] = await Promise.all([
      app.fetch(
        req("/api/newsletter/subscribe", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: reqBody,
        }),
        env,
        ctx,
      ),
      app.fetch(
        req("/api/newsletter/subscribe", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: reqBody,
        }),
        env,
        ctx,
      ),
    ]);

    expect(res1.status).toBe(201);
    expect(res2.status).toBe(201);

    const count = await env.DB.prepare("SELECT COUNT(*) as c FROM subscribers WHERE email = ?")
      .bind("test-concurrent@example.com")
      .first<{ c: number }>();
    expect(count?.c).toBe(1);
  });

  it("rate-limits after 2 requests from same IP", async () => {
    const headers = {
      "content-type": "application/json",
      "CF-Connecting-IP": "1.2.3.4",
    };

    for (let i = 1; i <= 2; i++) {
      const res = await app.fetch(
        new Request("http://localhost/api/newsletter/subscribe", {
          method: "POST",
          headers,
          body: JSON.stringify({ email: `test-rl${i}@example.com`, token: "abc123" }),
        }),
        env,
        ctx,
      );
      expect(res.status).toBe(201);
    }

    const res = await app.fetch(
      new Request("http://localhost/api/newsletter/subscribe", {
        method: "POST",
        headers,
        body: JSON.stringify({ email: "test-rl3@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(429);
  });

  it("rate-limits after 2 requests for same email", async () => {
    const res1 = await app.fetch(
      new Request("http://localhost/api/newsletter/subscribe", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "CF-Connecting-IP": "10.0.0.1",
        },
        body: JSON.stringify({ email: "test-rl-email@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res1.status).toBe(201);

    const res2 = await app.fetch(
      new Request("http://localhost/api/newsletter/subscribe", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "CF-Connecting-IP": "10.0.0.2",
        },
        body: JSON.stringify({ email: "test-rl-email@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res2.status).toBe(201);

    const res3 = await app.fetch(
      new Request("http://localhost/api/newsletter/subscribe", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "CF-Connecting-IP": "10.0.0.3",
        },
        body: JSON.stringify({ email: "test-rl-email@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res3.status).toBe(429);
  });

  it("rejects missing CF-Connecting-IP in production", async () => {
    env.ENVIRONMENT = "production";
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "user@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
    const body = await res.json<{ error: string }>();
    expect(body.error).toBe("Missing required headers");
  });

  it("allows missing CF-Connecting-IP in non-production", async () => {
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "test-noip@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(201);
    const body = await res.json<{ message: string }>();
    expect(body.message).toBe("Subscribed");
  });

  it("returns 400 for malformed JSON body", async () => {
    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not valid json}",
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
    const body = await res.json<{ error: string }>();
    expect(body.error).toBe("Invalid JSON body");
  });

  it("returns 400 when Turnstile returns success: false", async () => {
    globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : input.toString();
      if (url.includes("challenges.cloudflare.com/turnstile")) {
        return Promise.resolve(
          new Response(JSON.stringify({ success: false }), {
            headers: { "content-type": "application/json" },
          }),
        );
      }
      return originalFetch(input, init);
    };

    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "test-turnstile-fail@example.com", token: "bad-token" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(400);
    const body = await res.json<{ error: string }>();
    expect(body.error).toBe("CAPTCHA verification failed");
  });

  it("returns 502 when Turnstile responds with non-ok HTTP status", async () => {
    globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : input.toString();
      if (url.includes("challenges.cloudflare.com/turnstile")) {
        return Promise.resolve(new Response("Upstream error", { status: 503 }));
      }
      return originalFetch(input, init);
    };

    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "test-turnstile-err@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(502);
  });

  it("returns 502 when Turnstile cannot be reached", async () => {
    globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : input.toString();
      if (url.includes("challenges.cloudflare.com/turnstile")) return Promise.reject(new Error("timed out"));
      return originalFetch(input, init);
    };

    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "test-turnstile-down@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(502);
  });

  it("returns 201 for blacklisted email without inserting into subscribers", async () => {
    await env.DB.prepare("INSERT INTO blacklist (email, reason) VALUES (?, ?)")
      .bind("test-blacklisted@example.com", "permanent_delivery_failure")
      .run();

    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "test-blacklisted@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(201);
    const body = await res.json<{ message: string }>();
    expect(body.message).toBe("Subscribed");

    const row = await env.DB.prepare("SELECT id FROM subscribers WHERE email = ?")
      .bind("test-blacklisted@example.com")
      .first();
    expect(row).toBeNull();
  });

  it("returns 201 for blacklisted normalized gmail alias without inserting", async () => {
    await env.DB.prepare("INSERT INTO blacklist (email, reason) VALUES (?, ?)")
      .bind("testblacklisted@gmail.com", "permanent_delivery_failure")
      .run();

    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "Test.Blacklisted+spam@gmail.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(201);

    const row = await env.DB.prepare("SELECT id FROM subscribers WHERE email = ?")
      .bind("testblacklisted@gmail.com")
      .first();
    expect(row).toBeNull();
  });

  it("does not reactivate an unsubscribed subscriber whose email is blacklisted", async () => {
    await env.DB.prepare(
      "INSERT INTO subscribers (id, email, status, unsubscribe_token_hash, unsubscribed_at) VALUES (?, ?, 'unsubscribed', ?, datetime('now'))",
    )
      .bind("sub-blk-unsub", "test-blacklisted-unsub@example.com", "hash-blk-unsub")
      .run();
    await env.DB.prepare("INSERT INTO blacklist (email, reason) VALUES (?, ?)")
      .bind("test-blacklisted-unsub@example.com", "permanent_delivery_failure")
      .run();

    const res = await app.fetch(
      req("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "test-blacklisted-unsub@example.com", token: "abc123" }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(201);

    const row = await env.DB.prepare("SELECT status FROM subscribers WHERE id = ?")
      .bind("sub-blk-unsub")
      .first<{ status: string }>();
    expect(row?.status).toBe("unsubscribed");
  });
});
