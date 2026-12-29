import type { CollectionEntry } from "astro:content";
import type { APIRoute, GetStaticPaths } from "astro";
import { postPaths } from "#src/utils/archive";
import { postTwin } from "#src/utils/post-entry";

export const getStaticPaths = postPaths satisfies GetStaticPaths;

export const GET: APIRoute<{ post: CollectionEntry<"posts"> }> = ({ props: { post } }) =>
  new Response(postTwin(post), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
