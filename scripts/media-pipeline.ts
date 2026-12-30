import { DeleteObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { createHash } from "node:crypto";
import fs, { existsSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { imageSize } from "image-size";
import { queryD1 } from "./d1.ts";

const REPO_ROOT = path.resolve(import.meta.dir, "..");
const MEDIA_CONTENT_DIR = (process.env.MEDIA_CONTENT_DIR ?? "content").replace(/\/+$/, "");
const CONTENT_DIR = path.join(REPO_ROOT, MEDIA_CONTENT_DIR);
const mediaDirs = (contentDir: string) => [
  path.join(contentDir, "posts", "media"),
  path.join(contentDir, "newsletters", "media"),
];
const MEDIA_DIRS = mediaDirs(CONTENT_DIR);
const MAX_FILE_BYTES = 10 * 1024 * 1024;

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID ?? "";
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID ?? "";
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY ?? "";
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME ?? "";
const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL ?? "";

const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID ?? "";
const CLOUDFLARE_API_TOKEN = process.env.CLOUDFLARE_API_TOKEN ?? "";
const D1_DATABASE_ID = process.env.D1_DATABASE_ID ?? "";

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".avif"]);

function hashFile(filePath: string): string {
  const contents = fs.readFileSync(filePath);
  return createHash("sha256").update(contents).digest("hex");
}

function createR2Client(): S3Client {
  return new S3Client({
    region: "auto",
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
  });
}

export function buildR2Key(filePath: string, hash: string, contentDir = CONTENT_DIR): string {
  const rel = path.relative(contentDir, filePath).replaceAll(path.sep, "/");
  const ext = path.extname(rel);
  const stem = rel.slice(0, rel.length - ext.length);
  const cleanStem = stem.replace("/media/", "/");
  return `${cleanStem}-${hash.slice(0, 8)}${ext}`;
}

export function reverseR2Key(r2Key: string, contentDir = MEDIA_CONTENT_DIR): string | null {
  const ext = path.extname(r2Key);
  const withoutExt = r2Key.slice(0, r2Key.length - ext.length);
  const m = withoutExt.match(/^(.*)-([0-9a-f]{8})$/);
  if (!m) return null;
  const prefix = m[1] ?? "";
  const parts = prefix.split("/");
  if (parts.length < 2) return null;
  const [collection, ...rest] = parts;
  const cleanDir = contentDir.replace(/\/+$/, "");
  return `${cleanDir}/${collection}/media/${rest.join("/")}${ext}`;
}

async function indexObjects(objects: Array<{ Key?: string }>): Promise<number> {
  let indexed = 0;
  for (const obj of objects) {
    const key = obj.Key;
    if (!key) continue;
    const localPath = reverseR2Key(key);
    if (!localPath) continue;
    const r2Url = `${R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`;
    await queryD1(`INSERT OR IGNORE INTO media (local_path, r2_key, r2_url, content_hash) VALUES (?, ?, ?, '')`, [
      localPath,
      key,
      r2Url,
    ]);
    indexed++;
  }
  return indexed;
}

async function indexPrefix(client: S3Client, prefix: string): Promise<number> {
  let indexed = 0;
  let token: string | undefined;
  do {
    const res = await client.send(
      new ListObjectsV2Command({
        Bucket: R2_BUCKET_NAME,
        Prefix: prefix,
        ContinuationToken: token,
      }),
    );
    indexed += await indexObjects(res.Contents ?? []);
    token = res.NextContinuationToken;
  } while (token);
  return indexed;
}

async function syncD1FromR2(client: S3Client): Promise<void> {
  const rows = await queryD1<{ n: number }>("SELECT COUNT(*) as n FROM media");
  if ((rows[0]?.n ?? 0) > 0) return;

  console.log("  media table is empty — rebuilding from R2 listing...");

  let total = 0;
  for (const prefix of ["posts/", "newsletters/"]) total += await indexPrefix(client, prefix);

  console.log(`  rebuilt ${total} entr${total === 1 ? "y" : "ies"} from R2`);
}

type UploadResult = "uploaded" | "skipped" | "oversized";

function requireUploadEnv(): void {
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
    console.error("Missing R2 credentials. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME.");
    process.exit(1);
  }
  if (!R2_PUBLIC_URL) {
    console.error("Missing R2_PUBLIC_URL.");
    process.exit(1);
  }
  if (!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_API_TOKEN || !D1_DATABASE_ID) {
    console.error("Missing D1 credentials. Set CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, D1_DATABASE_ID.");
    process.exit(1);
  }
}

async function deleteObject(client: S3Client, key: string): Promise<boolean> {
  try {
    await client.send(new DeleteObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key }));
    return true;
  } catch (error) {
    console.warn(`  could not delete ${key} from R2: ${error instanceof Error ? error.message : "unknown error"}`);
    return false;
  }
}

