import { z } from "zod";
import type { GetStaticPaths, APIRoute } from "astro";
import { type ApiMeta } from "../../utils/api-schemas";
import { getOptionalPagePaths, type OptionalPageEntry } from "../../utils/optional-pages";

export const apiMeta = {
  operationId: "getPageConfig",
  summary: "Page configuration",
  description: "Returns the configuration for an optional page (about, contact, privacy, terms).",
  tags: ["pages"],
  parameters: {
    page: z.enum(["about", "contact", "privacy", "terms"]).describe("Page identifier."),
  },
  response: z.object({
    page: z.string(),
    config: z.record(z.string(), z.unknown()),
  }),
} satisfies ApiMeta;

export const getStaticPaths = (() => getOptionalPagePaths()) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { page, config } = props as OptionalPageEntry;

  return new Response(JSON.stringify({ page, config }), {
    headers: { "Content-Type": "application/json" },
  });
};
