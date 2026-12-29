import { describe, expect, test } from "bun:test";
import { withPreloads } from "#root/preload-headers.ts";

const headers = "/*\n  X-Frame-Options: SAMEORIGIN\n\n/_astro/*\n  Cache-Control: immutable\n";
const assets = [
  "prose.a1.css",
  "BaseLayout.b2.css",
  "onest-latin-ext-wght-normal.c3.woff2",
  "onest-latin-wght-normal.d4.woff2",
];

describe("withPreloads", () => {
  test("announces the site stylesheet and the Latin font on every page", () => {
    expect(withPreloads(headers, assets).split("\n").slice(0, 4)).toEqual([
      "/*",
      "  Link: </_astro/BaseLayout.b2.css>; rel=preload; as=style",
      "  Link: </_astro/onest-latin-wght-normal.d4.woff2>; rel=preload; as=font; type=font/woff2; crossorigin",
      "  X-Frame-Options: SAMEORIGIN",
    ]);
  });

  test("fails the build when a preloaded asset is renamed", () => {
    expect(() => withPreloads(headers, ["prose.a1.css"])).toThrow("BaseLayout");
  });
});
