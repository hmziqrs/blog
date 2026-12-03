import path from "node:path";
import type { Plugin, ViteDevServer } from "vite";

/*
 * Dev only: serves /__og-maker.png, a post's link card drawn by the real
 * build-time renderer with the cover's look taken from the query string.
 * The OG card maker page (/og-maker) points its preview here. Static routes
 * can't read query strings, hence a dev-server middleware. Never part of a
 * production build.
 *
 * Astro restarts the dev server only when astro.config.ts changes, so after
 * editing this file, save astro.config.ts too.
 */

type Renderer = typeof import("./src/utils/og-card");
type Template = typeof import("../../vendor/brand/assets/social/source/signed.ts");

async function load<T>(server: ViteDevServer, file: string): Promise<T> {
  const envs = server.environments as Record<
    string,
    { runner?: { import: (id: string) => Promise<unknown> } }
  >;
  for (const name of ["ssr", "prerender", "astro"]) {
    const runner = envs[name]?.runner;
    if (runner) return (await runner.import(file)) as T;
  }
  return (await server.ssrLoadModule(file)) as T;
}

export function ogMaker(): Plugin {
  return {
    name: "og-maker",
    apply: "serve",
    configureServer(server) {
      const render = async (req: { url?: string }, res: import("node:http").ServerResponse) => {
        try {
          const url = new URL(req.url ?? "", "http://localhost");
          const q = url.searchParams;
          const [{ coverFile, renderPostCard }, { coverLook }] = await Promise.all([
            load<Renderer>(server, "/src/utils/og-card.ts"),
            load<Template>(server, "$brand-assets/social/source/signed.ts"),
          ]);
          const look: Record<string, number> = {};
          for (const key of Object.keys(coverLook)) {
            const value = Number(q.get(key));
            if (q.has(key) && Number.isFinite(value)) look[key] = value;
          }
          const cover = q.get("cover");
          // Live posts sit in content/, staging posts in content-staging/, both at the repo root.
          const dir = path.resolve(
            server.config.root,
            "../..",
            q.get("source") === "live" ? "content" : "content-staging",
            "posts/media",
          );
          const file = cover ? coverFile(`./media/${path.basename(cover)}`, dir) : undefined;
          const pad = q.has("pad") ? Number(q.get("pad")) : undefined;
          const png = renderPostCard(
            q.get("title") ?? "",
            q.get("date") ?? "",
            file && { ...file, look },
            pad,
          );
          res.setHeader("Content-Type", "image/png");
          res.setHeader("Cache-Control", "no-store");
          res.end(png);
        } catch (error) {
          res.statusCode = 500;
          res.end(String(error instanceof Error ? error.stack : error));
        }
      };
      server.middlewares.use("/__og-maker.png", (req, res, next) => {
        render(req, res).catch(next);
      });
    },
  };
}