async function uploadFile(client: S3Client, filePath: string): Promise<UploadResult> {
  const localPath = path.relative(REPO_ROOT, filePath);
  const stats = fs.statSync(filePath);
  if (stats.size > MAX_FILE_BYTES) {
    console.warn(`  skipped (${(stats.size / 1024 / 1024).toFixed(1)} MB > 10 MB): ${localPath}`);
    return "oversized";
  }

  const hash = hashFile(filePath);
  const rows = await queryD1<{ content_hash: string; r2_key: string }>(
    "SELECT content_hash, r2_key FROM media WHERE local_path = ?",
    [localPath],
  );
  const existing = rows[0];
  if (existing?.content_hash === hash) return "skipped";

  const r2Key = buildR2Key(filePath, hash);
  const r2Url = `${R2_PUBLIC_URL.replace(/\/$/, "")}/${r2Key}`;

  if (existing?.r2_key === r2Key) {
    await queryD1("UPDATE media SET content_hash = ? WHERE local_path = ?", [hash, localPath]);
    return "skipped";
  }

  if (existing) await deleteObject(client, existing.r2_key);

  const body = fs.readFileSync(filePath);
  const ext = path.extname(filePath);
  let width: number | null = null;
  let height: number | null = null;
  try {
    const dims = imageSize(new Uint8Array(body));
    width = dims.width ?? null;
    height = dims.height ?? null;
  } catch {
    console.warn(`  could not read the image size: ${localPath}`);
  }

  await client.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: r2Key,
      Body: body,
      ContentType: contentTypeFor(ext),
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );

  await queryD1(
    `INSERT INTO media (local_path, r2_key, r2_url, content_hash, width, height)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(local_path) DO UPDATE SET
         r2_key = excluded.r2_key,
         r2_url = excluded.r2_url,
         content_hash = excluded.content_hash,
         width = excluded.width,
         height = excluded.height,
         uploaded_at = datetime('now')`,
    [localPath, r2Key, r2Url, hash, width, height],
  );

  console.log(`  uploaded: ${localPath} → ${r2Url}`);
  return "uploaded";
}

async function upload() {
  requireUploadEnv();

  if (MEDIA_DIRS.every((d) => !existsSync(d))) {
    console.log("No media directories found. Nothing to upload.");
    return;
  }

  const client = createR2Client();
  await syncD1FromR2(client);

  const files = MEDIA_DIRS.flatMap((d) => (existsSync(d) ? scanDir(d) : []));
  const counts: Record<UploadResult, number> = { uploaded: 0, skipped: 0, oversized: 0 };
  for (const filePath of files) counts[await uploadFile(client, filePath)]++;

  const deleted = await cleanup(client);

  const parts = [`${counts.uploaded} uploaded`, `${counts.skipped} skipped`];
  if (counts.oversized > 0) parts.push(`${counts.oversized} oversized`);
  if (deleted > 0) parts.push(`${deleted} cleaned up`);
  console.log(`\nDone. ${parts.join(", ")}.`);
}

async function cleanup(client: S3Client): Promise<number> {
  const rows = await queryD1<{ local_path: string; r2_key: string }>("SELECT local_path, r2_key FROM media");

  let deleted = 0;
  for (const row of rows) {
    const absPath = path.join(REPO_ROOT, row.local_path);
    if (!existsSync(absPath) && (await deleteObject(client, row.r2_key))) {
      await queryD1("DELETE FROM media WHERE local_path = ?", [row.local_path]);
      console.log(`  removed: ${row.local_path}`);
      deleted++;
    }
  }
  return deleted;
}

type MediaRow = {
  local_path: string;
  r2_url: string;
  width: number | null;
  height: number | null;
};

function buildReplacements(rows: Array<Pick<MediaRow, "local_path" | "r2_url">>): Map<string, string> {
  const replacements = new Map<string, string>();
  const basenameCounts = new Map<string, number>();
  const byBasename = new Map<string, string>();

  const sortedRows = rows.toSorted((a, b) => {
    const aIsPost = a.local_path.replaceAll(path.sep, "/").includes("/posts/media/") ? 1 : 0;
    const bIsPost = b.local_path.replaceAll(path.sep, "/").includes("/posts/media/") ? 1 : 0;
    return aIsPost - bIsPost;
  });

  for (const row of sortedRows) {
    const normalized = row.local_path.replaceAll(path.sep, "/");
    const mediaMarker = "/media/";
    const mediaIdx = normalized.indexOf(mediaMarker);
    if (mediaIdx !== -1) {
      replacements.set(normalized.slice(mediaIdx + mediaMarker.length), row.r2_url);
    }
    const bn = path.posix.basename(normalized);
    basenameCounts.set(bn, (basenameCounts.get(bn) ?? 0) + 1);
    if (byBasename.has(bn)) {
      console.warn(`  warning: basename collision for "${bn}" — use relative paths under media/`);
    }
    byBasename.set(bn, row.r2_url);
  }

  for (const [bn, url] of byBasename) {
    if (basenameCounts.get(bn) === 1 && !replacements.has(bn)) {
      replacements.set(bn, url);
    }
  }

  return replacements;
}

