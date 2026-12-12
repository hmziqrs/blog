import type { CollectionEntry } from "astro:content";
import { postPaths } from "../../../utils/archive";
import type { GetStaticPaths, APIRoute } from "astro";
import { z } from "zod";
import { type ApiMeta, PostDetailSchema, serializePostSummary } from "../../../utils/api-schemas";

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

export const getStaticPaths = postPaths satisfies GetStaticPaths;

export const GET: APIRoute<{ post: CollectionEntry<"posts"> }> = ({ props: { post } }) => {
  return new Response(
    JSON.stringify({
      ...serializePostSummary(post),
      body: post.body ?? "",
    }),
    { headers: { "Content-Type": "application/json" } },
  );
};
