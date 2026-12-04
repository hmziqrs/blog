import { logAnalyticsEvent } from "./client";

export function trackEvent(name: string, params?: Record<string, unknown>) {
  logAnalyticsEvent(name, params);
}

export function trackPageView(path: string) {
  trackEvent("page_view", { page_path: path });
}

export function trackPostView(slug: string, title: string) {
  trackEvent("post_view", { post_slug: slug, post_title: title });
}

export function trackOutboundClick(url: string) {
  trackEvent("outbound_click", { url });
}
