import sitemap, { ChangeFreqEnum } from "@astrojs/sitemap";
import brand from "@hmziqrs/brand-astro/integration";
import { defineConfig } from "astro/config";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { loadEnv } from "vite";
import { ogLab } from "./og-lab/extension.ts";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

function astroMode(argv: readonly string[]): string {
  const at = argv.indexOf("--mode");
  const mode = at === -1 ? argv.find((arg) => arg.startsWith("--mode="))?.slice("--mode=".length) : argv[at + 1];
  return mode ?? (argv.includes("build") ? "production" : "development");
}

// why: site.config.ts reads PUBLIC_SITE_URL when it loads, before Vite reads the root .env; values set in the real environment still win.
const rootEnv = loadEnv(astroMode(process.argv), path.resolve(__dirname, "../../"), "PUBLIC_");
for (const [key, value] of Object.entries(rootEnv)) {
  process.env[key] ??= value;
}

const { siteConfig } = await import("../../site.config.ts");
const normalizeUrl = (url: string) => url.replace(/\/+$/, "");

export default defineConfig({
  output: "static",
  site: siteConfig.publicSiteUrl,
  base: siteConfig.basePath,
  /* Dev only: listen on the network too, so a phone on the same Wi-Fi can open it. */
  server: { host: true },
  integrations: [
    // The brand kit: Tailwind, the brand Markdown plugins (Astro's highlighter
    // off), the site config from src/site.ts, the icon pack and the brand check.
    brand({ site: "./src/site.ts", check: "error", extensions: [ogLab()] }),
    sitemap({
      filter: (page) => {
        // Exclude utility/noindexed pages that shouldn't be in the sitemap
        const excludePaths = ["/newsletter/unsubscribe", "/api-docs"];
        if (excludePaths.some((p) => page.includes(p))) return false;
        // Exclude the newsletter hub itself (noindexed while there are no issues to
        // list), but keep future /newsletter/<slug> issue pages sitemap-eligible.
        if (/\/newsletter\/?$/.test(new URL(page).pathname)) return false;
        return true;
      },
      serialize(item) {
        // Add changefreq and priority based on page type
        if (normalizeUrl(item.url) === normalizeUrl(siteConfig.publicSiteUrl)) {
          item.changefreq = ChangeFreqEnum.DAILY;
          item.priority = 1.0;
        } else if (item.url.includes("/posts/")) {
          item.changefreq = ChangeFreqEnum.WEEKLY;
          item.priority = 0.8;
        } else if (item.url.includes("/tags/") || item.url.includes("/category/")) {
          item.changefreq = ChangeFreqEnum.WEEKLY;
          item.priority = 0.6;
        } else {
          item.changefreq = ChangeFreqEnum.MONTHLY;
          item.priority = 0.5;
        }
        return item;
      },
    }),
  ],
  vite: {
    envDir: "../../",
    resolve: {
      alias: {
        "@root": path.resolve(__dirname, "../../"),
      },
    },
    server: {
      proxy: {
        "/api/newsletter": "http://localhost:8788",
      },
    },
  },
});
