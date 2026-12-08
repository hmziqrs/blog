import { defineConfig } from "oxlint";

export default defineConfig({
  rules: {
    "no-nested-ternary": "error",
    "no-underscore-dangle": ["error", { allow: ["__dirname", "__initAnalytics"] }],
  },
  overrides: [
    {
      files: ["apps/api/src/**"],
      rules: {
        "no-console": "off",
      },
    },
    {
      files: ["apps/newsletter-preview/src/**"],
      rules: {
        "no-console": "off",
      },
    },
    {
      files: ["**/*.config.js"],
      rules: {
        "typescript/no-unsafe-argument": "off",
      },
    },
  ],
});
