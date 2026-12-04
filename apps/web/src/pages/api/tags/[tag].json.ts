import { getCollection } from "astro:content";
import type { GetStaticPaths, APIRoute } from "astro";
import { z } from "zod";
import {
  type ApiMeta,
  PostSummarySchema,
  type SerializablePost,
  serializePostSummary,
} from "../../../utils/api-schemas";
import { sortByDateDesc } from "../../../utils/posts";

export const apiMeta = {
  operationId: "getPostsByTag",
  summary: "Posts by tag",
  description: "Returns all published posts with the given tag.",
  tags: ["tags"],
  parameters: {
    tag: z.string().describe("Tag name (URL-encoded)."),
  },
  response: z.object({
    tag: z.string(),
    posts: z.array(PostSummarySchema),
  }),
} satisfies ApiMeta;

export const getStaticPaths = (async () => {
  const posts = await getCollection("posts", ({ data }) => !data.draft);
  const allTags = new Set(posts.flatMap((p) => p.data.tags));
  return [...allTags].map((tag) => ({
    params: { tag: encodeURIComponent(tag) },
    props: {
      tag,
      posts: sortByDateDesc(posts.filter((p) => p.data.tags.includes(tag))),
    },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { tag, posts } = props as {
    tag: string;
    posts: SerializablePost[];
  };

  return new Response(
    JSON.stringify({
      tag,
      posts: posts.map(serializePostSummary),
    }),
    { headers: { "Content-Type": "application/json" } },
  );
};
