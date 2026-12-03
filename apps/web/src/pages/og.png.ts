import type { APIRoute } from "astro";
import { siteConfig } from "../config/site";
import { renderSiteCard } from "../utils/og-card";

/* The home page's link card: its h1 and intro, ringed like the home hero. */

export const GET: APIRoute = () =>
  new Response(
    new Uint8Array(
      renderSiteCard(
        "og",
        siteConfig.blog.homeTitle,
        siteConfig.blog.homeDescription,
        siteConfig.name,
      ),
    ),
    {
      headers: { "Content-Type": "image/png" },
    },
  );
