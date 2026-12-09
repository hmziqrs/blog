import { defineConfig } from "@hmziqrs/brand-check";

export default defineConfig({
  since: "8772334",
  scopes: [
    {
      name: "web",
      paths: ["apps/web/src"],
      html: "apps/web/dist",
      stylesheet: "apps/web/src/styles/global.css",
      profile: "hmziq",
      enable: ["comments"],
      exempt: {
        colors: [
          "apps/web/src/components/og/**",
          "apps/web/src/pages/og/**",
          "apps/web/src/pages/og-cards/**",
          "apps/web/src/pages/og-lab/**",
          "apps/web/src/pages/og-maker/**",
          "apps/web/src/pages/og.png.ts",
          "apps/web/src/pages/og-x.png.ts",
          "apps/web/src/utils/og-card.ts",
          "apps/web/src/utils/og-variants.ts",
          "apps/web/src/utils/page-cards.ts",
        ],
        "above-h1": ["apps/web/dist/vespervale/**"],
        scale: ["apps/web/src/components/og/**", "apps/web/src/pages/og-cards/**", "apps/web/src/pages/og-lab/**"],
        "scale-names": [
          "apps/web/src/components/og/**",
          "apps/web/src/pages/og-cards/**",
          "apps/web/src/pages/og-lab/**",
        ],
      },
    },
    {
      name: "repo",
      paths: ["apps/api/src", "apps/native", "packages", "scripts", "site.config.ts"],
      rules: ["comments", "suppressions"],
    },
  ],
});
