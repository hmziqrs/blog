/**
 * The blog's site config for the brand kit: one object every kit piece reads
 * its defaults from (header, footer, head tags, byline, newsletter, topic
 * links). astro.config.ts hands this file to `brand({ site: "./src/site.ts" })`.
 * Props on a piece always win over it. Words and links come from
 * site.config.ts, which the feeds, the JSON API and the tests still use.
 */
import { twitterHandle } from "@hmziqrs/brand-core/head";
import { hmziq } from "@hmziqrs/brand-core/presets/hmziq";
import { defineSite } from "@hmziqrs/brand-core/site";
import { platformOf, type SocialPlatform } from "@hmziqrs/brand-core/social";
import type { Social } from "@hmziqrs/brand-core/vocabulary";
import { siteConfig } from "../../../site.config.ts";

/* Loaded once at config time (no Vite env there) and again inside the build. */
const apiBase = import.meta.env?.PUBLIC_API_BASE ?? process.env.PUBLIC_API_BASE ?? "";

/** Categories are stored lowercase; pages show them capitalised. */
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

const socials: Social[] = [...authorSocials, { platform: "rss", href: "/rss.xml", label: "RSS" }];

export default defineSite({
  // hmziq's identity (the "More from hmziq" row, maker line, signature, icon pack).
  preset: hmziq,
  // The kit's own maker: no credit line.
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
          { label: "RSS", href: "/rss.xml" },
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
  socials,
  newsletter: {
    action: `${apiBase}/api/newsletter/subscribe`,
    mode: "json",
    page: "/newsletter",
    rss: "/rss.xml",
    note: "Get notified when new posts are published. No spam, unsubscribe anytime.",
    // Turnstile writes its answer to cf-turnstile-response; the API reads it as token.
    rename: { "cf-turnstile-response": "token" },
    /* The old form waited an hour when a 429 named no wait. */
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
  feeds: { rss: "/rss.xml", atom: "/atom.xml", json: "/api/index.json", title: siteConfig.name },
  og: {
    image: { src: "/og.png", width: 1200, height: 630, alt: siteConfig.name },
    xImage: { src: "/og-x.png", width: 1200, height: 675, alt: siteConfig.name },
  },
  icons: true,
});
