import type { APIRoute } from "astro";
import { siteConfig } from "#src/config/site";
import { renderSiteCard } from "#src/utils/og-card";

export const GET: APIRoute = async () =>
  new Response(
    new Uint8Array(
      await renderSiteCard("og", siteConfig.blog.homeTitle, siteConfig.blog.homeDescription, siteConfig.name),
    ),
    {
      headers: { "Content-Type": "image/png" },
    },
  );
