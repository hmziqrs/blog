import { z } from "zod";
import type { GetStaticPaths, APIRoute } from "astro";
import { type ApiMeta } from "../../utils/api-schemas";
import { getOptionalPagePaths, type OptionalPageEntry } from "../../utils/optional-pages";

const enabledPages = getOptionalPagePaths().map((entry) => entry.props.page) as [
  OptionalPageEntry["page"],
  ...OptionalPageEntry["page"][],
];

export const apiMeta = {
  operationId: "getPageConfig",
  summary: "Page configuration",
  description: `Returns the configuration for an optional page (${enabledPages.join(", ")}).`,
  tags: ["pages"],
  parameters: {
    page: z.enum(enabledPages).describe("Page identifier."),
  },
  response: z.object({
    page: z.string(),
    config: z.record(z.string(), z.unknown()),
  }),
} satisfies ApiMeta;

export const getStaticPaths = (() => getOptionalPagePaths()) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const { page, config } = props as OptionalPageEntry;

  return new Response(JSON.stringify({ page, config }), {
    headers: { "Content-Type": "application/json" },
  });
};
