import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig(({ mode }) => {
  const staging = mode === "staging";
  const queueName = staging ? "newsletter-send-staging" : "newsletter-send";
  const dlqName = staging ? "newsletter-dlq-staging" : "newsletter-dlq";
  const origin = staging ? "https://blog-staging.hmziq.rs" : "https://blog.hmziq.rs";

  return {
    worker: {
      name: staging ? "hmziqblog-api-staging" : "hmziqblog-api",
      entrypoint: "./src/index.ts",
      compatibilityDate: "2025-10-11",
      workersDev: staging,
      triggers: [
        ...(staging
          ? []
          : [
              triggers.fetch({
                pattern: "blog.hmziq.rs/api/newsletter/*",
                zone: "hmziq.rs",
              }),
            ]),
        triggers.queue({
          name: queueName,
          maxBatchSize: 10,
          maxBatchTimeout: 30,
          deadLetterQueue: dlqName,
        }),
      ],
      env: {
        ENVIRONMENT: bindings.text(staging ? "staging" : "production"),
        ALLOWED_ORIGIN: bindings.text(origin),
        SITE_URL: bindings.text(origin),
        RATE_LIMIT_KV: bindings.kv({
          id: staging ? "b792ca50c8eb46eea981f0df548aaa81" : "57db2a94a1ef4430b6ad14820deecd79",
        }),
        DB: bindings.d1({
          name: staging ? "blog-db-staging" : "blog-db",
          id: staging ? "72adfed4-d696-4b04-88a6-9ae61cc21ce1" : "66bfbc09-3aa2-4ede-88d3-4e06f280d2bb",
        }),
        SEND_EMAIL: bindings.sendEmail(),
        NEWSLETTER_QUEUE: bindings.queue({
          name: queueName,
        }),
      },
    },
  };
});
