import sitemap, { ChangeFreqEnum } from "@astrojs/sitemap";
import brand from "@hmziq/brand-astro/integration";
import { defineConfig } from "astro/config";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { siteConfig } from "../../site.config.ts";
import { ogMaker } from "./og-maker.plugin.ts";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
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
    brand({ site: "./src/site.ts" }),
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
    plugins: [ogMaker()],
    // Post link cards render at build time with the kit's static fonts. The
    // folder is fixed here because a bundled chunk can't find it relatively.
    define: {
      BRAND_FONTS_DIR: JSON.stringify(path.resolve(__dirname, "../../vendor/brand/assets/fonts")),
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "."),
        "@root": path.resolve(__dirname, "../../"),
        // The link-card renderer reads the kit's social card sources (site-owned OG cards).
        "$brand-assets": path.resolve(__dirname, "../../vendor/brand/assets"),
        // Only the OG experiment files (components/og, pages/og-lab) still import
        // kit files as $brand/...; everything else uses #brand/*.
        $brand: path.resolve(__dirname, "../../vendor/brand/packages/brand-astro/src"),
      },
    },
    server: {
      proxy: {
        "/api/newsletter": "http://localhost:8788",
      },
    },
  },
});
