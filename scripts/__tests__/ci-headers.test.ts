import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";

const text = readFileSync(path.join(import.meta.dir, "../../apps/web/public/_headers"), "utf8");

const rules = text
  .trim()
  .split(/\n\s*\n/)
  .map((block) => {
    const [pattern = "", ...lines] = block.split("\n").map((line) => line.trim());
    const detached = lines.filter((line) => line.startsWith("! ")).map((line) => line.slice(2));
    const headers = new Map(
      lines
        .filter((line) => !line.startsWith("! "))
        .map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1).trim()]),
    );
    return { pattern, detached, headers };
  });

function directives(pattern: string): Map<string, string[]> {
  const policy = rules.find((rule) => rule.pattern === pattern)?.headers.get("Content-Security-Policy") ?? "";
  return new Map(
    policy.split(";").map((directive) => {
      const [name = "", ...sources] = directive.trim().split(" ");
      return [name, sources];
    }),
  );
}

describe("_headers", () => {
  test("stays within Cloudflare's static asset limits", () => {
    expect(rules.length).toBeLessThanOrEqual(100);
    expect(Math.max(...text.split("\n").map((line) => line.length))).toBeLessThanOrEqual(2000);
  });

  test("detaches every header that /* sets before overriding it", () => {
    const [base, ...overrides] = rules;
    expect(base?.pattern).toBe("/*");
    for (const rule of overrides) {
      const inherited = [...rule.headers.keys()].filter((name) => base?.headers.has(name));
      expect({ pattern: rule.pattern, detached: rule.detached }).toMatchObject({
        detached: expect.arrayContaining(inherited),
      });
    }
  });

  test("lets only the staging site call the staging API", () => {
    const stagingApi = "https://hmziqblog-api-staging.hmziq.workers.dev";
    const site = directives("/*");
    const staging = directives("https://blog-staging.hmziq.rs/*");
    expect(site.get("connect-src")).not.toContain(stagingApi);
    expect(staging.get("connect-src")?.filter((source) => source !== stagingApi)).toEqual(site.get("connect-src"));
    expect([...staging.keys()]).toEqual([...site.keys()]);
  });

  test("gives /api-docs the site policy plus the Scalar hosts only", () => {
    const site = directives("/*");
    const docs = directives("/api-docs*");
    const added = [...docs].flatMap(([name, sources]) =>
      sources.filter((source) => !site.get(name)?.includes(source)).map((source) => `${name} ${source}`),
    );
    expect(added).toEqual(["script-src https://cdn.jsdelivr.net", "connect-src https://proxy.scalar.com"]);
    expect([...docs.keys()]).toEqual([...site.keys()]);
  });
});
