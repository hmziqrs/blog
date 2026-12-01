import sitemap, { ChangeFreqEnum } from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { unified } from "@astrojs/markdown-remark";
import { callout } from "@hmziq/brand-core/markdown/callout";
import { codeMeta } from "@hmziq/brand-core/markdown/code-meta";
import { headingAnchor } from "@hmziq/brand-core/markdown/heading-anchor";
import { table } from "@hmziq/brand-core/markdown/table";
import { siteConfig } from "../../site.config.ts";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  output: "static",
  site: siteConfig.publicSiteUrl,
  base: siteConfig.basePath,
  /* Dev only: listen on the network too, so a phone on the same Wi-Fi can open it. */
  server: { host: true },
  integrations: [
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
        if (item.url === siteConfig.publicSiteUrl + "/") {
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
  markdown: {
    // The brand kit highlights fenced code with Shiki and the --code-* tokens
    // (BRAND.md section 2, "Code highlighting"); Astro's own highlighter stays off.
    syntaxHighlight: false,
    processor: unified({ rehypePlugins: [headingAnchor, callout, codeMeta, table] }),
  },
  vite: {
    envDir: "../../",
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "."),
        "@root": path.resolve(__dirname, "../../"),
        $brand: path.resolve(__dirname, "../../vendor/brand/packages/brand-astro/src"),
      },
    },
    ssr: {
      noExternal: ["@hmziq/brand-core"],
    },
    server: {
      proxy: {
        "/api/newsletter": "http://localhost:8788",
      },
    },
  },
});