export function rewriteCollections(contentDir: string, targetDir: string, replacements: Map<string, string>) {
  for (const collection of ["posts", "newsletters"]) {
    const sourceDir = path.join(contentDir, collection);
    if (!existsSync(sourceDir)) continue;
    const outDir = path.join(targetDir, collection);
    fs.mkdirSync(outDir, { recursive: true });
    const mediaDir = path.join(sourceDir, "media");
    if (existsSync(mediaDir)) fs.cpSync(mediaDir, path.join(outDir, "media"), { recursive: true });
    for (const file of fs.readdirSync(sourceDir).filter((name) => name.endsWith(".md"))) {
      const source = fs.readFileSync(path.join(sourceDir, file), "utf-8");
      fs.writeFileSync(path.join(outDir, file), rewriteImageRefs(source, replacements));
    }
  }
}

async function rewrite(outDir?: string) {
  if (!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_API_TOKEN || !D1_DATABASE_ID) {
    console.error("Missing D1 credentials. Set CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, D1_DATABASE_ID.");
    process.exit(1);
  }

  const rows = await queryD1<MediaRow>("SELECT local_path, r2_url, width, height FROM media");

  if (rows.length === 0) {
    console.error("No media entries in D1. Run `bun run media:upload` first.");
    process.exit(1);
  }

  const replacements = buildReplacements(rows);

  const targetDir = outDir ?? fs.mkdtempSync(path.join(tmpdir(), "blog-content-"));
  rewriteCollections(CONTENT_DIR, targetDir, replacements);

  const manifest: Record<string, { width: number; height: number }> = {};
  for (const row of rows) {
    if (row.width != null && row.height != null) {
      manifest[row.r2_url] = { width: row.width, height: row.height };
    }
  }
  fs.writeFileSync(path.join(targetDir, "media-manifest.json"), JSON.stringify(manifest, null, 2));

  console.log(targetDir);
}

export function localMediaReplacements(contentDir: string, publicUrl: string): Map<string, string> {
  const baseUrl = publicUrl.replace(/\/$/, "");
  const files = mediaDirs(contentDir).flatMap((dir) => (existsSync(dir) ? scanDir(dir) : []));
  return buildReplacements(
    files.map((file) => ({
      local_path: path.join(path.basename(contentDir), path.relative(contentDir, file)),
      r2_url: `${baseUrl}/${buildR2Key(file, hashFile(file), contentDir)}`,
    })),
  );
}

export function resolveReplacement(rawRef: string, replacements: Map<string, string>): string | undefined {
  const trimmed = rawRef.trim();
  if (/^(?:https?:)?\/\//i.test(trimmed) || trimmed.startsWith("/")) {
    return undefined;
  }
  const clean = trimmed.replace(/^(?:\.\.\/|\.\/)+/, "");
  const rel = clean.startsWith("media/") ? clean.slice("media/".length) : clean;
  return replacements.get(rel) ?? replacements.get(clean) ?? replacements.get(path.posix.basename(rel));
}

export function rewriteImageRefs(content: string, replacements: Map<string, string>): string {
  const fmMatch = content.match(/^---\n[\s\S]*?\n---/);
  if (!fmMatch) return content;

  const frontmatter = fmMatch[0];
  const body = content.slice(frontmatter.length);

  const newBody = body.replace(/(!\[[^\]]*\]\()([^)]+)(\))/g, (full, prefix: string, ref: string, suffix: string) => {
    const url = resolveReplacement(ref, replacements);
    return url ? `${prefix}${url}${suffix}` : full;
  });

  return `${frontmatter}${newBody}`;
}

function scanDir(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...scanDir(fullPath));
    } else if (IMAGE_EXTS.has(path.extname(entry.name).toLowerCase())) {
      results.push(fullPath);
    }
  }
  return results;
}

function contentTypeFor(ext: string): string {
  const types: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".avif": "image/avif",
  };
  return types[ext.toLowerCase()] ?? "application/octet-stream";
}

if (import.meta.main) {
  const command = process.argv[2];
  const outDirFlag = process.argv.indexOf("--out-dir");
  const outDir = outDirFlag !== -1 ? process.argv[outDirFlag + 1] : undefined;

  switch (command) {
    case "upload":
      await upload();
      break;
    case "rewrite":
      await rewrite(outDir);
      break;
    case undefined:
    default:
      console.log("Usage: media-pipeline.ts <upload|rewrite> [--out-dir <path>]");
      process.exit(1);
  }
}
