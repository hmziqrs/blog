import { describe, expect, test } from "bun:test";
import { gmailConfig } from "#src/clients/gmail";
import { analyzeCompatibility } from "#src/utils/compatibility";
import { filterHtml } from "#src/utils/css-filter";

const styled = (css: string) => `<style>${css}</style><p>Hi</p>`;

describe("Gmail style blocks", () => {
  test.each([".x { position: absolute; }", "a:hover { position: absolute; }"])("drops the position in %s", (css) => {
    expect(filterHtml(styled(css), gmailConfig).html).not.toContain("absolute");
    expect(analyzeCompatibility(styled(css), gmailConfig).issues.map((issue) => issue.property)).toEqual(["position"]);
  });

  test("keeps the selector and the declarations Gmail supports", () => {
    expect(filterHtml(styled("a:hover { color: red; }"), gmailConfig).html).toBe(styled("a:hover { color: red; }"));
  });
});
