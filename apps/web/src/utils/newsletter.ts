import type { NewsletterMessage } from "#brand/components/newsletter-form.astro";

/** The signup form's messages, in the blog's own words. `{time}` is the wait left. */
export const newsletterMessages: Partial<Record<NewsletterMessage, string>> = {
  invalid: "Enter a valid email address.",
  captcha: "Complete the check first.",
  sending: "Subscribing…",
  done: "Subscribed. Check your inbox to confirm.",
  busy: "Too many attempts. Try again in {time}.",
  failed: "Subscription failed. Try again.",
  offline: "Something went wrong. Try again.",
};
