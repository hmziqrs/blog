import type { APIRoute } from "astro";
import content from "@root/README.md?raw";
import { type ApiMeta, ReadmeSchema } from "#src/utils/api-schemas";

export const apiMeta = {
  operationId: "getReadme",
  summary: "README content",
  description: "Returns the repository README as raw markdown.",
  tags: ["meta"],
  response: ReadmeSchema,
} satisfies ApiMeta;

export const GET: APIRoute = () => {
  const titleMatch = content.match(/<h1[^>]*>(.+)<\/h1>/);
  const title = titleMatch?.[1] ?? "README";

  return new Response(
    JSON.stringify({
      title,
      source: "https://github.com/hmziqrs/blog/blob/master/README.md",
      content,
    }),
    { headers: { "Content-Type": "application/json" } },
  );
};
