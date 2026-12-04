import path from "node:path";
import { resolveContentRoot } from "./content-dir";

/**
 * CONTENT_DIR overrides. Otherwise production reads content/ and dev reads
 * content-staging/, both next to the Markdown files.
 */
export function mediaDir(): string {
  return path.join(resolveContentRoot(), "posts", "media");
}
