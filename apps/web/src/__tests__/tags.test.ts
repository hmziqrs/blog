import { describe, expect, test } from "bun:test";
import { indexPosts } from "#src/utils/posts";

describe("published archive", () => {
  test("excludes drafts and groups each post once per term, newest first", () => {
    const older = { data: { date: new Date("2026-01-01"), category: "Tools", tags: ["web dev", "astro", "astro"] } };
    const newer = { data: { date: new Date("2026-03-01"), category: "Tools", tags: ["astro"] } };
    const draft = { data: { ...older.data, draft: true, category: "Hidden", tags: ["secret"] } };
    const untagged = { data: { ...older.data, category: "Notes", tags: [] } };
    const archive = indexPosts([older, draft, newer, untagged], "en");
    expect(archive.posts).toEqual([newer, older, untagged]);
    expect(archive.tags).toEqual([
      ["astro", [newer, older]],
      ["web dev", [older]],
    ]);
    expect(archive.categories).toEqual([
      ["Notes", [untagged]],
      ["Tools", [newer, older]],
    ]);
  });

  test("accepts an empty collection", () => {
    expect(indexPosts([], "en")).toEqual({ posts: [], tags: [], categories: [] });
  });
});
