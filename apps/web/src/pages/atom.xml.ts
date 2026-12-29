import { archive } from "#src/utils/archive";
import type { APIRoute } from "astro";
import { routes, siteConfig, toAbsoluteUrl } from "#src/config/site";

export const GET: APIRoute = async () => {
  const { posts } = await archive();

  const atomUrl = toAbsoluteUrl(siteConfig.publicSiteUrl, routes.atom);
  const siteUrl = siteConfig.publicSiteUrl;

  const entries = posts
    .map((post) => {
      const postUrl = toAbsoluteUrl(siteConfig.publicSiteUrl, routes.post(post.id));
      const updated = post.data.date.toISOString();
      const id = `tag:${new URL(siteUrl).hostname},${post.data.date.toISOString().slice(0, 10)}:${post.id}`;
      return `    <entry>
      <title>${escapeXml(post.data.title)}</title>
      <link href="${postUrl}" rel="alternate" type="text/html" />
      <id>${id}</id>
      <updated>${updated}</updated>
      <author><name>${escapeXml(siteConfig.author.name)}</name><uri>${escapeXml(siteConfig.author.url ?? siteUrl)}</uri></author>
      <summary>${escapeXml(post.data.description)}</summary>
      <content type="html">${escapeXml(post.data.description)}</content>
    </entry>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(siteConfig.name)}</title>
  <subtitle>${escapeXml(siteConfig.blog.homeDescription)}</subtitle>
  <link href="${atomUrl}" rel="self" type="application/atom+xml" />
  <link href="${siteUrl}" rel="alternate" type="text/html" />
  <id>${atomUrl}</id>
  <icon>${toAbsoluteUrl(siteUrl, routes.logo)}</icon>
  <logo>${toAbsoluteUrl(siteUrl, routes.logo)}</logo>
  <updated>${posts[0]?.data.date.toISOString() ?? new Date().toISOString()}</updated>
  <generator uri="https://astro.build/">Astro</generator>
${entries}
</feed>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
  });
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
