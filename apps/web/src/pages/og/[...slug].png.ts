import { postPaths } from "../../utils/archive";
import type { APIRoute, GetStaticPaths } from "astro";
import type { CollectionEntry } from "astro:content";
import { site } from "#brand/site.ts";
import { coverFile, renderPostCard } from "../../utils/og-card";

export const getStaticPaths = postPaths satisfies GetStaticPaths;

export const GET: APIRoute<{ post: CollectionEntry<"posts"> }> = ({ props }) => {
  const { title, date, cover } = props.post.data;
  return new Response(new Uint8Array(renderPostCard(title, site.date(date), coverFile(cover))), {
    headers: { "Content-Type": "image/png" },
  });
};
