import type { Tone } from "@hmziq/brand-core/tones";
import { lineArtKinds, type LineArtKind } from "@hmziq/brand-core/motion/line-art";

/*
 * Small, framework-free helpers shared by the blog's pages: a stable color
 * for a category (same meaning, same color everywhere), a stable drawing for
 * a post without a cover, and the date format the brand's cards use.
 */

const tones: Tone[] = ["blue", "green", "purple", "pink", "teal", "yellow", "red"];

export function hashString(value: string): number {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash);
}

/** A category's color: one of the seven supporting colors, stable per name. */
export function toneFor(topic: string | undefined): Tone | undefined {
  if (!topic) return undefined;
  return tones[hashString(topic.toLowerCase()) % tones.length];
}

/** A post's drawing when it has no cover image: stable per slug. */
export function artFor(key: string): LineArtKind {
  return lineArtKinds[hashString(key) % lineArtKinds.length] as LineArtKind;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export function formatShortDate(date: Date): string {
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}
