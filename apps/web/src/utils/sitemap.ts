import type { SitemapEntry } from "@hmziqrs/brand-core/i18n/routing";
import { routes } from "#src/config/site";

type SitemapContent = {
  posts: readonly { id: string; data: { date: Date; updated?: Date } }[];
  categories: readonly string[];
  tags: readonly string[];
  issues: readonly string[];
  pages: readonly ("about" | "contact" | "privacy" | "terms")[];
};

const home = { changefreq: "daily", priority: 1 };
const article = { changefreq: "weekly", priority: 0.8 };
const listing = { changefreq: "weekly", priority: 0.6 };
const page = { changefreq: "monthly", priority: 0.5 };

export function sitemapEntries({ posts, categories, tags, issues, pages }: SitemapContent): SitemapEntry[] {
  const standing = [
    routes.categories,
    routes.changelog,
    ...pages.map((key) => routes[key]),
    ...issues.map(routes.issue),
  ];
  const listings = [routes.tags, ...tags.map(routes.tag), ...categories.map(routes.category)];
  const entries = [
    { path: routes.home, ...home },
    ...standing.map((path) => ({ path, ...page })),
    ...listings.map((path) => ({ path, ...listing })),
    ...posts.map(({ id, data }) => ({
      path: routes.post(id),
      lastmod: (data.updated ?? data.date).toISOString().slice(0, 10),
      ...article,
    })),
  ];
  return entries.toSorted((a, b) => (a.path < b.path ? -1 : 1));
}
