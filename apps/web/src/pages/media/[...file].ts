import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { APIRoute } from "astro";

export const prerender = true;

const mime: Record<string, string> = {
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

/**
 * Post covers live next to the Markdown files, outside `src`. This route
 * serves them as `/media/<file>` in dev and emits the same files at build,
 * so a cover written as `./media/photo.jpg` works on the home page and under
 * `/posts/<slug>` without copying anything into `public/`.
 */
function mediaDir(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(here, "../../../../..");
  const envDir = process.env.CONTENT_DIR;
  const contentRoot = envDir
    ? path.isAbsolute(envDir)
      ? envDir
      : path.join(repoRoot, envDir)
    : path.join(repoRoot, process.env.NODE_ENV === "production" ? "content" : "content-staging");
  return path.join(contentRoot, "posts", "media");
}

export function getStaticPaths() {
  const dir = mediaDir();
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => ({ params: { file: entry.name } }));
}

export const GET: APIRoute = ({ params }) => {
  const name = path.basename(params.file ?? "");
  const file = path.join(mediaDir(), name);
  if (!name || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(fs.readFileSync(file), {
    headers: {
      "Content-Type": mime[path.extname(file).toLowerCase()] ?? "application/octet-stream",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
