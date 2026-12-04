import { getCollection } from "astro:content";
import type { GetStaticPaths, APIRoute } from "astro";
import { z } from "zod";
import {
  type ApiMeta,
  PostDetailSchema,
  type SerializablePost,
  serializePostSummary,
} from "../../../utils/api-schemas";

export const apiMeta = {
  operationId: "getPostBySlug",
  summary: "Get a single post",
  description: "Returns a single post with its full markdown body.",
  tags: ["posts"],
  parameters: {
    slug: z.string().describe("Post slug (filename without extension)."),
  },
  response: PostDetailSchema,
} satisfies ApiMeta;

export const getStaticPaths = (async () => {
  const posts = await getCollection("posts", ({ data }) => !data.draft);
  return posts.map((post) => ({
    params: { slug: post.id },
    props: { post },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as {
    post: SerializablePost & { body?: string };
  };

  return new Response(
    JSON.stringify({
      ...serializePostSummary(post),
      body: post.body ?? "",
    }),
    { headers: { "Content-Type": "application/json" } },
  );
};
