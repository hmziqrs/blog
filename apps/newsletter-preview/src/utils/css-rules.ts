import type { ClientConfig, CssRestriction } from "#src/clients/types";

export const STYLE_DECLARATION = /([a-z-]+)\s*:\s*([^;{}\n]+)/gi;
export const STYLE_BLOCK = /<style([^>]*)>([\s\S]*?)<\/style>/gi;
export const STYLESHEET_LINK = /<link[^>]+rel\s*=\s*["']stylesheet["'][^>]*\/?>/gi;
export const AT_IMPORT = /@import\s+[^;]+;/gi;

function isRestricted(property: string, value: string, restriction: CssRestriction): boolean {
  if (restriction.property !== property) return false;
  if (!restriction.unsupportedValues) return true;
  const normalizedValue = value.trim().toLowerCase();
  return restriction.unsupportedValues.some((v) => normalizedValue.startsWith(v));
}

export function findRestriction(config: ClientConfig, property: string, value: string): CssRestriction | undefined {
  return config.cssRestrictions.find((restriction) => isRestricted(property, value, restriction));
}

export function splitDeclarations(style: string): string[] {
  return style
    .split(";")
    .map((d) => d.trim())
    .filter(Boolean);
}

export function parseDeclaration(declaration: string): { property: string; value: string } | null {
  const colonIdx = declaration.indexOf(":");
  if (colonIdx === -1) return null;
  return {
    property: declaration.slice(0, colonIdx).trim().toLowerCase(),
    value: declaration.slice(colonIdx + 1).trim(),
  };
}
