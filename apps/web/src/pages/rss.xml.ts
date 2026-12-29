import { archive } from "#src/utils/archive";
import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { routes, siteConfig, toAbsoluteUrl } from "#src/config/site";

function escapeXml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function escapeCdata(str: string): string {
  return str.replaceAll("]]>", "]]]]><![CDATA[>");
}

export const GET: APIRoute = async (context) => {
  if (!context.site) throw new Error("site must be set in astro.config.ts");

  const { posts } = await archive();

  return rss({
    title: siteConfig.name,
    description: siteConfig.blog.homeDescription,
    site: context.site,
    xmlns: {
      atom: "http://www.w3.org/2005/Atom",
      dc: "http://purl.org/dc/elements/1.1/",
      content: "http://purl.org/rss/1.0/modules/content/",
    },
    items: posts.map((post) => {
      const link = toAbsoluteUrl(siteConfig.publicSiteUrl, routes.post(post.id));
      // why: readers use the original slashless GUID to recognize previously delivered posts.
      const guid = escapeXml(link.replace(/\/$/, ""));
      return {
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.date,
        link,
        customData: `<guid isPermaLink="true">${guid}</guid><dc:creator>${escapeXml(siteConfig.author.name)}</dc:creator><content:encoded><![CDATA[${escapeCdata(post.data.description ?? "")}]]></content:encoded>`,
      };
    }),
    customData: `<language>en-us</language><atom:link href="${toAbsoluteUrl(siteConfig.publicSiteUrl, routes.rss)}" rel="self" type="application/rss+xml" /><image><url>${toAbsoluteUrl(siteConfig.publicSiteUrl, routes.logo)}</url><title>${escapeXml(siteConfig.name)}</title><link>${siteConfig.publicSiteUrl}</link></image>`,
  });
};
