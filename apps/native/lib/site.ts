import { siteConfig } from "@blog/site/config";

export const SITE = {
  name: siteConfig.name,
  description: siteConfig.blog.homeDescription,
  url: siteConfig.publicSiteUrl,
  siteUrl: siteConfig.siteUrl,
  author: siteConfig.author,
  copyrightSiteName: siteConfig.copyrightSiteName,
  routes: siteConfig.routes,
} as const;

export function postUrl(slug: string) {
  return new URL(SITE.routes.post(slug), SITE.siteUrl).href;
}

export function absoluteUrl(path: string) {
  if (path.startsWith("http")) return path;
  const base = SITE.url.endsWith("/") ? SITE.url : `${SITE.url}/`;
  return new URL(path.replace(/^\//, ""), base).toString();
}
