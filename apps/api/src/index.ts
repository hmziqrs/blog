import app from "./app";
import type { Bindings } from "./env";
import type { NewsletterMessage } from "./modules/newsletter/queue";
import { handleDeadLetterBatch, handleQueueBatch } from "./modules/newsletter/queue-consumer";

export default {
  fetch: app.fetch,
  queue(batch, env) {
    const handle = batch.queue.startsWith("newsletter-dlq") ? handleDeadLetterBatch : handleQueueBatch;
    return handle(batch, env);
  },
} satisfies ExportedHandler<Bindings, NewsletterMessage>;
