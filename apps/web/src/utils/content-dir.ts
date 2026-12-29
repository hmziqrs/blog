import fs from "node:fs";
import path from "node:path";

function findMonorepoRoot(): string {
  let dir = process.cwd();
  while (!fs.existsSync(path.join(dir, "bun.lock"))) {
    const parent = path.dirname(dir);
    if (parent === dir)
      throw new Error(`No bun.lock above ${process.cwd()}: run the web app inside the blog repository`);
    dir = parent;
  }
  return dir;
}

export const monorepoRoot = findMonorepoRoot();

export function isDevMode(): boolean {
  if (typeof import.meta.env?.DEV === "boolean") {
    return import.meta.env.DEV;
  }
  return process.env.NODE_ENV !== "production";
}

export function resolveContentRoot(): string {
  const envDir = process.env.CONTENT_DIR;
  if (envDir) {
    return path.resolve(monorepoRoot, envDir);
  }
  return path.join(monorepoRoot, isDevMode() ? "content-staging" : "content");
}
