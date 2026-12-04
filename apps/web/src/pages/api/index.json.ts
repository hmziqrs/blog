import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { z } from "zod";
import { type ApiMeta, PostSummarySchema, serializePostSummary } from "../../utils/api-schemas";
import { sortByDateDesc } from "../../utils/posts";

export const apiMeta = {
  operationId: "getAllPosts",
  summary: "List all posts",
  description: "Returns all published posts sorted by date (newest first).",
  tags: ["posts"],
  response: z.object({ posts: z.array(PostSummarySchema) }),
} satisfies ApiMeta;

export const GET: APIRoute = async () => {
  const posts = sortByDateDesc(await getCollection("posts", ({ data }) => !data.draft));

  return new Response(
    JSON.stringify({
      posts: posts.map(serializePostSummary),
    }),
    { headers: { "Content-Type": "application/json" } },
  );
};
