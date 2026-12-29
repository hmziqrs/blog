import { defineConfig } from "@hmziqrs/brand-check";

export default defineConfig({
  scopes: [
    {
      name: "web",
      paths: ["apps/web/src", "apps/web/og-lab"],
      html: "apps/web/dist",
      stylesheet: "apps/web/src/styles/global.css",
      profile: "hmziq",
      enable: ["comments"],
      exempt: {
        colors: [
          "apps/web/og-lab/**",
          "apps/web/src/pages/og/**",
          "apps/web/src/pages/og.png.ts",
          "apps/web/src/pages/og-x.png.ts",
          "apps/web/src/utils/og-card.ts",
          "apps/web/src/utils/page-cards.ts",
        ],
        scale: ["apps/web/og-lab/**"],
        "scale-names": ["apps/web/og-lab/**"],
      },
    },
    {
      name: "repo",
      paths: [
        "apps/api/src",
        "apps/native",
        "apps/newsletter-preview/src",
        "apps/web/astro.config.ts",
        "apps/web/cloudflare.config.ts",
        "brand.config.ts",
        "packages",
        "scripts",
      ],
      rules: ["comments", "suppressions"],
    },
    {
      name: "i18n",
      paths: ["apps/web/src"],
      rules: [],
      enable: ["messages", "locale-links", "intl", "rtl"],
      exempt: Object.fromEntries(
        ["messages", "locale-links", "intl", "rtl"].map((rule) => [rule, ["**/paraglide/**"]]),
      ),
    },
  ],
});
