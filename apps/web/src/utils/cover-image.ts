import type { ImageMetadata } from "astro";
import fs from "node:fs";
import path from "node:path";
import { isDevMode, monorepoRoot, resolveContentRoot } from "./content-dir";

export interface CoverImage {
  readonly src: string;
  readonly width: number;
  readonly height: number;
}

const contentRoot = resolveContentRoot();
const manifestPath = path.resolve(contentRoot, "media-manifest.json");

export const mediaManifest: Record<string, { width: number; height: number }> = fs.existsSync(
  manifestPath,
)
  ? JSON.parse(fs.readFileSync(manifestPath, "utf-8"))
  : {};

const mediaSearchDirs = [
  ...new Set([
    path.join(contentRoot, "posts", "media"),
    ...(isDevMode()
      ? [
          path.join(monorepoRoot, "content-staging", "posts", "media"),
          path.join(monorepoRoot, "content", "posts", "media"),
        ]
      : []),
  ]),
];

const MEDIA_PREFIX_RE = /^(?:\.\.?\/media\/|\/media\/|media\/)/;

/**
 * Strips leading `./media/`, `../media/`, `/media/`, or `media/` while preserving
 * nested subdirectories (e.g. `vespervale/cover.jpg`). Returns undefined for remote URLs.
 */
export function extractMediaSubpath(cover: string): string | undefined {
  if (MEDIA_PREFIX_RE.test(cover)) {
    return cover.replace(MEDIA_PREFIX_RE, "");
  }
  if (cover.startsWith("./") || cover.startsWith("../")) {
    return cover.replace(/^(?:\.\.?\/)+/, "");
  }
  return undefined;
}

function coverVersion(subpath: string): number | undefined {
  for (const dir of mediaSearchDirs) {
    const file = path.resolve(dir, subpath);
    const rel = path.relative(dir, file);
    if (rel && !rel.startsWith("..") && !path.isAbsolute(rel) && fs.existsSync(file)) {
      return Math.floor(fs.statSync(file).mtimeMs);
    }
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
    // by the media endpoint; it must be absolute so the same source works on
    // the home page and under /posts/<slug>.
    const subpath = extractMediaSubpath(cover);
    const src = subpath ? `/media/${subpath}` : cover;
    // The file's timestamp busts any stale 404 the browser cached for the
    // same name while covers were broken.
    const version = subpath ? coverVersion(subpath) : undefined;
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
