import fs from "node:fs";
import path from "node:path";
import type { APIRoute } from "astro";
import { mediaDir } from "../../utils/media-dir";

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

function collectFiles(root: string, current = root): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const fullPath = path.join(current, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(root, fullPath));
    } else if (entry.isFile()) {
      results.push(path.relative(root, fullPath).split(path.sep).join("/"));
    }
  }
  return results;
}

/**
 * Serves post covers as `/media/<file>` in dev and emits the same files at
 * build, so a cover written as `./media/photo.jpg` (or `./media/sub/photo.jpg`)
 * works on the home page and under `/posts/<slug>` without copying anything
 * into `public/`.
 */
export function getStaticPaths() {
  const dir = mediaDir();
  if (!fs.existsSync(dir)) return [];
  return collectFiles(dir).map((file) => ({ params: { file } }));
}

export const GET: APIRoute = ({ params }) => {
  const raw = params.file ?? "";
  if (!raw || raw.includes("\0")) {
    return new Response("Not found", { status: 404 });
  }

  const baseDir = path.resolve(mediaDir());
  if (!fs.existsSync(baseDir)) {
    return new Response("Not found", { status: 404 });
  }

  const resolved = path.resolve(baseDir, raw);
  const rel = path.relative(baseDir, resolved);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
    return new Response("Not found", { status: 404 });
  }

  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    return new Response("Not found", { status: 404 });
  }

  const realBase = fs.realpathSync(baseDir);
  const realFile = fs.realpathSync(resolved);
  const realRel = path.relative(realBase, realFile);
  if (!realRel || realRel.startsWith("..") || path.isAbsolute(realRel)) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(fs.readFileSync(realFile), {
    headers: {
      "Content-Type": mime[path.extname(realFile).toLowerCase()] ?? "application/octet-stream",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
