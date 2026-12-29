import { describe, expect, test } from "bun:test";
import { findNewerRun, type Run } from "../ci-deploy-guard.ts";

function run(run_number: number, conclusion = "success"): Run {
  return { run_number, conclusion, html_url: `https://example.test/${run_number}` };
}

function find(pushes: Run[], dispatches: Run[] = [], status = 200) {
  return findNewerRun({
    apiUrl: "https://api.example.test",
    repository: "owner/repo",
    token: "test",
    runNumber: 10,
    get: (url) => {
      const workflow_runs = url.includes("event=push") ? pushes : dispatches;
      return Promise.resolve(Response.json({ workflow_runs }, { status }));
    },
  });
}

describe("findNewerRun", () => {
  test("allows a run when only older runs have finished", async () => {
    expect(await find([run(9)], [run(8)])).toBeUndefined();
  });

  test("refuses when a newer push or dispatch already finished", async () => {
    expect((await find([run(11, "failure")]))?.run_number).toBe(11);
    expect((await find([], [run(12)]))?.run_number).toBe(12);
  });

  test("ignores newer runs that were cancelled or skipped while waiting", async () => {
    expect(await find([run(11, "cancelled"), run(12, "skipped")])).toBeUndefined();
  });

  test("fails closed when the runs cannot be listed", async () => {
    await expect(find([], [], 500)).rejects.toThrow("HTTP 500");
  });
});
