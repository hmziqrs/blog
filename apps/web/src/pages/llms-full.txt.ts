import { llmsFullText, llmsText } from "@hmziqrs/brand-core/llms";
import type { APIRoute } from "astro";
import { siteConfig } from "#src/config/site";
import { archive } from "#src/utils/archive";
import { postEntry } from "#src/utils/post-entry";

export const GET: APIRoute = async () => {
  const { posts } = await archive();
  const header = llmsText({ name: siteConfig.name, tagline: siteConfig.blog.homeDescription });
  const body = llmsFullText({}, posts.map(postEntry));

  return new Response(`${header}\n---\n\n${body}`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
