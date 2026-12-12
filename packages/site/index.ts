export interface SiteNavItem {
  href: string;
  label: string;
  match?: string[];
}

export interface SiteNavItemInput {
  label: string;
  href?: string;
  match?: string[];
  page?: keyof SitePagesConfig | "tags" | "categories" | "home" | "newsletter" | "changelog";
}

export interface ContentSection {
  title: string;
  body: string;
}

export interface ContactMethod {
  label: string;
  value: string;
  href: string;
}

export interface SiteAuthorSocial {
  platform: string;
  url: string;
}

export interface SiteAuthor {
  name: string;
  url?: string;
  socials?: SiteAuthorSocial[];
}

export interface AboutPageConfig {
  title: string;
  description: string;
  paragraphs: string[];
  focusAreas: ContentSection[];
  principles: ContentSection[];
}

export interface ContactPageConfig {
  title: string;
  description?: string;
  paragraphs: string[];
  methods: ContactMethod[];
}

export interface LegalPageConfig {
  title: string;
  description: string;
  badgeLabel: string;
  effectiveDate: string;
  preamble: string[];
  sections: ContentSection[];
}

export interface BlogConfig {
  homeTitle: string;
  homeDescription: string;
}

export interface SitePagesConfig {
  about?: AboutPageConfig;
  contact?: ContactPageConfig;
  privacy?: LegalPageConfig;
  terms?: LegalPageConfig;
}

export interface RoutesConfig {
  home: string;
  about: string;
  contact: string;
  privacy: string;
  terms: string;
  tags: string;
  categories: string;
  rss: string;
  atom: string;
  robots: string;
  favicon: string;
  /** The site mark as a square PNG, for structured data and feeds. */
  logo: string;
  /** The site's 1200×630 link card. */
  ogDefault: string;
  /** The site's 1200×675 X card. */
  ogX: string;
  /** A post's 1200×630 link card, rendered at build time. */
  postOg: (slug: string) => string;
  /** An inner page's 1200×630 link card, by the page's path. */
  pageOg: (path: string) => string;
  sitemapIndex: string;
  newsletter: string;
  issue: (slug: string) => string;
  changelog: string;
  post: (slug: string) => string;
  tag: (tag: string) => string;
  category: (category: string) => string;
}

export interface SiteConfigInput {
  name: string;
  siteUrl: string;
  copyrightSiteURL: string;
  copyrightSiteName: string;
  basePath?: string;
  author: SiteAuthor;
  footerDescription?: string;
  tagDisplayNames?: Record<string, string>;
  blog: BlogConfig;
  primaryNav: SiteNavItemInput[];
  footerColumns: { title: string; links: SiteNavItemInput[] }[];
  pages: SitePagesConfig;
}

export interface SiteConfig extends Omit<SiteConfigInput, "primaryNav" | "footerColumns"> {
  basePath: string;
  publicSiteUrl: string;
  primaryNav: SiteNavItem[];
  footerColumns: { title: string; links: SiteNavItem[] }[];
  routes: RoutesConfig;
}

export function normalizeBasePath(basePath = "/") {
  if (!basePath || basePath === "/") return "/";
  const withLeadingSlash = basePath.startsWith("/") ? basePath : `/${basePath}`;
  return withLeadingSlash.endsWith("/")
    ? withLeadingSlash.slice(0, Math.max(1, withLeadingSlash.length - 1))
    : withLeadingSlash;
}

export function withBasePath(basePath: string, path: string) {
  if (!path.startsWith("/")) return path;
  const normalizedBasePath = normalizeBasePath(basePath);
  if (path === "/") return normalizedBasePath;
  return normalizedBasePath === "/" ? path : `${normalizedBasePath}${path}`;
}

export function toAbsoluteUrl(siteUrl: string, path: string) {
  const normalizedSiteUrl = siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`;
  return new URL(path, normalizedSiteUrl).toString();
}

export function encodeRouteSegment(value: string) {
  return encodeURIComponent(value);
}

export function createRoutes(basePath = "/"): RoutesConfig {
  const page = (path: string) => withBasePath(basePath, path).replace(/\/+$/, "") + "/";
  return {
    home: page("/"),
    newsletter: page("/newsletter"),
    issue: (slug) => page(`/newsletter/${slug}`),
    about: page("/about"),
    contact: page("/contact"),
    privacy: page("/privacy"),
    terms: page("/terms"),
    tags: page("/tags"),
    categories: page("/categories"),
    rss: withBasePath(basePath, "/rss.xml"),
    atom: withBasePath(basePath, "/atom.xml"),
    robots: withBasePath(basePath, "/robots.txt"),
    favicon: withBasePath(basePath, "/favicon.svg"),
    logo: withBasePath(basePath, "/icon-512.png"),
    ogDefault: withBasePath(basePath, "/og.png"),
    ogX: withBasePath(basePath, "/og-x.png"),
    postOg: (slug) => withBasePath(basePath, `/og/${slug}.png`),
    pageOg: (path) => withBasePath(basePath, `/og/page/${path.replace(/^\/+|\/+$/g, "") || "index"}.png`),
    sitemapIndex: withBasePath(basePath, "/sitemap-index.xml"),
    changelog: page("/changelog"),
    post: (slug) => page(`/posts/${slug}`),
    tag: (tag) => page(`/tags/${encodeRouteSegment(tag)}`),
    category: (category) => page(`/category/${encodeRouteSegment(category.toLowerCase())}`),
  };
}

function isOptionalPageEnabled(pages: SitePagesConfig, page: "about" | "contact" | "privacy" | "terms") {
  return Boolean(pages[page]);
}

function resolveNavItem(
  item: SiteNavItemInput,
  routes: RoutesConfig,
  pages: SitePagesConfig,
  basePath: string,
): SiteNavItem | null {
  const match = item.match ? { match: item.match } : {};
  if (item.page) {
    if (
      (item.page === "about" || item.page === "contact" || item.page === "privacy" || item.page === "terms") &&
      !isOptionalPageEnabled(pages, item.page)
    ) {
      return null;
    }

    return {
      label: item.label,
      href: routes[item.page],
      ...match,
    };
  }

  if (!item.href) return null;

  return {
    label: item.label,
    href: withBasePath(basePath, item.href),
    ...match,
  };
}

function resolveNav(items: SiteNavItemInput[], routes: RoutesConfig, pages: SitePagesConfig, basePath: string) {
  return items
    .map((item) => resolveNavItem(item, routes, pages, basePath))
    .filter((item): item is SiteNavItem => item !== null);
}

export function defineSiteConfig(input: SiteConfigInput): SiteConfig {
  const basePath = normalizeBasePath(input.basePath);
  const routes = createRoutes(basePath);

  return {
    ...input,
    basePath,
    publicSiteUrl: toAbsoluteUrl(input.siteUrl, routes.home),
    primaryNav: resolveNav(input.primaryNav, routes, input.pages, basePath),
    footerColumns: input.footerColumns
      .map(({ title, links }) => ({
        title,
        links: resolveNav(links, routes, input.pages, basePath),
      }))
      .filter(({ links }) => links.length > 0),
    routes,
  };
}

export function formatPageTitle(siteName: string, value?: string) {
  return value ? `${value} — ${siteName}` : siteName;
}
