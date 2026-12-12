import { archive } from "../../utils/archive";
import type { APIRoute } from "astro";
import { z } from "zod";
import { type ApiMeta, CategorySchema } from "../../utils/api-schemas";

export const apiMeta = {
  operationId: "getCategories",
  summary: "List categories",
  description: "Returns all categories with post counts, sorted by count descending.",
  tags: ["categories"],
  response: z.object({ categories: z.array(CategorySchema) }),
} satisfies ApiMeta;

export const GET: APIRoute = async () => {
  const { categories: groups } = await archive();
  const categories = groups
    .toSorted((a, b) => b[1].length - a[1].length)
    .map(([category, posts]) => ({ category, count: posts.length }));

  return new Response(JSON.stringify({ categories }), {
    headers: { "Content-Type": "application/json" },
  });
};
