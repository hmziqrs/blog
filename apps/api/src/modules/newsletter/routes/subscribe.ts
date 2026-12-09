import { Hono } from "hono";
import type { Context } from "hono";
import { z } from "zod";
import type { Bindings } from "@/src/env";
import { normalizeEmail } from "@/src/lib/email";
import { checkSubscribeRateLimit } from "@/src/lib/rate-limit";
import { deriveUnsubscribeToken, hashToken } from "@/src/lib/tokens";

export const subscribeSchema = z.object({
  email: z.email("Invalid email address"),
  token: z.string().min(1, "CAPTCHA token required"),
  honeypot: z.string().optional(),
});

const app = new Hono<{ Bindings: Bindings }>();

type SubscribeContext = Context<{ Bindings: Bindings }>;
type TurnstileResult = "ok" | "failed" | "unreachable";

function isJsonRequest(header: string | undefined): boolean {
  return ((header ?? "").split(";").at(0) ?? "").trim() === "application/json";
}

async function verifyTurnstile(
  secret: string,
  token: string,
  remoteIp: string,
): Promise<TurnstileResult> {
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret, response: token, remoteip: remoteIp }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return "unreachable";
  const data = await response.json<{ success: boolean }>();
  return data.success ? "ok" : "failed";
}

type PreparedRequest = { turnstileSecret: string; body: unknown };

async function prepareRequest(c: SubscribeContext): Promise<PreparedRequest | Response> {
  if (!isJsonRequest(c.req.header("Content-Type"))) {
    return c.json({ error: "Content-Type must be application/json" }, 415);
  }

  const turnstileSecret = c.env.TURNSTILE_SECRET_KEY;
  const isTestKey = /^[123]x0000000000000000000000000000000AA$/.test(turnstileSecret ?? "");
  if (!turnstileSecret || (isTestKey && c.env.ENVIRONMENT !== "staging")) {
    return c.json({ error: "Service misconfigured" }, 503);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  return { turnstileSecret, body };
}

async function storeSubscriber(c: SubscribeContext, email: string): Promise<Response> {
  const blacklisted = await c.env.DB.prepare("SELECT 1 FROM blacklist WHERE email = ?")
    .bind(email)
    .first();
  if (blacklisted) return c.json({ message: "Subscribed" }, 201);

  const existing = await c.env.DB.prepare("SELECT id, status FROM subscribers WHERE email = ?")
    .bind(email)
    .first<{ id: string; status: string }>();
  if (existing?.status === "active") return c.json({ message: "Subscribed" }, 201);

  if (existing) {
    await c.env.DB.prepare(
      "UPDATE subscribers SET status = 'active', unsubscribed_at = NULL WHERE id = ?",
    )
      .bind(existing.id)
      .run();
    return c.json({ message: "Subscribed" }, 201);
  }

  const id = crypto.randomUUID();
  const token = await deriveUnsubscribeToken(c.env.NEWSLETTER_SEND_SECRET, id);
  const tokenHash = await hashToken(token);

  await c.env.DB.prepare(
    "INSERT INTO subscribers (id, email, status, unsubscribe_token_hash) VALUES (?, ?, 'active', ?) ON CONFLICT(email) DO NOTHING",
  )
    .bind(id, email, tokenHash)
    .run();

  return c.json({ message: "Subscribed" }, 201);
}

app.post("/", async (c) => {
  const prepared = await prepareRequest(c);
  if (prepared instanceof Response) return prepared;

  try {
    const validated = subscribeSchema.parse(prepared.body);

    if (validated.honeypot) {
      return c.json({ message: "Subscribed" }, 201);
    }

    const ip = c.req.header("CF-Connecting-IP");
    if (!ip && c.env.ENVIRONMENT === "production") {
      return c.json({ error: "Missing required headers" }, 400);
    }
    const clientIp = ip ?? "unknown";

    const turnstile = await verifyTurnstile(prepared.turnstileSecret, validated.token, clientIp);
    if (turnstile !== "ok") {
      return c.json(
        { error: "CAPTCHA verification failed" },
        turnstile === "unreachable" ? 502 : 400,
      );
    }

    const email = normalizeEmail(validated.email);
    const rateLimit = await checkSubscribeRateLimit(c.env.RATE_LIMIT_KV, clientIp, email);
    if (!rateLimit.allowed) {
      return c.json({ error: "Too many requests", retryAfter: rateLimit.retryAfterSec }, 429, {
        "Retry-After": String(rateLimit.retryAfterSec),
      });
    }

    return await storeSubscriber(c, email);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({ error: error.issues[0]?.message ?? "Validation error" }, 400);
    }
    // why: a subscriber email must never reach the logs.
    console.error("Subscribe error:", error instanceof Error ? error.message : "unknown");
    return c.json({ error: "Internal server error" }, 500);
  }
});

export default app;
