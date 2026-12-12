import type { CollectionEntry } from "astro:content";
import { postPaths } from "../../utils/archive";
import type { GetStaticPaths, APIRoute } from "astro";

export const getStaticPaths = postPaths satisfies GetStaticPaths;

export const GET: APIRoute<{ post: CollectionEntry<"posts"> }> = ({ props: { post } }) => {
  return new Response(post.body ?? "", {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};
