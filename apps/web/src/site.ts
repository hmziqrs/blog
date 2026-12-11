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

export default defineSite({
  preset: hmziq,
  credit: false,
  id: "blog",
  url: new URL(siteConfig.publicSiteUrl).origin,
  basePath: siteConfig.basePath,
  name: siteConfig.name,
  shortName: "Hmziq",
  tagline: siteConfig.blog.homeDescription,
  nav: [
    { label: "Categories", href: "/categories", match: ["/category"] },
    { label: "About", href: "/about" },
  ],
  cta: { label: "Subscribe", href: "/newsletter", on: "phone" },
  github: socialHref("github"),
  footer: {
    variant: "calm",
    columns: [
      {
        title: "Read",
        links: [
          { label: "All posts", href: "/" },
          { label: "Tags", href: "/tags" },
          { label: "Categories", href: "/categories" },
          { label: "Changelog", href: "/changelog" },
        ],
      },
      {
        title: "Site",
        links: [
          { label: "About", href: "/about" },
          { label: "Contact", href: "/contact" },
          { label: "Newsletter", href: "/newsletter" },
        ],
      },
      {
        title: "Small print",
        links: [
          { label: "Privacy", href: "/privacy" },
          { label: "Terms", href: "/terms" },
        ],
      },
    ],
  },
  socials: authorSocials,
  newsletter: {
    action: `${apiBase}/api/newsletter/subscribe`,
    mode: "json",
    page: "/newsletter",
    rss: "/rss.xml",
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
    href: (category) => `/category/${encodeURIComponent(category.toLowerCase())}`,
  },
  tags: {
    label: (tag) => siteConfig.tagDisplayNames?.[tag] ?? tag,
    href: (tag) => `/tags/${encodeURIComponent(tag)}`,
  },
  copyright: { holder: siteConfig.copyrightSiteName, href: siteConfig.copyrightSiteURL },
  dates: { month: "long" },
  feeds: { rss: "/rss.xml", atom: "/atom.xml", title: siteConfig.name },
  og: {
    image: { src: "/og.png", width: 1200, height: 630, alt: siteConfig.name },
    xImage: { src: "/og-x.png", width: 1200, height: 675, alt: siteConfig.name },
  },
  icons: true,
});
