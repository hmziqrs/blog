import { archive } from "../../../utils/archive";
import type { APIRoute } from "astro";
import { z } from "zod";
import { type ApiMeta, TagSchema } from "../../../utils/api-schemas";

export const apiMeta = {
  operationId: "getTags",
  summary: "List tags",
  description: "Returns all tags with post counts, sorted by post count (descending).",
  tags: ["tags"],
  response: z.object({ tags: z.array(TagSchema) }),
} satisfies ApiMeta;

export const GET: APIRoute = async () => {
  const { tags: groups } = await archive();
  const tags = groups
    .toSorted((a, b) => b[1].length - a[1].length)
    .map(([tag, posts]) => ({ tag, count: posts.length }));

  return new Response(JSON.stringify({ tags }), {
    headers: { "Content-Type": "application/json" },
  });
};
