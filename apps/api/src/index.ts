import app from "./app";
import type { Bindings } from "./env";
import type { NewsletterMessage } from "./modules/newsletter/queue";
import { handleQueueBatch } from "./modules/newsletter/queue-consumer";

export default {
  fetch: app.fetch,
  queue(batch, env: Bindings) {
    return handleQueueBatch(batch as MessageBatch<NewsletterMessage>, env);
  },
} satisfies ExportedHandler<Bindings>;
