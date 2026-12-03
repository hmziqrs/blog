import type { APIRoute, GetStaticPaths } from "astro";
import { renderPageCard } from "../../../utils/og-card";
import { pageCards, type PageCard } from "../../../utils/page-cards";

/* A 1200×630 link card for each inner page: its h1 and lede, with rings. */

export const getStaticPaths = (async () =>
  (await pageCards()).map((card) => ({
    params: { page: card.path.replace(/^\/+/, "") },
    props: { card },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ card: PageCard }> = ({ props }) =>
  new Response(
    new Uint8Array(renderPageCard(props.card.heading, props.card.lede, props.card.path)),
    {
      headers: { "Content-Type": "image/png" },
    },
  );
