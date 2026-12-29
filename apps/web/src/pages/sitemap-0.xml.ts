import { localizedSitemap } from "@hmziqrs/brand-core/i18n/routing";
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import site from "#src/site";
import { archive } from "#src/utils/archive";
import { getOptionalPages } from "#src/utils/optional-pages";
import { sitemapEntries } from "#src/utils/sitemap";

export const GET: APIRoute = async () => {
  const { posts, categories, tags } = await archive();
  const issues = await getCollection("newsletters");
  const entries = sitemapEntries({
    posts,
    categories: categories.map(([category]) => category),
    tags: tags.map(([tag]) => tag),
    issues: issues.map((issue) => issue.id),
    pages: getOptionalPages().map(({ page }) => page),
  });
  const xml = localizedSitemap(entries, [site.lang], {
    url: site.url,
    baseLocale: site.lang,
    basePath: site.basePath,
    trailingSlash: site.trailingSlash,
  });
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
