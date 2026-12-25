import type { Context } from "hono";
import type { Bindings } from "@/src/env";

export function isJsonRequest(header: string | null): boolean {
  return ((header ?? "").split(";").at(0) ?? "").trim() === "application/json";
}

export function requireClientIp(c: Context<{ Bindings: Bindings }>): string | Response {
  const ip = c.req.header("CF-Connecting-IP");
  if (!ip && c.env.ENVIRONMENT === "production") {
    return c.json({ error: "Missing required headers" }, 400);
  }
  return ip ?? "unknown";
}
