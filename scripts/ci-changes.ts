import { appendFileSync, readFileSync } from "node:fs";

export type Git = (args: string[]) => { ok: boolean; stdout: string };

export type Changes = { content: boolean; release: boolean };

type DetectInput = {
  before: string;
  sha: string;
  changelog: string;
  git: Git;
  warn: (message: string) => void;
};

const NOTHING: Changes = { content: false, release: false };
const NO_COMMIT = /^0*$/;
const UNKNOWN_BASE_ADVICE =
  "No prod deploy was triggered; run `bun run ci:web-prod` or `bun run ci:api-prod` if needed.";

export function newestVersion(changelog: string): string {
  const heading = changelog.split("\n").find((line) => /^## \[?[0-9]/.test(line)) ?? "";
  return heading
    .trimEnd()
    .replace(/^## \[?/, "")
    .replace(/\]? - .*$/, "")
    .replace(/\]$/, "");
}

function hasCommit(git: Git, sha: string): boolean {
  return git(["cat-file", "-e", `${sha}^{commit}`]).ok;
}

function isReachable(git: Git, sha: string): boolean {
  if (hasCommit(git, sha)) return true;
  git(["fetch", "--no-tags", "--depth=1", "origin", sha]);
  return hasCommit(git, sha);
}

export function detectChanges({ before, sha, changelog, git, warn }: DetectInput): Changes {
  if (NO_COMMIT.test(before) || !isReachable(git, before)) {
    warn(`Cannot diff against the previous commit "${before}". ${UNKNOWN_BASE_ADVICE}`);
    return NOTHING;
  }
  const diff = git(["diff", "--name-only", "--no-renames", "-z", before, sha]);
  if (!diff.ok) throw new Error(`git diff ${before} ${sha} failed`);
  const files = diff.stdout.split("\0").filter(Boolean);
  const previous = git(["show", `${before}:CHANGELOG.md`]);
  const wasVersion = newestVersion(previous.ok ? previous.stdout : "");
  return {
    content: files.some((file) => file.startsWith("content/")),
    release: files.includes("CHANGELOG.md") && newestVersion(changelog) !== wasVersion,
  };
}

const runGit: Git = (args) => {
  const result = Bun.spawnSync(["git", ...args], { stderr: "inherit" });
  return { ok: result.success, stdout: result.stdout.toString() };
};

function readChangelog(): string {
  try {
    return readFileSync("CHANGELOG.md", "utf8");
  } catch {
    return "";
  }
}

if (import.meta.main) {
  const { BEFORE = "", GITHUB_SHA, GITHUB_OUTPUT } = process.env;
  if (!GITHUB_SHA || !GITHUB_OUTPUT) throw new Error("GITHUB_SHA and GITHUB_OUTPUT are required");
  const changes = detectChanges({
    before: BEFORE,
    sha: GITHUB_SHA,
    changelog: readChangelog(),
    git: runGit,
    warn: (message) => console.log(`::warning::${message}`),
  });
  const output = `content=${changes.content}\nrelease=${changes.release}\n`;
  console.log(output);
  appendFileSync(GITHUB_OUTPUT, output);
}
