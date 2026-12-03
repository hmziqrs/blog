import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Where post covers live: next to the Markdown files, outside `src`.
 * CONTENT_DIR wins; otherwise production builds read content/ and dev reads
 * content-staging/.
 */
export function mediaDir(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(here, "../../../..");
  const envDir = process.env.CONTENT_DIR;
  const contentRoot = envDir
    ? path.isAbsolute(envDir)
      ? envDir
      : path.join(repoRoot, envDir)
    : path.join(repoRoot, process.env.NODE_ENV === "production" ? "content" : "content-staging");
  return path.join(contentRoot, "posts", "media");
}
