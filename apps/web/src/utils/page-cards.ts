import { getCollection } from "astro:content";
import { siteConfig } from "../config/site";
import { categoryLabel } from "./brand";
import { collectSortedValues } from "./posts";

/*
 * The link card text for every inner page: the page's own h1 and the lede
 * under it, the same words the page shows. Each page's card renders at
 * /og/page/<path>.png; PageLayout looks its page up here by path.
 *
 * The listing ledes repeat the sentences their pages build. Change one, change
 * the other.
 */

export type PageCard = { path: string; heading: string; lede?: string };

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export async function pageCards(): Promise<PageCard[]> {
  const posts = await getCollection("posts", ({ data }) => !data.draft);
  const cards: PageCard[] = [];

  const { about, contact, privacy, terms } = siteConfig.pages;
  for (const [page, config] of [
    ["about", about],
    ["contact", contact],
    ["privacy", privacy],
    ["terms", terms],
  ] as const) {
    if (config) cards.push({ path: `/${page}`, heading: config.title, lede: config.description });
  }

  const categories = collectSortedValues(posts.map((post) => post.data.category));
  cards.push({
    path: "/categories",
    heading: "Categories",
    lede: `${categories.length} ${categories.length === 1 ? "category" : "categories"}, ${count(posts.length, "post")}. Pick a topic to see its posts.`,
  });
  for (const category of categories) {
    const n = posts.filter((post) => post.data.category === category).length;
    const name = categoryLabel(category);
    cards.push({
      path: `/category/${encodeURIComponent(category.toLowerCase())}`,
      heading: name,
      lede: `${count(n, "post")} in ${name}.`,
    });
  }

  const tags = collectSortedValues(posts.flatMap((post) => post.data.tags));
  cards.push({
    path: "/tags",
    heading: "Tags",
    lede: `${tags.length} topics across ${count(posts.length, "post")}${tags.length > 24 ? ", grouped by letter" : ""}.`,
  });
  for (const tag of tags) {
    const n = posts.filter((post) => post.data.tags.includes(tag)).length;
    const name = siteConfig.tagDisplayNames?.[tag] || tag;
    cards.push({
      path: `/tags/${encodeURIComponent(tag)}`,
      heading: name,
      lede: `${count(n, "post")} tagged with ${name}.`,
    });
  }

  const releases = await getCollection("changelogs");
  const changes = releases.reduce(
    (total, entry) =>
      total +
      (["added", "changed", "deprecated", "removed", "fixed", "security"] as const).reduce(
        (n, key) => n + (entry.data[key]?.length ?? 0),
        0,
      ),
    0,
  );
  cards.push({
    path: "/changelog",
    heading: "Changelog",
    lede:
      releases.length > 0
        ? `Every release of ${siteConfig.name}, newest first: ${count(releases.length, "release")} and ${count(changes, "change")} so far.`
        : `Release history for ${siteConfig.name}.`,
  });

  cards.push({
    path: "/newsletter",
    heading: "Newsletter",
    lede: "New posts in your inbox when they go up. No spam, unsubscribe anytime.",
  });
  for (const issue of await getCollection("newsletters")) {
    cards.push({
      path: `/newsletter/${issue.id}`,
      heading: issue.data.title,
      lede: issue.data.description,
    });
  }
  return cards;
}
