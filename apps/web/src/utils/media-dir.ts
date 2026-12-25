import path from "node:path";
import { resolveContentRoot } from "./content-dir";

export function mediaDir(): string {
  return path.join(resolveContentRoot(), "posts", "media");
}
