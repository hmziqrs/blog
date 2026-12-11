import { getCollection } from "astro:content";
import { siteConfig } from "../config/site";
import { release } from "./release";
import { site } from "#brand/site.ts";
import { categoriesLede, categoryLede, changelogLede, newsletterLede, tagLede, tagsLede } from "./page-ledes";
import { collectSortedValues } from "./posts";

export type PageCard = { path: string; heading: string; lede?: string };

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
    lede: categoriesLede(categories.length, posts.length),
  });
  for (const category of categories) {
    const n = posts.filter((post) => post.data.category === category).length;
    const name = site.topicLabel(category);
    cards.push({
      path: `/category/${encodeURIComponent(category.toLowerCase())}`,
      heading: name,
      lede: categoryLede(n, name),
    });
  }

  const tags = collectSortedValues(posts.flatMap((post) => post.data.tags));
  cards.push({
    path: "/tags",
    heading: "Tags",
    lede: tagsLede(tags.length, posts.length),
  });
  for (const tag of tags) {
    const n = posts.filter((post) => post.data.tags.includes(tag)).length;
    const name = site.tagLabel(tag);
    cards.push({
      path: `/tags/${encodeURIComponent(tag)}`,
      heading: name,
      lede: tagLede(n, name),
    });
  }

  cards.push({
    path: "/changelog",
    heading: "Changelog",
    lede: changelogLede(siteConfig.name, release.releases, release.changes),
  });

  cards.push({
    path: "/newsletter",
    heading: "Newsletter",
    lede: newsletterLede,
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
