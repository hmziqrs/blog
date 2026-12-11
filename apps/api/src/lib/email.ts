export { escapeHtml as escapeHTML } from "@hmziqrs/brand-core/email";

export function normalizeEmail(raw: string): string {
  const atIndex = raw.lastIndexOf("@");
  if (atIndex === -1) return raw.toLowerCase().trim();

  let local = raw.slice(0, atIndex).toLowerCase().trim();
  const domain = raw
    .slice(atIndex + 1)
    .toLowerCase()
    .trim();

  if (domain === "gmail.com" || domain === "googlemail.com") {
    local = local.split("+")[0] ?? local;
    local = local.replaceAll(".", "");
  } else {
    local = local.split("+")[0] ?? local;
  }

  return `${local}@${domain}`;
}
