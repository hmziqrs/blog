import { describe, expect, test } from "bun:test";
import {
  categoriesLede,
  categoryLede,
  changelogLede,
  countLabel,
  newsletterLede,
  TAG_GROUP_THRESHOLD,
  tagLede,
  tagsLede,
} from "#src/utils/page-ledes";

describe("countLabel", () => {
  test("singular, plural and zero", () => {
    expect(countLabel(1, "post")).toBe("1 post");
    expect(countLabel(2, "post")).toBe("2 posts");
    expect(countLabel(0, "post")).toBe("0 posts");
  });
});

describe("categoriesLede", () => {
  test("one category, one post", () => {
    expect(categoriesLede(1, 1)).toBe("1 category, 1 post. Pick a topic to see its posts.");
  });

  test("several categories and posts", () => {
    expect(categoriesLede(3, 12)).toBe("3 categories, 12 posts. Pick a topic to see its posts.");
  });

  test("no categories, no posts", () => {
    expect(categoriesLede(0, 0)).toBe("0 categories, 0 posts. Pick a topic to see its posts.");
  });
});

describe("categoryLede", () => {
  test("singular, plural and zero", () => {
    expect(categoryLede(1, "Engineering")).toBe("1 post in Engineering.");
    expect(categoryLede(4, "Engineering")).toBe("4 posts in Engineering.");
    expect(categoryLede(0, "Engineering")).toBe("0 posts in Engineering.");
  });
});

describe("tagsLede", () => {
  test("one post", () => {
    expect(tagsLede(1, 1)).toBe("1 topic across 1 post.");
  });

  test("no posts", () => {
    expect(tagsLede(0, 0)).toBe("0 topics across 0 posts.");
  });

  test("groups by letter only above the threshold", () => {
    expect(TAG_GROUP_THRESHOLD).toBe(24);
    expect(tagsLede(24, 10)).toBe("24 topics across 10 posts.");
    expect(tagsLede(25, 10)).toBe("25 topics across 10 posts, grouped by letter.");
  });
});

describe("tagLede", () => {
  test("singular, plural and zero", () => {
    expect(tagLede(1, "Rust")).toBe("1 post tagged with Rust.");
    expect(tagLede(3, "Rust")).toBe("3 posts tagged with Rust.");
    expect(tagLede(0, "Rust")).toBe("0 posts tagged with Rust.");
  });
});

describe("changelogLede", () => {
  test("with releases, singular", () => {
    expect(changelogLede("Blog", 1, 1)).toBe("Every release of Blog, newest first: 1 release and 1 change so far.");
  });

  test("with releases, plural", () => {
    expect(changelogLede("Blog", 3, 17)).toBe("Every release of Blog, newest first: 3 releases and 17 changes so far.");
  });

  test("with no releases", () => {
    expect(changelogLede("Blog", 0, 0)).toBe("Release history for Blog.");
  });
});

describe("newsletterLede", () => {
  test("is the newsletter page sentence", () => {
    expect(newsletterLede).toBe("An email now and then, written and sent by hand. No spam, unsubscribe anytime.");
  });
});
