import { describe, expect, test } from "bun:test";
import { detectChanges, newestVersion, type Git } from "../ci-changes.ts";

const RELEASED = "## [Unreleased]\n\n## [0.0.2] - 2026-02-02\n\n## [0.0.1] - 2026-01-01\n";
const PREVIOUS = "## [Unreleased]\n\n## [0.0.1] - 2026-01-01\n";

type Repo = { files?: string[]; added?: string[]; previous?: string; missing?: boolean; fetchable?: boolean };

function fakeGit({ files = [], added = [], previous = PREVIOUS, missing = false, fetchable = false }: Repo): Git {
  let present = !missing;
  return ([command, ...args]) => {
    if (command === "cat-file") return { ok: present, stdout: "" };
    if (command === "fetch") {
      present = present || fetchable;
      return { ok: fetchable, stdout: "" };
    }
    if (command === "diff") {
      const listed = args.includes("--diff-filter=A") ? added : files;
      return { ok: true, stdout: listed.map((file) => `${file}\0`).join("") };
    }
    return { ok: true, stdout: previous };
  };
}

function detect(repo: Repo, changelog = RELEASED, before = "abc123", rerun = false) {
  const warnings: string[] = [];
  const changes = detectChanges({
    before,
    sha: "def456",
    changelog,
    git: fakeGit(repo),
    rerun,
    warn: (message) => warnings.push(message),
  });
  return { ...changes, warnings: warnings.length };
}

describe("newestVersion", () => {
  test("skips Unreleased and reads the first numbered heading", () => {
    expect(newestVersion(RELEASED)).toBe("0.0.2");
    expect(newestVersion("## 1.2.0 - 2026-01-01\r\n")).toBe("1.2.0");
    expect(newestVersion("## [1.2.0]\n")).toBe("1.2.0");
    expect(newestVersion("## [Unreleased]\n")).toBe("");
  });
});

describe("detectChanges", () => {
  test("releases on a new newest version", () => {
    expect(detect({ files: ["CHANGELOG.md"] })).toEqual({
      content: false,
      release: true,
      newsletters: [],
      warnings: 0,
    });
  });

  test("does not release on edits that keep the newest version", () => {
    expect(detect({ files: ["CHANGELOG.md"], previous: RELEASED }).release).toBe(false);
  });

  test("ignores the version when CHANGELOG.md did not change", () => {
    expect(detect({ files: ["apps/web/src/a.ts"] }).release).toBe(false);
  });

  test("flags content/ but not content-staging/", () => {
    expect(detect({ files: ["content/posts/a.md"] }).content).toBe(true);
    expect(detect({ files: ["content-staging/posts/a.md", "docs/content/a.md"] }).content).toBe(false);
  });

  test("lists the slugs of added newsletter issues", () => {
    const added = ["content/newsletters/hello.md", "content/newsletters/may-2026.md"];
    expect(detect({ files: added, added }).newsletters).toEqual(["hello", "may-2026"]);
    expect(detect({ files: added }).newsletters).toEqual([]);
  });

  test("rejects an issue file whose name the API would refuse", () => {
    const added = ["content/newsletters/May Issue.md"];
    expect(() => detect({ files: added, added })).toThrow("May Issue.md needs a lowercase name");
  });

  const unknownBases: [string, Repo, string][] = [
    ["there is no previous commit", {}, ""],
    ["the previous commit is all zeros", {}, "0".repeat(40)],
    ["the previous commit cannot be fetched", { missing: true }, "abc123"],
  ];

  test.each(unknownBases)("fails when %s", (_name, repo, before) => {
    expect(() => detect(repo, RELEASED, before)).toThrow("No prod deploy or newsletter send was started");
  });

  test.each(unknownBases)("triggers nothing and warns on a re-run when %s", (_name, repo, before) => {
    const result = detect({ ...repo, files: ["content/a.md", "CHANGELOG.md"] }, RELEASED, before, true);
    expect(result).toEqual({ content: false, release: false, newsletters: [], warnings: 1 });
  });

  test("diffs normally once a force-pushed-away commit is fetched", () => {
    expect(detect({ files: ["content/a.md"], missing: true, fetchable: true }).content).toBe(true);
  });
});
