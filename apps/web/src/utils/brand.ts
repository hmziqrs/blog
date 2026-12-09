import { formatDate as formatWords } from "@hmziqrs/brand-core/format";
import { lineArtKinds, type LineArtKind } from "@hmziqrs/brand-core/motion/line-art";

/*
 * Kept only for the link-card files (pages/og, og-cards, og-lab), which import
 * these by path. Pages use core's helpers and the site config instead:
 * site.date(), site.topicTone(), site.topicLabel(), artFor() from core.
 */

function hashString(value: string): number {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash);
}

/** The drawing the og-lab cards draw for a post; stable per key, as before. */
export function artFor(key: string): LineArtKind {
  return lineArtKinds[hashString(key) % lineArtKinds.length] ?? "rings";
}

/** "May 10, 2026": the long month, as the site config's dates. */
export function formatDate(date: Date): string {
  return formatWords(date, { month: "long" });
}

/** "Engineering" for "engineering": the topic name as the link cards print it. */
export function categoryLabel(category: string): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}
