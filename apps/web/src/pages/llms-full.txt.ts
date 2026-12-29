import { archive } from "#src/utils/archive";
import type { APIRoute } from "astro";
import { siteConfig } from "#src/config/site";

export const GET: APIRoute = async () => {
  const { posts } = await archive();

  const lines: string[] = [];
  lines.push(`# ${siteConfig.name}`);
  lines.push("");
  lines.push(`> ${siteConfig.blog.homeDescription}`);
  lines.push("");

  for (const post of posts) {
    lines.push(`## ${post.data.title}`);
    lines.push("");
    if (post.data.description) {
      lines.push(post.data.description);
      lines.push("");
    }
    const body = post.body ?? "";
    lines.push(body);
    lines.push("");
    lines.push("---");
    lines.push("");
  }

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
