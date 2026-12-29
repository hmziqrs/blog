import brand from "@hmziqrs/brand-astro/integration";
import { defineConfig } from "astro/config";
import path from "node:path";
import { loadEnv } from "vite";
import { ogLab } from "./og-lab/extension.ts";
import { preloadHeaders } from "./preload-headers.ts";

const repoRoot = path.resolve(import.meta.dirname, "../..");

function astroMode(argv: readonly string[]): string {
  const at = argv.indexOf("--mode");
  const mode = at === -1 ? argv.find((arg) => arg.startsWith("--mode="))?.slice("--mode=".length) : argv[at + 1];
  return mode ?? (argv.includes("build") ? "production" : "development");
}

// why: @blog/site/config reads PUBLIC_SITE_URL when it loads, before Vite reads the root .env; values set in the real environment still win.
const rootEnv = loadEnv(astroMode(process.argv), repoRoot, "PUBLIC_");
for (const [key, value] of Object.entries(rootEnv)) {
  process.env[key] ??= value;
}

const { siteConfig } = await import("@blog/site/config");

export default defineConfig({
  output: "static",
  site: siteConfig.publicSiteUrl,
  base: siteConfig.basePath,
  trailingSlash: "always",
  prefetch: { defaultStrategy: "hover" },
  devToolbar: { enabled: false },
  server: { host: true },
  integrations: [
    brand({
      site: "./src/site.ts",
      check: "error",
      fonts: { sans: true, mono: true, arabic: false },
      extensions: [ogLab()],
    }),
    preloadHeaders(),
  ],
  vite: {
    envDir: repoRoot,
    resolve: {
      alias: {
        "@root": repoRoot,
      },
    },
    build: {
      assetsInlineLimit: (filePath) => (/\.woff2?$/.test(filePath) ? false : undefined),
    },
    server: {
      proxy: {
        "/api/newsletter": "http://localhost:8788",
      },
    },
  },
});
