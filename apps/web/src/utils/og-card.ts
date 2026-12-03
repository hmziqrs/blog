import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { color, readTheme, svgPaint } from "@hmziq/brand-core/color";
import { family } from "@hmziq/brand-core/family";
import themeCss from "@hmziq/brand-core/theme.css?raw";
import type { Ctx } from "$brand-assets/social/source/parts.ts";
import { settings, sizes } from "$brand-assets/social/source/settings.ts";
import { mediaDir } from "./media-dir";
import { signedCard, type SignedCard } from "$brand-assets/social/source/signed.ts";

/*
 * Link cards, rendered at build time on the brand's signed card: wordmark
 * top left, date top right, address bottom left, mark bottom right. A post
 * with a cover shows the cover sharp on the right, melting into a frosted
 * copy under the title. Every other page gets the hero rings on the right,
 * seeded by its title (the home card by the site's name, like the home
 * hero). Only words the page already shows.
 */

declare const BRAND_FONTS_DIR: string;

const ctx: Ctx = {
  Resvg: Resvg as unknown as Ctx["Resvg"],
  fontFiles: settings.fonts.map((file) => path.join(BRAND_FONTS_DIR, file)),
  color,
  svgPaint,
};
const page = readTheme(themeCss).dark;

const find = (id: string) => {
  const entry = family.find((site) => site.id === id);
  if (!entry) throw new Error(`The brand kit's site list has no ${id} entry`);
  return entry;
};
const blog = find("blog");
const site: SignedCard["site"] = {
  // The wordmark is set lowercase, as on the site.
  name: blog.name.toLowerCase(),
  byline: `by ${find("hmziq").name}`,
  symbol: blog.symbol,
  host: new URL(blog.href).host,
};

/** The home card, at og:image size or X's 16:9. */
export function renderSiteCard(
  kind: "og" | "x",
  title: string,
  lede: string,
  seed: string,
): Buffer {
  const { width, height } = kind === "og" ? sizes.og : sizes.xCard;
  return signedCard(ctx, page, { width, height, site, title, accent: true, lede, rings: seed });
}

/** An inner page: its h1 and lede, rings seeded by the h1. */
export function renderPageCard(
  heading: string,
  lede: string | undefined,
  pagePath: string,
): Buffer {
  return signedCard(ctx, page, {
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

/** A post's cover file, when it is one the card can draw (JPEG or PNG). */
export function coverFile(
  cover: unknown,
  dir = mediaDir(),
): { data: Uint8Array; mime: string } | undefined {
  // A cover the content layer imported carries its file as a hidden fsPath;
  // one written as a plain "./media/…" string lives in the media folder.
  const imported =
    typeof cover === "object" && cover !== null
      ? (cover as { fsPath?: unknown }).fsPath
      : undefined;
  const file =
    typeof imported === "string"
      ? imported
      : typeof cover === "string" && (cover.startsWith("./") || cover.startsWith("../"))
        ? path.join(dir, path.basename(cover))
        : undefined;
  const mime = file ? coverTypes[path.extname(file).toLowerCase()] : undefined;
  if (!file || !mime || !fs.existsSync(file)) return undefined;
  return { data: fs.readFileSync(file), mime };
}

/** A post: its title and date, on its cover when it has one, on rings otherwise. */
export function renderPostCard(
  title: string,
  date: string,
  cover?: SignedCard["cover"],
  pad?: number,
): Buffer {
  return signedCard(ctx, page, {
    ...sizes.blogOg,
    pad,
    site,
    title,
    date,
    ...(cover ? { cover } : { rings: title }),
  });
}
