import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function findMonorepoRoot(): string {
  const candidates: string[] = [];
  try {
    candidates.push(path.dirname(fileURLToPath(import.meta.url)));
  } catch {
    // Non-file import.meta.url fallback to process.cwd()
  }
  candidates.push(process.cwd());

  for (const start of candidates) {
    let dir = path.resolve(start);
    while (true) {
      if (fs.existsSync(path.join(dir, "site.config.ts"))) {
        return dir;
      }
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }

  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
}

export const monorepoRoot = findMonorepoRoot();

export function isDevMode(): boolean {
  if (typeof import.meta.env?.DEV === "boolean") {
    return import.meta.env.DEV;
  }
  return process.env.NODE_ENV !== "production";
}

/**
 * Resolves the active content root directory.
 * Uses CONTENT_DIR (relative to monorepo root, or absolute) when set;
 * otherwise content-staging/ in dev and content/ in production.
 */
export function resolveContentRoot(): string {
  const envDir = process.env.CONTENT_DIR;
  if (envDir) {
    return path.resolve(monorepoRoot, envDir);
  }
  return path.join(monorepoRoot, isDevMode() ? "content-staging" : "content");
}
