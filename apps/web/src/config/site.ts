import { toAbsoluteUrl } from "@blog/site";
import { siteConfig } from "@blog/site/config";

export { pageTitle, routes, siteConfig } from "@blog/site/config";

export const absoluteUrl = (path: string) => toAbsoluteUrl(siteConfig.publicSiteUrl, path);
