import { archive } from "#src/utils/archive";
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { routes, siteConfig, toAbsoluteUrl } from "#src/config/site";
import { sortByDateDesc } from "#src/utils/posts";
import { getOptionalPages } from "#src/utils/optional-pages";

export const GET: APIRoute = async () => {
  const { posts } = await archive();
  const newsletters = await getCollection("newsletters");

  const sortedNewsletters = sortByDateDesc(newsletters);

  const lines = [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.blog.homeDescription} Written by ${siteConfig.author.name}. I build stuff with TypeScript, Rust, Astro, and Cloudflare. Expect opinionated takes on tooling and how I actually ship things.`,
    "",
    "## Posts",
    "",
    ...posts.map(
      (post) =>
        `- [${post.data.title}](${toAbsoluteUrl(siteConfig.publicSiteUrl, routes.post(post.id))}): ${post.data.description}`,
    ),
    "",
    "## Pages",
    "",
    ...getOptionalPages().map(
      ({ page, config }) =>
        `- [${config.title}](${toAbsoluteUrl(siteConfig.publicSiteUrl, routes[page])}): ${config.description ?? "Contact details"}`,
    ),
    `- [Newsletter](${toAbsoluteUrl(siteConfig.publicSiteUrl, routes.newsletter)}): Subscribe for updates when new posts are published.`,
    `- [Tags](${toAbsoluteUrl(siteConfig.publicSiteUrl, routes.tags)}): Browse posts by tag.`,
    `- [Categories](${toAbsoluteUrl(siteConfig.publicSiteUrl, routes.categories)}): Browse posts by category.`,
    `- [Changelog](${toAbsoluteUrl(siteConfig.publicSiteUrl, routes.changelog)}): Site version history.`,
    "",
    "## Newsletters",
    "",
    ...(sortedNewsletters.length === 0
      ? ["- None"]
      : sortedNewsletters.map((issue) => {
          const description = issue.data.description ? `: ${issue.data.description}` : "";
          return `- [${issue.data.title}](${toAbsoluteUrl(siteConfig.publicSiteUrl, routes.issue(issue.id))})${description}`;
        })),
    "",
    "## Info",
    "",
    `- Author: ${siteConfig.author.name}`,
    `- Site: ${siteConfig.publicSiteUrl}`,
    "- Built with: Astro 7, Tailwind v4",
    "- Deployed on: Cloudflare Workers",
    `- RSS Feed: ${toAbsoluteUrl(siteConfig.publicSiteUrl, routes.rss)}`,
    `- Atom Feed: ${toAbsoluteUrl(siteConfig.publicSiteUrl, routes.atom)}`,
    "",
  ];

  return new Response(`${lines.join("\n")}`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
