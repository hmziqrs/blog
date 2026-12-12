import { defineConfig } from "cf/config";

export default defineConfig(({ mode }) => {
  const staging = mode === "staging";

  return {
    worker: {
      name: staging ? "hmziqblog-web-staging" : "hmziqblog-web",
      compatibilityDate: "2026-11-01",
      domains: [staging ? "blog-staging.hmziq.rs" : "blog.hmziq.rs"],
      workersDev: false,
      previewUrls: false,
      cache: { enabled: false },
      assets: {
        htmlHandling: "auto-trailing-slash",
        notFoundHandling: "404-page",
        runWorkerFirst: false,
      },
    },
  };
});
