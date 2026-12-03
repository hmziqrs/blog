import type { APIRoute } from "astro";
import { siteConfig } from "../config/site";
import { renderSiteCard } from "../utils/og-card";

/* The home page's link card at X's 16:9: its h1 and intro, ringed like the home hero. */

export const GET: APIRoute = () =>
  new Response(
    new Uint8Array(
      renderSiteCard(
        "x",
        siteConfig.blog.homeTitle,
        siteConfig.blog.homeDescription,
        siteConfig.name,
      ),
    ),
    {
      headers: { "Content-Type": "image/png" },
    },
  );
