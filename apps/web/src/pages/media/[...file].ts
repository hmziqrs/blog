import fs from "node:fs";
import path from "node:path";
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { extractMediaSubpath } from "../../utils/cover-image";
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

export async function getStaticPaths() {
  const dir = mediaDir();
  if (!fs.existsSync(dir)) return [];
  const files = collectFiles(dir);
  if (import.meta.env.DEV) return files.map((file) => ({ params: { file } }));

  // why: a cover written as "./media/photo.jpg" is served from /media/photo.jpg; dev serves every file, a build emits only those a published post's string cover names, so a draft's media never ships.
  const posts = await getCollection("posts", ({ data }) => !data.draft);
  const needed = new Set(
    posts.flatMap(({ data }) => {
      const subpath = typeof data.cover === "string" ? extractMediaSubpath(data.cover) : undefined;
      return subpath ? [subpath] : [];
    }),
  );
  return files.filter((file) => needed.has(file)).map((file) => ({ params: { file } }));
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
