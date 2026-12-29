import type { APIRoute } from "astro";
import { siteConfig, toAbsoluteUrl } from "#src/config/site";

export const GET: APIRoute = () =>
  new Response(
    `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /newsletter/unsubscribe\nCrawl-delay: 10\n\nSitemap: ${toAbsoluteUrl(siteConfig.publicSiteUrl, siteConfig.routes.sitemapIndex)}\n`,
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
      },
    },
  );
