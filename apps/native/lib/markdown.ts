export interface MarkdownHeading {
  depth: number;
  slug: string;
  text: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

export function extractHeadings(markdown: string): MarkdownHeading[] {
  const headings: MarkdownHeading[] = [];
  const lines = markdown.split("\n");

  for (const line of lines) {
    const [, hashes, title] = /^(#{2,3})\s+(.+)$/.exec(line.trim()) ?? [];
    if (hashes === undefined || title === undefined) continue;

    const depth = hashes.length;
    const text = title.replace(/\s+#+\s*$/, "").trim();
    headings.push({ depth, slug: slugify(text), text });
  }

  return headings;
}
