import { siteConfig } from "@blog/site/config";

export const profileUrls = (siteConfig.author.socials ?? []).map(({ url }) => {
  const profile = new URL(url);
  profile.search = "";
  return profile.href;
});
