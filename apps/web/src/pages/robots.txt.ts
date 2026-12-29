import { robotsText } from "@hmziqrs/brand-core/i18n/routing";
import type { APIRoute } from "astro";
import { absoluteUrl, routes } from "#src/config/site";

export const GET: APIRoute = () =>
  new Response(
    robotsText({
      sitemapUrl: absoluteUrl(routes.sitemapIndex),
      disallow: ["/api/", "/newsletter/unsubscribe"],
      ai: "allow",
      extra: "Crawl-delay: 10",
    }),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
