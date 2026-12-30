import { llmsText, type LlmsLink } from "@hmziqrs/brand-core/llms";
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { absoluteUrl, routes, siteConfig } from "#src/config/site";
import { archive } from "#src/utils/archive";
import { getOptionalPages } from "#src/utils/optional-pages";
import { sortByDateDesc } from "#src/utils/posts";

const link = (title: string, path: string, description?: string): LlmsLink => ({
  title,
  url: absoluteUrl(path),
  description,
});

const pageLinks = () => [
  ...getOptionalPages().map(({ page, config }) =>
    link(config.title, routes[page], config.description ?? "Contact details"),
  ),
  link("Newsletter", routes.newsletter, "Subscribe to an occasional email, written and sent by hand."),
  link("Tags", routes.tags, "Browse posts by tag."),
  link("Categories", routes.categories, "Browse posts by category."),
  link("Changelog", routes.changelog, "Site version history."),
];

const info = () =>
  [
    `- Author: ${siteConfig.author.name}`,
    `- Site: ${siteConfig.publicSiteUrl}`,
    "- Built with: Astro 7, Tailwind v4",
    "- Deployed on: Cloudflare Workers",
    `- RSS Feed: ${absoluteUrl(routes.rss)}`,
    `- Atom Feed: ${absoluteUrl(routes.atom)}`,
  ].join("\n");

export const GET: APIRoute = async () => {
  const { posts } = await archive();
  const issues = sortByDateDesc(await getCollection("newsletters"));
  const text = llmsText({
    name: siteConfig.name,
    tagline: `${siteConfig.blog.homeDescription} Written by ${siteConfig.author.name}. I build stuff with TypeScript, Rust, Astro, and Cloudflare. Expect opinionated takes on tooling and how I actually ship things.`,
    sections: [
      { title: "Posts", links: posts.map(({ id, data }) => link(data.title, routes.post(id), data.description)) },
      { title: "Pages", links: pageLinks() },
      {
        title: "Newsletters",
        note: issues.length === 0 ? "- None" : undefined,
        links: issues.map(({ id, data }) => link(data.title, routes.issue(id), data.description)),
      },
      { title: "Info", note: info() },
    ],
  });

  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
