export type Run = { run_number: number; conclusion: string | null; html_url: string };

export type Get = (url: string, init: { headers: Record<string, string> }) => Promise<Response>;

type GuardInput = { apiUrl: string; repository: string; token: string; runNumber: number; get: Get };

const DEPLOYING_EVENTS = ["push", "workflow_dispatch"];
const RAN_NOTHING = new Set(["cancelled", "skipped"]);

export async function findNewerRun({
  apiUrl,
  repository,
  token,
  runNumber,
  get,
}: GuardInput): Promise<Run | undefined> {
  const headers = { accept: "application/vnd.github+json", authorization: `Bearer ${token}` };
  const lists = await Promise.all(
    DEPLOYING_EVENTS.map(async (event) => {
      const query = `branch=master&status=completed&event=${event}&per_page=100`;
      const response = await get(`${apiUrl}/repos/${repository}/actions/workflows/ci.yml/runs?${query}`, { headers });
      if (!response.ok) throw new Error(`Listing CI runs failed with HTTP ${response.status}`);
      const body = (await response.json()) as { workflow_runs: Run[] };
      return body.workflow_runs;
    }),
  );
  return lists.flat().find((run) => run.run_number > runNumber && !RAN_NOTHING.has(run.conclusion ?? ""));
}

if (import.meta.main) {
  const { GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_TOKEN, GITHUB_RUN_NUMBER } = process.env;
  if (!GITHUB_API_URL || !GITHUB_REPOSITORY || !GITHUB_TOKEN || !GITHUB_RUN_NUMBER) {
    throw new Error("GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_TOKEN and GITHUB_RUN_NUMBER are required");
  }
  const newer = await findNewerRun({
    apiUrl: GITHUB_API_URL,
    repository: GITHUB_REPOSITORY,
    token: GITHUB_TOKEN,
    runNumber: Number(GITHUB_RUN_NUMBER),
    get: fetch,
  });
  if (newer) {
    console.log(
      `::error::A newer CI run already finished on master (${newer.html_url}), so this older commit is not deployed. Start a new run with \`bun run ci:staging\`, \`ci:web-prod\` or \`ci:api-prod\`.`,
    );
    process.exit(1);
  }
}
