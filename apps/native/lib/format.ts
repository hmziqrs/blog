export function formatDate(dateStr: string, style: "short" | "long" = "short"): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: style === "long" ? "long" : "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
