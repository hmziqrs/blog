import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import path from "node:path";
import { routes } from "#src/config/site";
import { sitemapEntries } from "#src/utils/sitemap";

const entries = sitemapEntries({
  posts: [{ id: "hello", data: { date: new Date("2026-05-10"), updated: new Date("2026-06-01") } }],
  categories: ["Engineering"],
  tags: ["rust"],
  issues: ["first"],
  pages: ["contact", "privacy", "terms"],
});
const paths = entries.map((entry) => entry.path);
const excluded = [routes.apiDocs, "/newsletter/unsubscribe/", "/404/", "/500/"];

function staticPagePaths() {
  const pagesDir = path.resolve(import.meta.dir, "../pages");
  return readdirSync(pagesDir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".astro") && !file.includes("["))
    .map((file) => file.replace(/\.astro$/, "").replace(/(^|\/)index$/, ""))
    .map((file) => (file ? `/${file}/` : "/"));
}

describe("sitemapEntries", () => {
  test("leaves out the pages that stay out of search", () => {
    for (const excludedPath of [...excluded, routes.newsletter]) expect(paths).not.toContain(excludedPath);
  });

  test("lists every other static page", () => {
    const listed = staticPagePaths().filter((page) => !excluded.includes(page) && page !== routes.newsletter);
    for (const page of listed) expect(paths).toContain(page);
  });

  test("lists posts, taxonomy pages and newsletter issues", () => {
    for (const expected of ["/posts/hello/", "/category/engineering/", "/tags/rust/", "/newsletter/first/"]) {
      expect(paths).toContain(expected);
    }
  });

  test("dates a post by its last update", () => {
    expect(entries.find((entry) => entry.path === "/posts/hello/")?.lastmod).toBe("2026-06-01");
  });
});
