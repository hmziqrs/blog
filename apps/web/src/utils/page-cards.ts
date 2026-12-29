import { getCollection } from "astro:content";
import { oncePerBuild } from "./build-cache";
import { createRoutes } from "@blog/site";
import { site } from "#brand/site.ts";
import { siteConfig } from "#src/config/site";
import { archive } from "./archive";
import { getOptionalPages } from "./optional-pages";
import { categoriesLede, categoryLede, changelogLede, newsletterLede, tagLede, tagsLede } from "./page-ledes";
import { release } from "./release";

export type PageCard = { path: string; heading: string; lede?: string };

async function loadCards() {
  const { posts, categories, tags } = await archive();
  const paths = createRoutes();
  const cards = new Map<string, PageCard>();
  function add(url: string, heading: string, lede?: string) {
    const path = url.replace(/\/+$/, "");
    cards.set(path, { path, heading, lede });
  }

  for (const { page, config } of getOptionalPages()) {
    add(paths[page], config.title, config.description);
  }

  add(paths.categories, "Categories", categoriesLede(categories.length, posts.length));
  for (const [category, entries] of categories) {
    const name = site.topicLabel(category);
    add(paths.category(category), name, categoryLede(entries.length, name));
  }

  add(paths.tags, "Tags", tagsLede(tags.length, posts.length));
  for (const [tag, entries] of tags) {
    const name = site.tagLabel(tag);
    add(paths.tag(tag), name, tagLede(entries.length, name));
  }

  add(paths.changelog, "Changelog", changelogLede(siteConfig.name, release.releases, release.changes));
  add(paths.newsletter, "Newsletter", newsletterLede);
  for (const issue of await getCollection("newsletters")) {
    add(paths.issue(issue.id), issue.data.title, issue.data.description);
  }
  return cards;
}

export const pageCards = oncePerBuild(loadCards);
