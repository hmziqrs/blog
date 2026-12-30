import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { renderAsync, Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import { color, readTheme, svgPaint } from "@hmziqrs/brand-core/color";
import { hmziqSites } from "@hmziqrs/brand-core/presets/hmziq";
import type { Ctx, RenderedLike } from "@hmziqrs/brand-core/social/parts";
import { settings, sizes } from "@hmziqrs/brand-core/social/settings";
import { signedCardAsync, signedSite, type SignedCard } from "@hmziqrs/brand-core/social/signed";
import paletteCss from "@hmziqrs/brand-core/palette.css?raw";
import systemCss from "@hmziqrs/brand-core/system.css?raw";
import { siteConfig } from "#src/config/site";
import { extractMediaSubpath } from "./cover-image";
import { mediaDir } from "./media-dir";

const require = createRequire(import.meta.url);
const fontsDir = path.dirname(require.resolve("@hmziqrs/brand-core/assets/fonts/onest-latin-400-normal.ttf"));

function encodePng(card: RenderedLike, width: number, height: number): Promise<Buffer> {
  const image = card.pixels
    ? sharp(card.pixels, { raw: { width: card.width ?? width, height: card.height ?? height, channels: 4 } })
    : sharp(card.asPng());
  return image.removeAlpha().png({ compressionLevel: 9, effort: 10 }).toBuffer();
}

const ctx: Ctx = {
  Resvg,
  renderAsync,
  fontFiles: settings.fonts.map((file) => path.join(fontsDir, file)),
  color,
  svgPaint,
  encodePng,
};
const page = readTheme(`${paletteCss}\n${systemCss}`).dark;

const find = (id: string) => {
  const entry = hmziqSites.find((site) => site.id === id);
  if (!entry) throw new Error(`The brand kit's site list has no ${id} entry`);
  return entry;
};
const blog = find("blog");
const site = signedSite(
  { url: siteConfig.publicSiteUrl, name: blog.name.toLowerCase(), maker: `by ${find("hmziq").name}` },
  blog.symbol,
);

export function renderSiteCard(kind: "og" | "x", title: string, lede: string, seed: string): Promise<Buffer> {
  const { width, height } = kind === "og" ? sizes.og : sizes.xCard;
  return signedCardAsync(ctx, page, { width, height, site, title, accent: true, lede, rings: seed });
}

export function renderPageCard(heading: string, lede: string | undefined, pagePath: string): Promise<Buffer> {
  return signedCardAsync(ctx, page, {
    ...sizes.og,
    site,
    title: heading,
    lede,
    path: pagePath,
    rings: heading,
  });
}

const coverTypes: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

export function coverFile(cover: unknown, dir = mediaDir()): { data: Uint8Array; mime: string } | undefined {
  const imported = typeof cover === "object" && cover !== null ? (cover as { fsPath?: unknown }).fsPath : undefined;
  let file: string | undefined;
  if (typeof imported === "string") {
    file = imported;
  } else if (typeof cover === "string") {
    const subpath = extractMediaSubpath(cover);
    if (subpath) {
      const base = path.resolve(dir);
      const resolved = path.resolve(base, subpath);
      const rel = path.relative(base, resolved);
      if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) {
        file = resolved;
      }
    }
  }
  const mime = file ? coverTypes[path.extname(file).toLowerCase()] : undefined;
  if (!file || !mime || !fs.existsSync(file)) return undefined;
  return { data: fs.readFileSync(file), mime };
}

export function renderPostCard(
  title: string,
  date: string,
  cover?: SignedCard["cover"],
  pad?: number,
): Promise<Buffer> {
  return signedCardAsync(ctx, page, {
    ...sizes.blogOg,
    pad,
    site,
    title,
    date,
    ...(cover ? { cover } : { rings: title }),
  });
}
