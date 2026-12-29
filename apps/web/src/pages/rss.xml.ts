import type { APIRoute } from "astro";
import { archive } from "#src/utils/archive";
import { feedSite } from "#src/utils/feed-site";
import { rssXml } from "#src/utils/feeds";

export const GET: APIRoute = async () => {
  const { posts } = await archive();
  return new Response(rssXml(feedSite, posts), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
