import type { ImageMetadata } from "astro";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export interface CoverImage {
  readonly src: string;
  readonly width: number;
  readonly height: number;
}

const srcDir = path.resolve(fileURLToPath(import.meta.url), "..");
const contentDir = process.env.CONTENT_DIR || path.resolve(srcDir, "../../../../content/posts");
const manifestPath = path.resolve(contentDir, "..", "media-manifest.json");

export const mediaManifest: Record<string, { width: number; height: number }> = fs.existsSync(
  manifestPath,
)
  ? JSON.parse(fs.readFileSync(manifestPath, "utf-8"))
  : {};

const stagingMediaDir = path.resolve(srcDir, "../../../../content-staging/posts/media");

function coverVersion(name: string): number | undefined {
  for (const dir of [path.resolve(contentDir, "media"), stagingMediaDir]) {
    const file = path.join(dir, name);
    if (fs.existsSync(file)) return Math.floor(fs.statSync(file).mtimeMs);
  }
  return undefined;
}

export function normalizeCover(
  cover: ImageMetadata | string | undefined,
  manifest?: Record<string, { width: number; height: number }> | null,
): CoverImage | undefined {
  if (cover == null) return undefined;

  if (typeof cover === "string") {
    // A cover written as "./media/photo.jpg" is served from /media/photo.jpg
    // by the content-media integration; it must be absolute so the same
    // source works on the home page and under /posts/<slug>.
    const relative = cover.startsWith("./") || cover.startsWith("../");
    const name = cover.split("/").pop() ?? "";
    const src = relative ? `/media/${name}` : cover;
    // The file's timestamp busts any stale 404 the browser cached for the
    // same name while covers were broken.
    const version = relative ? coverVersion(name) : undefined;
    const dims = (manifest ?? mediaManifest)?.[cover] ?? (manifest ?? mediaManifest)?.[src];
    return {
      src: version ? `${src}?v=${version}` : src,
      width: dims?.width ?? 1280,
      height: dims?.height ?? 720,
    };
  }

  return {
    src: cover.src,
    width: cover.width,
    height: cover.height,
  };
}
