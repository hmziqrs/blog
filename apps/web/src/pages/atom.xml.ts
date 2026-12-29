import type { APIRoute } from "astro";
import { archive } from "#src/utils/archive";
import { feedSite } from "#src/utils/feed-site";
import { atomXml } from "#src/utils/feeds";

export const GET: APIRoute = async () => {
  const { posts } = await archive();
  return new Response(atomXml(feedSite, posts), {
    headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
  });
};
