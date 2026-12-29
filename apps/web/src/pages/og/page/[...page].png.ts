import type { APIRoute, GetStaticPaths } from "astro";
import { renderPageCard } from "#src/utils/og-card";
import { pageCards, type PageCard } from "#src/utils/page-cards";

export const getStaticPaths = (async () =>
  [...(await pageCards()).values()].map((card) => ({
    params: { page: card.path.replace(/^\/+/, "") },
    props: { card },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ card: PageCard }> = async ({ props }) =>
  new Response(new Uint8Array(await renderPageCard(props.card.heading, props.card.lede, props.card.path)), {
    headers: { "Content-Type": "image/png" },
  });
