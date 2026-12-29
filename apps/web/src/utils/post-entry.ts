import type { SiteEntry } from "@hmziqrs/brand-core/site-index";
import { pageMarkdown } from "@hmziqrs/brand-core/twins";
import { routes, siteConfig } from "#src/config/site";

type SourcePost = {
  id: string;
  body?: string;
  data: { title: string; description: string; date: Date; updated?: Date };
};

export function postEntry({ id, body = "", data }: SourcePost): SiteEntry {
  return {
    slug: id,
    kind: "post",
    title: data.title,
    description: data.description,
    path: routes.post(id),
    locales: ["en"],
    body,
    date: data.date,
    updated: data.updated,
  };
}

const day = (date: Date) => date.toISOString().slice(0, 10);

export function postTwin(post: SourcePost) {
  const { date, updated } = post.data;
  const published = updated ? `Published ${day(date)}, updated ${day(updated)}` : `Published ${day(date)}`;
  const entry = postEntry(post);
  return pageMarkdown({
    site: {
      name: siteConfig.name,
      url: siteConfig.publicSiteUrl,
      basePath: siteConfig.basePath,
      trailingSlash: "always",
    },
    entry: { ...entry, body: `${published}\n\n${entry.body}` },
    more: [{ title: "All posts", href: routes.home }],
  });
}
