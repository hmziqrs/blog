import { describe, expect, test } from "vitest";
import { normalizeEmail } from "../src/lib/email";
import { sendSchema, timingSafeEqual } from "../src/modules/newsletter/routes/send";
import { subscribeSchema } from "../src/modules/newsletter/routes/subscribe";
import { unsubscribeSchema } from "../src/modules/newsletter/routes/unsubscribe";

describe("normalizeEmail", () => {
  test("lowercases the address", () => {
    expect(normalizeEmail("User@Example.COM")).toBe("user@example.com");
  });

  test("strips plus-addressing", () => {
    expect(normalizeEmail("user+tag@gmail.com")).toBe("user@gmail.com");
  });

  test("strips dots in local part for gmail", () => {
    expect(normalizeEmail("u.s.e.r@gmail.com")).toBe("user@gmail.com");
  });

  test("strips both plus-addressing and dots for gmail", () => {
    expect(normalizeEmail("u.s.e.r+tag@gmail.com")).toBe("user@gmail.com");
  });

  test("strips dots for googlemail.com too", () => {
    expect(normalizeEmail("u.s.e.r@googlemail.com")).toBe("user@googlemail.com");
  });

  test("strips plus-addressing for any domain", () => {
    expect(normalizeEmail("user+tag@outlook.com")).toBe("user@outlook.com");
    expect(normalizeEmail("user+tag@hotmail.com")).toBe("user@hotmail.com");
    expect(normalizeEmail("user+tag@example.com")).toBe("user@example.com");
  });

  test("handles no-plus address unchanged except case", () => {
    expect(normalizeEmail("Alice@Example.COM")).toBe("alice@example.com");
  });

  test("trims whitespace", () => {
    expect(normalizeEmail("  user@example.com  ")).toBe("user@example.com");
  });
});

describe("subscribe schema", () => {
  test("accepts valid payload", () => {
    expect(() =>
      subscribeSchema.parse({ email: "user@example.com", token: "abc123" }),
    ).not.toThrow();
  });

  test("rejects missing token", () => {
    expect(() => subscribeSchema.parse({ email: "user@example.com", token: "" })).toThrow();
  });

  test("rejects invalid email", () => {
    expect(() => subscribeSchema.parse({ email: "notanemail", token: "abc" })).toThrow();
  });

  test("accepts non-empty honeypot (handled by route, not schema)", () => {
    expect(() =>
      subscribeSchema.parse({ email: "user@example.com", token: "abc", honeypot: "filled" }),
    ).not.toThrow();
  });

  test("accepts empty honeypot", () => {
    expect(() =>
      subscribeSchema.parse({ email: "user@example.com", token: "abc", honeypot: "" }),
    ).not.toThrow();
  });
});

describe("unsubscribe schema", () => {
  test("accepts valid token", () => {
    expect(() => unsubscribeSchema.parse({ token: "some-uuid" })).not.toThrow();
  });

  test("rejects empty token", () => {
    expect(() => unsubscribeSchema.parse({ token: "" })).toThrow();
  });

  test("rejects missing token", () => {
    expect(() => unsubscribeSchema.parse({})).toThrow();
  });
});

describe("send schema", () => {
  test("accepts valid payload", () => {
    expect(() =>
      sendSchema.parse({
        slug: "hello-world",
        subject: "Hello World",
        htmlBody: "<p>Hi</p>",
      }),
    ).not.toThrow();
  });

  test("accepts optional force boolean", () => {
    expect(() =>
      sendSchema.parse({
        slug: "hello-world",
        subject: "Hello World",
        htmlBody: "<p>Hi</p>",
        force: true,
      }),
    ).not.toThrow();
  });

  test("rejects invalid slug format", () => {
    expect(() =>
      sendSchema.parse({
        slug: "Hello World",
        subject: "Hello World",
        htmlBody: "<p>Hi</p>",
      }),
    ).toThrow();
  });

  test("rejects missing required fields", () => {
    expect(() => sendSchema.parse({ slug: "hello-world" })).toThrow();
  });
});

describe("timingSafeEqual", () => {
  test("equal strings return true", async () => {
    expect(await timingSafeEqual("secret123", "secret123")).toBe(true);
  });

  test("equal UTF-8 strings return true", async () => {
    expect(await timingSafeEqual("sëcrét-🔑", "sëcrét-🔑")).toBe(true);
  });

  test("unequal same-length strings return false", async () => {
    expect(await timingSafeEqual("secret123", "secret124")).toBe(false);
    expect(await timingSafeEqual("aaaaaaaa", "bbbbbbbb")).toBe(false);
  });

  test("unequal length strings return false", async () => {
    expect(await timingSafeEqual("short", "longer string")).toBe(false);
    expect(await timingSafeEqual("longer string", "short")).toBe(false);
  });

  test("empty strings are equal", async () => {
    expect(await timingSafeEqual("", "")).toBe(true);
  });

  test("empty vs non-empty returns false", async () => {
    expect(await timingSafeEqual("", "x")).toBe(false);
    expect(await timingSafeEqual("x", "")).toBe(false);
  });
});
