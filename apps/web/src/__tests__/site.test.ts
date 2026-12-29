import { describe, expect, test } from "bun:test";
import { twitterHandle } from "@hmziqrs/brand-core/head";
import brandMessages from "#root/messages/brand/en.json";
import site from "#src/site";
import { relatedPosts } from "#src/utils/posts";
import { profileUrls } from "#src/utils/profile-urls";

describe("twitterHandle", () => {
  test("extracts the handle from an x.com URL", () => {
    expect(twitterHandle("https://x.com/hmziqrs")).toBe("@hmziqrs");
  });

  test("extracts the handle from a twitter.com URL", () => {
    expect(twitterHandle("https://twitter.com/hmziqrs")).toBe("@hmziqrs");
  });

  test("handles a trailing slash and a query", () => {
    expect(twitterHandle("https://x.com/hmziqrs/")).toBe("@hmziqrs");
    expect(twitterHandle("https://x.com/hmziqrs?ref=blog.hmziq.rs")).toBe("@hmziqrs");
  });

  test("returns undefined when there is no handle", () => {
    expect(twitterHandle("https://x.com/")).toBeUndefined();
    expect(twitterHandle("")).toBeUndefined();
    expect(twitterHandle(undefined)).toBeUndefined();
  });
});

describe("site config", () => {
  test("names profiles without the referral query", () => {
    expect(profileUrls).toContain("https://github.com/hmziqrs");
    expect(profileUrls.filter((url) => url.includes("?"))).toEqual([]);
  });

  test("reads the X handle from the socials", () => {
    expect(site.handle("x")).toBe("hmziqrs");
  });

  test("keeps the manifest names", () => {
    expect(site.name).toBe("Hmziq blog");
    expect(site.shortName).toBe("Hmziq");
  });

  test("posts the newsletter signup as JSON with the captcha answer as token", () => {
    expect(site.newsletter?.action).toEndWith("/api/newsletter/subscribe");
    expect(site.newsletter?.mode).toBe("json");
    expect(site.newsletter?.rename).toEqual({ "cf-turnstile-response": "token" });
  });

  test("keeps signup messages consistent with immediate activation", () => {
    expect(brandMessages.brandkit_kit_newsletter_done).toBe("You're subscribed.");
    expect(site.newsletter?.page).toBe("/newsletter/");
  });

  test("links topics and tags to their pages", () => {
    expect(site.topicHref?.("Engineering")).toBe("/category/engineering/");
    expect(site.topicLabel("engineering")).toBe("Engineering");
    expect(site.tagHref?.("web dev")).toBe("/tags/web%20dev/");
  });

  test("marks Categories current on a category page", () => {
    const categories = site.nav.find((item) => item.label === "Categories");
    expect(categories && site.isCurrent(categories, "/category/engineering/")).toBe(true);
  });

  test("writes dates with the long month", () => {
    expect(site.date(new Date("2026-05-10T00:00:00Z"))).toBe("May 10, 2026");
  });
});

const post = (id: string, category: string, tags: string[], date: string, draft = false) => ({
  id,
  data: { category, tags, date: new Date(date), draft },
});

describe("relatedPosts", () => {
  const posts = [
    post("a", "engineering", ["astro", "cloudflare"], "2026-05-10"),
    post("b", "engineering", ["astro"], "2026-04-01"),
    post("c", "notes", ["astro", "cloudflare"], "2026-03-01"),
    post("d", "notes", ["rust"], "2026-06-01"),
    post("e", "engineering", ["astro", "cloudflare"], "2026-06-01", true),
  ];

  test("scores shared tags double and a shared category once, skipping drafts and the post itself", () => {
    const related = relatedPosts(posts, {
      id: "a",
      tags: ["astro", "cloudflare"],
      category: "engineering",
    });
    expect(related.map((p) => p.id)).toEqual(["c", "b"]);
  });

  test("leaves out posts with nothing in common and caps the list", () => {
    const related = relatedPosts(posts, { id: "x", tags: ["astro"], category: "engineering" }, 1);
    expect(related.map((p) => p.id)).toEqual(["a"]);
  });
});
