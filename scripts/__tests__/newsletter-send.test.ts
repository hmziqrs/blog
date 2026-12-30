import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { NewsletterIssue } from "../newsletter-utils.ts";
import { parseNewsletterIssue, listNewsletterIssues } from "../newsletter-utils.ts";
import { siteConfig } from "@blog/site/config";

function parsed(slug: string, dir: string): NewsletterIssue {
  const issue = parseNewsletterIssue(slug, dir);
  if (!issue) throw new Error(`Could not parse ${slug}`);
  return issue;
}

function withTempIssue(filename: string, content: string, fn: (dir: string) => void) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blog-nl-test-"));
  fs.writeFileSync(path.join(dir, filename), content);
  try {
    fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe("parseNewsletterIssue", () => {
  test("parses title, subject, and date from frontmatter", () => {
    withTempIssue("test-issue.md", `---\ntitle: "Test Issue"\ndate: "2026-05-02"\n---\n\nHello world.`, (dir) => {
      const issue = parsed("test-issue", dir);
      expect(issue.slug).toBe("test-issue");
      expect(issue.title).toBe("Test Issue");
      expect(issue.subject).toBe("Test Issue");
      expect(issue.date.getUTCFullYear()).toBe(2026);
    });
  });

  test("dates an issue with an empty date as now", () => {
    withTempIssue("empty-date.md", `---\ntitle: "Test"\ndate: " "\n---\n\nBody.`, (dir) => {
      expect(parsed("empty-date", dir).date.getTime()).toBeCloseTo(Date.now(), -4);
    });
  });

  test("uses custom subject when provided", () => {
    withTempIssue(
      "custom-subject.md",
      `---\ntitle: "Internal Title"\nsubject: "Email Subject Line"\ndate: "2026-05-02"\n---\n\nBody.`,
      (dir) => {
        const issue = parsed("custom-subject", dir);
        expect(issue.subject).toBe("Email Subject Line");
        expect(issue.title).toBe("Internal Title");
      },
    );
  });

  test("defaults subject to title when missing", () => {
    withTempIssue("no-subject.md", `---\ntitle: "My Issue"\ndate: "2026-05-02"\n---\n\nBody.`, (dir) => {
      const issue = parsed("no-subject", dir);
      expect(issue.subject).toBe("My Issue");
    });
  });

  test.each([
    [`"What's new"`, "What's new"],
    [String.raw`"The \"fast\" build"`, 'The "fast" build'],
    ["'It''s out: \"v2\"'", 'It\'s out: "v2"'],
    ["Plain words # note", "Plain words"],
    [">\n  Folded over\n  two lines", "Folded over two lines"],
  ])("reads the title %s in full", (written, title) => {
    withTempIssue("quotes.md", `---\nsubtitle: "Wrong"\ntitle: ${written}\ndate: 2026-05-02\n---\n\nBody.`, (dir) => {
      const issue = parsed("quotes", dir);
      expect(issue.title).toBe(title);
      expect(issue.subject).toBe(title);
      expect(issue.date.toISOString()).toBe("2026-05-02T00:00:00.000Z");
    });
  });

  test.each(["posts: [one, two]", "posts: # picks\n  - one\n\n  - two"])("reads every post in %j", (posts) => {
    withTempIssue("lists.md", `---\ntitle: Digest\n${posts}\n---\n\nBody.`, (dir) => {
      expect(parsed("lists", dir).posts).toEqual(["one", "two"]);
    });
  });

  test("reads a file with Windows line endings", () => {
    withTempIssue("crlf.md", "---\r\ntitle: Digest\r\n---\r\n\r\nBody.", (dir) => {
      expect(parsed("crlf", dir).title).toBe("Digest");
    });
  });

  test("rejects an issue without a title", () => {
    withTempIssue("untitled.md", "---\ndate: 2026-05-02\n---\n\nBody.", (dir) => {
      expect(() => parseNewsletterIssue("untitled", dir)).toThrow("title");
    });
  });

  test("returns null for missing file", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blog-nl-test-"));
    try {
      expect(parseNewsletterIssue("nonexistent", dir)).toBeNull();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test("returns null for missing frontmatter", () => {
    withTempIssue("bad.md", "No frontmatter here.", (dir) => {
      expect(parseNewsletterIssue("bad", dir)).toBeNull();
    });
  });

  test("renders markdown body to HTML", () => {
    withTempIssue("md-body.md", `---\ntitle: "Test"\ndate: "2026-05-02"\n---\n\n**Bold** and *italic*.`, (dir) => {
      const issue = parsed("md-body", dir);
      expect(issue.htmlBody).toContain("<strong>Bold</strong>");
      expect(issue.htmlBody).toContain("<em>italic</em>");
    });
  });

  test("parses posts list and appends featured posts section with absolute URLs", () => {
    const prevSiteUrl = process.env.SITE_URL;
    delete process.env.SITE_URL;
    try {
      withTempIssue(
        "with-posts.md",
        `---\ntitle: "Digest"\ndate: "2026-05-02"\nposts:\n  - "my-first-post"\n  - "another-post"\n---\n\nCheck these out.`,
        (dir) => {
          const issue = parsed("with-posts", dir);
          expect(issue.posts).toEqual(["my-first-post", "another-post"]);
          expect(issue.htmlBody).toContain("Featured Posts");
          const expectedBase = siteConfig.siteUrl.replace(/\/+$/, "");
          expect(issue.htmlBody).toContain(`href="${expectedBase}/posts/my-first-post"`);
          expect(issue.htmlBody).toContain(`href="${expectedBase}/posts/another-post"`);
        },
      );
    } finally {
      if (prevSiteUrl !== undefined) process.env.SITE_URL = prevSiteUrl;
    }
  });

  test("uses custom siteUrl and trims trailing slashes for featured posts", () => {
    withTempIssue(
      "custom-site-url.md",
      `---\ntitle: "Digest"\ndate: "2026-05-02"\nposts:\n  - "hello-world"\n---\n\nBody.`,
      (dir) => {
        const issue = parseNewsletterIssue("custom-site-url", dir, "https://staging.example.com///");
        expect(issue?.htmlBody).toContain('href="https://staging.example.com/posts/hello-world"');
      },
    );
  });

  test("falls back to process.env.SITE_URL for featured posts", () => {
    const prevSiteUrl = process.env.SITE_URL;
    process.env.SITE_URL = "https://env.example.com/";
    try {
      withTempIssue(
        "env-site-url.md",
        `---\ntitle: "Digest"\ndate: "2026-05-02"\nposts:\n  - "env-post"\n---\n\nBody.`,
        (dir) => {
          const issue = parsed("env-site-url", dir);
          expect(issue.htmlBody).toContain('href="https://env.example.com/posts/env-post"');
        },
      );
    } finally {
      if (prevSiteUrl === undefined) delete process.env.SITE_URL;
      else process.env.SITE_URL = prevSiteUrl;
    }
  });

  test("defaults posts to empty array when missing", () => {
    withTempIssue("no-posts.md", `---\ntitle: "Test"\ndate: "2026-05-02"\n---\n\nJust text.`, (dir) => {
      const issue = parsed("no-posts", dir);
      expect(issue.posts).toEqual([]);
      expect(issue.htmlBody).not.toContain("Featured Posts");
    });
  });
});

describe("listNewsletterIssues", () => {
  test("returns empty array for non-existent directory", () => {
    const issues = listNewsletterIssues("/nonexistent/path");
    expect(issues).toEqual([]);
  });

  test("scans directory and returns parsed issues sorted by date", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blog-nl-test-"));
    fs.writeFileSync(path.join(dir, "later.md"), `---\ntitle: "Later"\ndate: "2026-06-01"\n---\n\nBody.`);
    fs.writeFileSync(path.join(dir, "earlier.md"), `---\ntitle: "Earlier"\ndate: "2026-05-01"\n---\n\nBody.`);
    try {
      const issues = listNewsletterIssues(dir);
      expect(issues).toHaveLength(2);
      expect(issues[0]?.slug).toBe("earlier");
      expect(issues[1]?.slug).toBe("later");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test("skips files that fail to parse", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blog-nl-test-"));
    fs.writeFileSync(path.join(dir, "good.md"), `---\ntitle: "Good"\ndate: "2026-05-01"\n---\n\nBody.`);
    fs.writeFileSync(path.join(dir, "bad.md"), "No frontmatter.");
    try {
      const issues = listNewsletterIssues(dir);
      expect(issues).toHaveLength(1);
      expect(issues[0]?.slug).toBe("good");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("featured posts escaping", () => {
  test("escapes HTML attribute metacharacters including quotes", () => {
    withTempIssue("escaping.md", `---\ntitle: "Digest"\nposts:\n  - a&b<c>d'f\n---\n\nBody.`, (dir) => {
      const issue = parseNewsletterIssue("escaping", dir, 'https://example.com/"q');
      expect(issue?.htmlBody).toBe(
        '<p>Body.</p>\n\n<h3>Featured Posts</h3>\n<ul><li><a href="https://example.com/&quot;q/posts/a&amp;b&lt;c&gt;d&#39;f">a&amp;b&lt;c&gt;d&#39;f</a></li></ul>',
      );
    });
  });
});
