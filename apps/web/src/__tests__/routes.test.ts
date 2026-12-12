import { describe, expect, test } from "bun:test";
import { createRoutes, defineSiteConfig, toAbsoluteUrl } from "@blog/site";

describe("route helpers", () => {
  test("builds root routes without duplicating slashes", () => {
    const routes = createRoutes("/");

    expect(routes.home).toBe("/");
    expect(routes.rss).toBe("/rss.xml");
    expect(routes.atom).toBe("/atom.xml");
    expect(routes.post("hello-world")).toBe("/posts/hello-world/");
  });

  test("builds non-root routes with base path applied", () => {
    const routes = createRoutes("/blog");

    expect(routes.home).toBe("/blog/");
    expect(routes.tags).toBe("/blog/tags/");
    expect(routes.rss).toBe("/blog/rss.xml");
    expect(routes.atom).toBe("/blog/atom.xml");
    expect(routes.post("hello-world")).toBe("/blog/posts/hello-world/");
  });

  test("adds trailing slashes to pages and preserves file extensions on assets", () => {
    const routes = createRoutes("/blog/");
    expect(routes.category("Engineering")).toBe("/blog/category/engineering/");
    expect(routes.tag("node.js")).toBe("/blog/tags/node.js/");
    expect(routes.issue("weekly")).toBe("/blog/newsletter/weekly/");
    expect(routes.post("series/part-1/")).toBe("/blog/posts/series/part-1/");
    expect(routes.pageOg("/tags/node.js/")).toBe("/blog/og/page/tags/node.js.png");
    expect(routes.postOg("series/part-1")).toBe("/blog/og/series/part-1.png");
  });

  test("encodes tag and category segments", () => {
    const routes = createRoutes("/blog");

    expect(routes.tag("astro tips")).toBe("/blog/tags/astro%20tips/");
    expect(routes.category("c#/.net")).toBe("/blog/category/c%23%2F.net/");
  });

  test("builds absolute URLs against the configured site URL", () => {
    expect(toAbsoluteUrl("https://example.com", "/blog/rss.xml")).toBe("https://example.com/blog/rss.xml");
  });

  test("derives the public site URL from the base path", () => {
    const config = defineSiteConfig({
      name: "Example",
      siteUrl: "https://example.com",
      copyrightSiteURL: "https://example.com",
      copyrightSiteName: "Example",
      basePath: "/blog",
      author: {
        name: "Example Author",
      },
      blog: {
        homeTitle: "Example",
        homeDescription: "Example description",
      },
      primaryNav: [],
      footerColumns: [],
      pages: {},
    });

    expect(config.publicSiteUrl).toBe("https://example.com/blog/");
  });
});

describe("site config nav resolution", () => {
  test("hides disabled optional pages from resolved navigation", () => {
    const config = defineSiteConfig({
      name: "Example",
      siteUrl: "https://example.com",
      copyrightSiteURL: "https://example.com",
      copyrightSiteName: "Example",
      author: {
        name: "Example Author",
      },
      blog: {
        homeTitle: "Example",
        homeDescription: "Example description",
      },
      primaryNav: [
        { page: "about", label: "About" },
        { page: "contact", label: "Contact" },
      ],
      footerColumns: [
        {
          title: "Read",
          links: [
            { page: "tags", label: "Tags" },
            { page: "privacy", label: "Privacy" },
          ],
        },
        { title: "Legal", links: [{ page: "terms", label: "Terms" }] },
      ],
      pages: {
        about: {
          title: "About",
          description: "About page",
          paragraphs: ["One paragraph."],
          focusAreas: [{ title: "Focus", body: "Area." }],
          principles: [{ title: "Principle", body: "One principle." }],
        },
      },
    });

    expect(config.primaryNav).toEqual([{ label: "About", href: config.routes.about }]);
    expect(config.footerColumns).toEqual([{ title: "Read", links: [{ label: "Tags", href: config.routes.tags }] }]);
  });
});
