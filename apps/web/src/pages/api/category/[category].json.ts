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
  operationId: "getPostsByCategory",
  summary: "Posts in a category",
  description: "Returns all published posts in the given category.",
  tags: ["categories"],
  parameters: {
    category: z.string().describe("Category name (URL-encoded)."),
  },
  response: z.object({
    category: z.string(),
    posts: z.array(PostSummarySchema),
  }),
} satisfies ApiMeta;

export const getStaticPaths = (async () => {
  const posts = await getCollection("posts", ({ data }) => !data.draft);
  const allCategories = new Set(posts.map((p) => p.data.category));
  return [...allCategories].map((category) => ({
    params: { category: encodeURIComponent(category.toLowerCase()) },
    props: {
      category,
      posts: sortByDateDesc(posts.filter((p) => p.data.category === category)),
    },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { category, posts } = props as {
    category: string;
    posts: SerializablePost[];
  };

  return new Response(
    JSON.stringify({
      category,
      posts: posts.map(serializePostSummary),
    }),
    { headers: { "Content-Type": "application/json" } },
  );
};
