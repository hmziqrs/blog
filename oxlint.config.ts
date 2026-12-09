import { defineConfig } from "oxlint";
import base from "@hmziqrs/brand-check/oxlint";
import { serverOverride } from "@hmziqrs/brand-check/oxlint/server";
import typeAware from "@hmziqrs/brand-check/oxlint/type-aware";

export default defineConfig({
  extends: [base, typeAware],
  rules: {
    "no-nested-ternary": "error",
    "no-underscore-dangle": ["error", { allow: ["__dirname", "__initAnalytics"] }],
  },
  overrides: [
    serverOverride(["apps/api/src/**", "apps/newsletter-preview/src/**"]),
    {
      files: ["**/*.config.js"],
      rules: {
        "typescript/no-unsafe-argument": "off",
      },
    },
  ],
});
