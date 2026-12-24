import path from "node:path";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig(async () => {
  const migrations = await readD1Migrations(path.join(import.meta.dirname, "migrations"));
  return {
    plugins: [
      cloudflareTest({
        config: "./cloudflare.config.ts",
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations,
            NEWSLETTER_SEND_SECRET: "local-dev-secret",
            EMAIL_FROM_ADDRESS: "noreply@test.example.com",
          },
        },
      }),
    ],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "."),
      },
    },
    test: {
      setupFiles: ["./test/apply-migrations.ts"],
    },
  };
});
