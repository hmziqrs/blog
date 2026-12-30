import { appendFileSync, readFileSync } from "node:fs";

export type Git = (args: string[]) => { ok: boolean; stdout: string };

type Changes = { content: boolean; release: boolean; newsletters: string[] };

type DetectInput = {
  before: string;
  sha: string;
  changelog: string;
  git: Git;
  rerun: boolean;
  warn: (message: string) => void;
};

const NOTHING: Changes = { content: false, release: false, newsletters: [] };
const ISSUE_FILE = /^content\/newsletters\/([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
const NO_COMMIT = /^0*$/;
const UNKNOWN_BASE_ADVICE =
  "No prod deploy or newsletter send was started. Run `bun run ci:web-prod` or `bun run ci:api-prod` if needed, and `bun run newsletter:send <slug>` for a new issue.";
const ACCEPT_ADVICE = "Then re-run the failed jobs to make this commit the new base.";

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

function ensureCommit(git: Git, sha: string): boolean {
  if (hasCommit(git, sha)) return true;
  git(["fetch", "--no-tags", "--depth=1", "origin", sha]);
  return hasCommit(git, sha);
}

function changedFiles(git: Git, options: string[], range: [string, string], paths: string[]): string[] {
  const diff = git(["diff", "--name-only", "-z", ...options, ...range, "--", ...paths]);
  if (!diff.ok) throw new Error(`git diff ${range.join(" ")} failed`);
  return diff.stdout.split("\0").filter(Boolean);
}

function issueSlug(file: string): string {
  const slug = file.match(ISSUE_FILE)?.[1];
  if (!slug) throw new Error(`${file} needs a lowercase name with hyphens, such as my-issue.md`);
  return slug;
}

export function detectChanges({ before, sha, changelog, git, rerun, warn }: DetectInput): Changes {
  if (NO_COMMIT.test(before) || !ensureCommit(git, before)) {
    const problem = `Cannot diff against the last passing commit "${before}". ${UNKNOWN_BASE_ADVICE}`;
    if (!rerun) throw new Error(`${problem} ${ACCEPT_ADVICE}`);
    warn(problem);
    return NOTHING;
  }
  const files = changedFiles(git, ["--no-renames"], [before, sha], []);
  const issues = changedFiles(git, ["--find-renames", "--diff-filter=A"], [before, sha], ["content/newsletters/*.md"]);
  const previous = git(["show", `${before}:CHANGELOG.md`]);
  const wasVersion = newestVersion(previous.ok ? previous.stdout : "");
  return {
    content: files.some((file) => file.startsWith("content/")),
    release: files.includes("CHANGELOG.md") && newestVersion(changelog) !== wasVersion,
    newsletters: issues.map(issueSlug),
  };
}

const runGit: Git = (args) => {
  const result = Bun.spawnSync(["git", ...args], { stderr: "inherit" });
  return { ok: result.success, stdout: result.stdout.toString() };
};

if (import.meta.main) {
  const { BEFORE = "", GITHUB_SHA, GITHUB_OUTPUT, GITHUB_RUN_ATTEMPT } = process.env;
  if (!GITHUB_SHA || !GITHUB_OUTPUT) throw new Error("GITHUB_SHA and GITHUB_OUTPUT are required");
  let changes: Changes;
  try {
    changes = detectChanges({
      before: BEFORE,
      sha: GITHUB_SHA,
      changelog: readFileSync("CHANGELOG.md", "utf8"),
      git: runGit,
      rerun: Number(GITHUB_RUN_ATTEMPT) > 1,
      warn: (message) => console.log(`::warning::${message}`),
    });
  } catch (error) {
    console.log(`::error::${error instanceof Error ? error.message : "unknown"}`);
    process.exit(1);
  }
  const output = `content=${changes.content}\nrelease=${changes.release}\nnewsletters=${changes.newsletters.join(" ")}\n`;
  console.log(output);
  appendFileSync(GITHUB_OUTPUT, output);
}
