import { logAnalyticsEvent } from "@hmziqrs/brand-core/firebase-analytics";

export function trackPostView(slug: string, topic?: string) {
  logAnalyticsEvent("post_view", { slug, ...(topic ? { topic } : {}) });
}
