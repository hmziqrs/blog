import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection, type CollectionEntry } from "astro:content";
import { formatDate } from "../../utils/brand";
import { coverFile, renderPostCard } from "../../utils/og-card";

export const getStaticPaths = (async () => {
  const posts = await getCollection("posts", ({ data }) => !data.draft);
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ post: CollectionEntry<"posts"> }> = ({ props }) => {
  const { title, date, cover } = props.post.data;
  return new Response(new Uint8Array(renderPostCard(title, formatDate(date), coverFile(cover))), {
    headers: { "Content-Type": "image/png" },
  });
};
