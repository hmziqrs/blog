import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildR2Key, reverseR2Key, rewriteCollections, rewriteImageRefs } from "../media-pipeline.ts";

describe("buildR2Key", () => {
  test("builds R2 key for flat and nested media paths", () => {
    const repoRoot = path.resolve(import.meta.dir, "../..");
    expect(buildR2Key(path.join(repoRoot, "content/posts/media/hero.jpg"), "abcdef1234567890")).toBe(
      "posts/hero-abcdef12.jpg",
    );
    expect(buildR2Key(path.join(repoRoot, "content/posts/media/vespervale/cover.jpg"), "1234567890abcdef")).toBe(
      "posts/vespervale/cover-12345678.jpg",
    );
  });
});

describe("reverseR2Key", () => {
  test("reverses flat and nested R2 keys with default content dir", () => {
    expect(reverseR2Key("posts/foo-abc12345.jpg")).toBe("content/posts/media/foo.jpg");
    expect(reverseR2Key("posts/vespervale/cover-abc12345.jpg")).toBe("content/posts/media/vespervale/cover.jpg");
    expect(reverseR2Key("newsletters/2026/hero-abc12345.png")).toBe("content/newsletters/media/2026/hero.png");
  });

  test("parameterizes content directory", () => {
    expect(reverseR2Key("posts/foo-abc12345.jpg", "content-staging")).toBe("content-staging/posts/media/foo.jpg");
    expect(reverseR2Key("posts/vespervale/cover-abc12345.jpg", "content-staging/")).toBe(
      "content-staging/posts/media/vespervale/cover.jpg",
    );
  });

  test("returns null for invalid keys", () => {
    expect(reverseR2Key("posts/no-hash.jpg")).toBeNull();
    expect(reverseR2Key("orphan-abc12345.jpg")).toBeNull();
  });
});

describe("rewriteImageRefs", () => {
  test("rewrites nested and flat media paths in the body and leaves the cover for the site build to optimize", () => {
    const replacements = new Map<string, string>([
      ["vespervale/cover.jpg", "https://r2.example.com/posts/vespervale/cover-11111111.jpg"],
      ["vespervale/kimi-day.jpg", "https://r2.example.com/posts/vespervale/kimi-day-22222222.jpg"],
      ["flat.jpg", "https://r2.example.com/posts/flat-33333333.jpg"],
    ]);

    const input = [
      "---",
      'title: "Test"',
      'cover: "./media/vespervale/cover.jpg"',
      "---",
      "",
      "![Kimi](./media/vespervale/kimi-day.jpg)",
      "![Flat](./media/flat.jpg)",
      "![External](https://other.example.com/vespervale/cover.jpg)",
      "![Root](/images/flat.jpg)",
    ].join("\n");

    const output = rewriteImageRefs(input, replacements);
    expect(output).toContain('cover: "./media/vespervale/cover.jpg"');
    expect(output).toContain("![Kimi](https://r2.example.com/posts/vespervale/kimi-day-22222222.jpg)");
    expect(output).toContain("![Flat](https://r2.example.com/posts/flat-33333333.jpg)");
    expect(output).toContain("![External](https://other.example.com/vespervale/cover.jpg)");
    expect(output).toContain("![Root](/images/flat.jpg)");
  });
});

describe("rewriteCollections", () => {
  test("carries posts, newsletter issues and their media into the build content", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "blog-rewrite-test-"));
    const source = path.join(root, "content");
    const target = path.join(root, "out");
    try {
      for (const collection of ["posts", "newsletters"]) {
        fs.mkdirSync(path.join(source, collection, "media", "nested"), { recursive: true });
        fs.writeFileSync(path.join(source, collection, "media", "nested", "cover.jpg"), collection);
        fs.writeFileSync(
          path.join(source, collection, "one.md"),
          '---\ntitle: "One"\n---\n\n![Hero](./media/hero.jpg)\n',
        );
      }
      rewriteCollections(source, target, new Map([["hero.jpg", "https://r2.example.com/hero.jpg"]]));
      for (const collection of ["posts", "newsletters"]) {
        expect(fs.readFileSync(path.join(target, collection, "one.md"), "utf8")).toContain(
          "![Hero](https://r2.example.com/hero.jpg)",
        );
        expect(fs.readFileSync(path.join(target, collection, "media", "nested", "cover.jpg"), "utf8")).toBe(collection);
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
