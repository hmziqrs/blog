import { absoluteUrl, routes, siteConfig } from "#src/config/site";
import type { FeedSite } from "./feeds";

export const feedSite: FeedSite = {
  name: siteConfig.name,
  description: siteConfig.blog.homeDescription,
  url: siteConfig.publicSiteUrl,
  rssUrl: absoluteUrl(routes.rss),
  atomUrl: absoluteUrl(routes.atom),
  logoUrl: absoluteUrl(routes.logo),
  author: { name: siteConfig.author.name, url: siteConfig.author.url ?? siteConfig.publicSiteUrl },
  postUrl: (id) => absoluteUrl(routes.post(id)),
};
