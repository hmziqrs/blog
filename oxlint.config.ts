import { defineConfig } from "oxlint";
import base from "@hmziq/brand-check/oxlint";
import typeAware from "@hmziq/brand-check/oxlint/type-aware";

export default defineConfig({
  extends: [base, typeAware],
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
