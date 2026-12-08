import path from "node:path";
import type { Plugin, ViteDevServer } from "vite";

// Dev-only: static routes can't read the query string the OG card maker sends.
// Astro restarts dev only when astro.config.ts changes, so save it after editing this file.

type Renderer = typeof import("./src/utils/og-card");
type Template = typeof import("@hmziq/brand-core/social/signed");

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
            load<Template>(server, "@hmziq/brand-core/social/signed"),
          ]);
          const look: Record<string, number> = {};
          for (const key of Object.keys(coverLook)) {
            const value = Number(q.get(key));
            if (q.has(key) && Number.isFinite(value)) look[key] = value;
          }
          const cover = q.get("cover");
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
      server.middlewares.use("/__og-maker.png", (req, res) => {
        render(req, res).catch((error: unknown) => {
          if (res.headersSent) return;
          res.statusCode = 500;
          res.end(String(error instanceof Error ? error.stack : error));
        });
      });
    },
  };
}
