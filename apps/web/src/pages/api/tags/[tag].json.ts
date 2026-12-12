import { tagPaths } from "../../../utils/archive";
import type { GetStaticPaths, APIRoute } from "astro";
import { z } from "zod";
import {
  type ApiMeta,
  PostSummarySchema,
  type SerializablePost,
  serializePostSummary,
} from "../../../utils/api-schemas";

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

export const getStaticPaths = tagPaths satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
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
