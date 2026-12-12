import { sizes } from "@hmziqrs/brand-core/social/settings";
import { stripBase } from "@hmziqrs/brand-core/paths";
import { createRoutes, type SiteNavItem } from "@blog/site";
import { twitterHandle } from "@hmziqrs/brand-core/head";
import { hmziq } from "@hmziqrs/brand-core/presets/hmziq";
import { defineSite } from "@hmziqrs/brand-core/site";
import { platformOf, type SocialPlatform } from "@hmziqrs/brand-core/social";
import type { Social } from "@hmziqrs/brand-core/vocabulary";
import { siteConfig } from "../../../site.config.ts";

// why: brand() also loads this module at config time, where Vite has not filled import.meta.env.
const apiBase = import.meta.env?.PUBLIC_API_BASE ?? process.env.PUBLIC_API_BASE ?? "";

export const categoryLabel = (category: string) => category.charAt(0).toUpperCase() + category.slice(1);

const socialHref = (platform: SocialPlatform) =>
  siteConfig.author.socials?.find((s) => platformOf(s.platform) === platform)?.url ?? "";

const xHref = socialHref("x");
const xHandle = twitterHandle(xHref)?.slice(1);

const authorSocials: Social[] = (
  [
    { platform: "github", href: socialHref("github") },
    { platform: "x", href: xHref, ...(xHandle ? { handle: xHandle } : {}) },
    { platform: "linkedin", href: socialHref("linkedin") },
    { platform: "reddit", href: socialHref("reddit"), footer: false },
  ] satisfies Social[]
).filter((entry) => Boolean(entry.href));

// why: the kit adds the base path when rendering links, while native consumes resolved URLs.
const paths = createRoutes();
const kitLink = (item: SiteNavItem) => ({ ...item, href: stripBase(siteConfig.basePath, item.href) });

export default defineSite({
  lang: "en-US",
  strings: {
    post: { related: "Related posts" },
    newsletter: {
      title: "Subscribe to the newsletter",
      rss: "RSS feed",
      invalid: "Enter a valid email address.",
      captcha: "Complete the check first.",
      done: "You're subscribed.",
      busy: "Too many attempts. Try again in {time}.",
      failed: "Subscription failed. Try again.",
      offline: "Something went wrong. Try again.",
    },
    consent: {
      lede: "This site uses analytics to understand how content performs. No personal data is sold or shared.",
      decline: "Decline",
      accept: "Accept",
    },
  },
  preset: hmziq,
  credit: false,
  signature: false,
  id: "blog",
  url: new URL(siteConfig.publicSiteUrl).origin,
  basePath: siteConfig.basePath,
  name: siteConfig.name,
  shortName: "Hmziq",
  tagline: siteConfig.blog.homeDescription,
  nav: siteConfig.primaryNav.map(kitLink),
  cta: { label: "Subscribe", href: paths.newsletter, on: "phone" },
  github: socialHref("github"),
  footer: {
    variant: "calm",
    columns: siteConfig.footerColumns.map(({ title, links }) => ({ title, links: links.map(kitLink) })),
  },
  socials: authorSocials,
  newsletter: {
    action: `${apiBase}/api/newsletter/subscribe`,
    mode: "json",
    page: paths.newsletter,
    note: "",
    // why: Turnstile posts its answer as cf-turnstile-response and the API reads token.
    rename: { "cf-turnstile-response": "token" },
    retryAfter: 3600,
  },
  author: {
    name: siteConfig.author.name,
    href: siteConfig.author.url,
    symbol: "Hq",
    socials: authorSocials,
  },
  topics: {
    label: categoryLabel,
    href: paths.category,
  },
  tags: {
    label: (tag) => siteConfig.tagDisplayNames?.[tag] ?? tag,
    href: paths.tag,
  },
  copyright: { holder: siteConfig.copyrightSiteName, href: siteConfig.copyrightSiteURL },
  dates: { month: "long" },
  feeds: { rss: paths.rss, atom: paths.atom, title: siteConfig.name },
  og: {
    image: { src: paths.ogDefault, ...sizes.og, alt: siteConfig.name },
    xImage: { src: paths.ogX, ...sizes.xCard, alt: siteConfig.name },
  },
  icons: true,
});
