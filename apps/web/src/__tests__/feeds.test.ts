import { describe, expect, test } from "bun:test";
import { atomXml, rssXml, type FeedSite } from "#src/utils/feeds";
import { postTwin } from "#src/utils/post-entry";

const site: FeedSite = {
  name: "Example & co",
  description: "Notes",
  url: "https://blog.example.com/",
  rssUrl: "https://blog.example.com/rss.xml",
  atomUrl: "https://blog.example.com/atom.xml",
  logoUrl: "https://blog.example.com/icon-512.png",
  author: { name: "author", url: "https://example.com/" },
  postUrl: (id) => `https://blog.example.com/posts/${id}/`,
};

const post = (id: string, date: string) => ({
  id,
  data: { title: `Title ${id}`, description: `About ${id}`, date: new Date(date) },
});

const posts = [post("newer", "2026-05-10"), post("older", "2026-01-02")];
const all = (xml: string, pattern: RegExp) => [...xml.matchAll(pattern)].map((match) => match[1]);

describe("rssXml", () => {
  const xml = rssXml(site, posts);

  test("keeps the slashless post URL as a permalink guid", () => {
    expect(all(xml, /<guid isPermaLink="true">([^<]*)<\/guid>/g)).toEqual([
      "https://blog.example.com/posts/newer",
      "https://blog.example.com/posts/older",
    ]);
  });

  test("keeps item order, links and dates", () => {
    expect(all(xml, /<link>([^<]*\/posts\/[^<]*)<\/link>/g)).toEqual([
      "https://blog.example.com/posts/newer/",
      "https://blog.example.com/posts/older/",
    ]);
    expect(all(xml, /<pubDate>([^<]*)<\/pubDate>/g)).toEqual([
      "Sun, 10 May 2026 00:00:00 GMT",
      "Fri, 02 Jan 2026 00:00:00 GMT",
    ]);
  });

  test("keeps the self link, language and image", () => {
    expect(xml).toContain('<atom:link href="https://blog.example.com/rss.xml" rel="self"');
    expect(xml).toContain("<language>en-us</language>");
    expect(xml).toContain("<url>https://blog.example.com/icon-512.png</url>");
  });
});

describe("atomXml", () => {
  const xml = atomXml(site, posts);

  test("uses the atom URL as feed id and tag URIs as entry ids", () => {
    expect(all(xml, /<id>([^<]*)<\/id>/g)).toEqual([
      "https://blog.example.com/atom.xml",
      "tag:blog.example.com,2026-05-10:newer",
      "tag:blog.example.com,2026-01-02:older",
    ]);
  });

  test("dates a revised post and the feed by the revision, keeping its id and publication date", () => {
    const [newer, older] = posts;
    if (!newer || !older) throw new Error("fixture posts are missing");
    const revised = { ...older, data: { ...older.data, updated: new Date("2026-06-01") } };
    const feed = atomXml(site, [newer, revised]);
    expect(all(feed, /<updated>([^<]*)<\/updated>/g)).toEqual([
      "2026-06-01T00:00:00.000Z",
      "2026-05-10T00:00:00.000Z",
      "2026-06-01T00:00:00.000Z",
    ]);
    expect(feed).toContain("<published>2026-01-02T00:00:00.000Z</published>");
    expect(feed).toContain("<id>tag:blog.example.com,2026-01-02:older</id>");
  });

  test("keeps entry dates, the site link, icon and logo", () => {
    expect(all(xml, /<updated>([^<]*)<\/updated>/g)).toEqual([
      "2026-05-10T00:00:00.000Z",
      "2026-05-10T00:00:00.000Z",
      "2026-01-02T00:00:00.000Z",
    ]);
    expect(xml).toContain('<link rel="alternate" type="text/html" href="https://blog.example.com/" />');
    expect(xml).toContain("<icon>https://blog.example.com/icon-512.png</icon>");
    expect(xml).toContain("<logo>https://blog.example.com/icon-512.png</logo>");
  });
});

describe("postTwin", () => {
  test("is a self-contained document", () => {
    const twin = postTwin({ ...post("hello", "2026-05-10"), body: "Body text." });
    for (const part of ["# Title hello", "About hello", "Published 2026-05-10", "/posts/hello/", "Body text."]) {
      expect(twin).toContain(part);
    }
  });
});
