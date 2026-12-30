import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseNewsletter } from "@blog/site/newsletter";
import { hostEmailImages, type Head } from "../newsletter-images.ts";

const SITE = "https://blog.example.com";
const MEDIA = "https://media.example.com/";

let contentDir = "";

beforeAll(() => {
  contentDir = fs.mkdtempSync(path.join(os.tmpdir(), "blog-images-"));
  for (const file of ["newsletters/media/chart one.png", "posts/media/shots/cover.jpg"]) {
    fs.mkdirSync(path.dirname(path.join(contentDir, file)), { recursive: true });
    fs.writeFileSync(path.join(contentDir, file), file);
  }
});

afterAll(() => fs.rmSync(contentDir, { recursive: true, force: true }));

const hash = (file: string) => createHash("sha256").update(file).digest("hex").slice(0, 8);
const chart = () => `https://media.example.com/newsletters/chart%20one-${hash("newsletters/media/chart one.png")}.png`;
const cover = () => `https://media.example.com/posts/shots/cover-${hash("posts/media/shots/cover.jpg")}.jpg`;

function send(markdown: string, { status = 200, mediaUrl = MEDIA } = {}) {
  const issue = parseNewsletter(`---\ntitle: Test\n---\n\n${markdown}`, SITE);
  if (!issue) throw new Error("The issue did not parse");
  const checked: string[] = [];
  const head: Head = (url) => {
    checked.push(url);
    return Promise.resolve({ ok: status === 200, status });
  };
  const html = hostEmailImages({ html: issue.htmlBody, contentDir, siteUrl: SITE, mediaUrl, head });
  return { html, checked };
}

describe("hostEmailImages", () => {
  test.each([
    "![A](<media/chart one.png>)",
    "![A](<./media/chart one.png> 'Titled')",
    "![A][ref]\n\n[ref]: <media/chart one.png>",
    '<img src="media/chart one.png" alt="A">',
  ])("points %j at the uploaded file", async (markdown) => {
    const { html, checked } = send(markdown);
    expect(await html).toContain(`src="${chart()}"`);
    expect(checked).toEqual([chart()]);
  });

  test("finds a post image from a newsletter", async () => {
    expect(await send("![A](../posts/media/shots/cover.jpg)").html).toContain(`src="${cover()}"`);
  });

  test("makes a root path absolute on the site", async () => {
    expect(await send("![A](/promo/nutter.svg)").html).toContain(`src="${SITE}/promo/nutter.svg"`);
  });

  test("keeps a remote image and fits every image to the email width", async () => {
    const { html, checked } = send("![A](https://elsewhere.example.com/a.png)");
    expect(await html).toContain(
      'src="https://elsewhere.example.com/a.png" alt="A" style="max-width:100%;height:auto;"',
    );
    expect(checked).toEqual([]);
  });

  test("refuses an image that is not in a media folder", async () => {
    await expect(send("![A](media/missing.png)").html).rejects.toThrow("is not in content/newsletters/media");
  });

  test("refuses an image that was not uploaded", async () => {
    await expect(send("![A](<media/chart one.png>)", { status: 404 }).html).rejects.toThrow("returned HTTP 404");
  });

  test("refuses a local image without a public media URL", async () => {
    await expect(send("![A](<media/chart one.png>)", { mediaUrl: "" }).html).rejects.toThrow("R2_PUBLIC_URL");
  });

  test("needs no media URL for an issue without local images", async () => {
    expect(await send("Plain words.", { mediaUrl: "" }).html).toBe("<p>Plain words.</p>\n");
  });
});
