import { describe, expect, test } from "bun:test";
import { PostDetailSchema, PostSummarySchema, serializePostSummary } from "#src/utils/api-schemas";

describe("serializePostSummary", () => {
  test("conforms to PostSummarySchema with all optional fields present", () => {
    const summary = serializePostSummary({
      id: "vespervale-five-agents",
      data: {
        title: "Five coding agents, one valley",
        description: "Comparing five coding agents on one Three.js brief.",
        date: new Date("2026-12-03T00:00:00.000Z"),
        updated: new Date("2026-12-04T12:30:00.000Z"),
        category: "Engineering",
        tags: ["threejs", "agents"],
        cover: "https://r2.dev/vespervale/cover.jpg",
        cover_alt: "A valley at dusk",
      },
    });

    const parsed = PostSummarySchema.parse(summary);
    expect(parsed.updated).toBe("2026-12-04T12:30:00.000Z");
    expect(parsed.cover_alt).toBe("A valley at dusk");
    expect(parsed.cover).toEqual({
      src: "https://r2.dev/vespervale/cover.jpg",
      width: 1280,
      height: 720,
    });
  });

  test("includes nullable updated, cover, and cover_alt when omitted", () => {
    const summary = serializePostSummary({
      id: "minimal-post",
      data: {
        title: "Minimal post",
        description: "Short summary",
        date: new Date("2026-11-01T00:00:00.000Z"),
        category: "Notes",
        tags: [],
      },
    });

    const parsed = PostSummarySchema.parse(summary);
    expect(parsed.updated).toBeNull();
    expect(parsed.cover).toBeNull();
    expect(parsed.cover_alt).toBeNull();
  });

  test("preserves nested media subpaths when serializing cover", () => {
    const summary = serializePostSummary({
      id: "nested-cover-post",
      data: {
        title: "Nested cover",
        description: "Has a nested media cover",
        date: new Date("2026-12-03T00:00:00.000Z"),
        category: "Engineering",
        tags: ["media"],
        cover: "./media/vespervale/cover.jpg",
      },
    });

    const parsed = PostSummarySchema.parse(summary);
    expect(parsed.cover?.src).toMatch(/^\/media\/vespervale\/cover\.jpg(\?v=\d+)?$/);
  });

  test("extends cleanly to PostDetailSchema", () => {
    const summary = serializePostSummary({
      id: "detail-post",
      data: {
        title: "Detail post",
        description: "With body",
        date: new Date("2026-12-01T00:00:00.000Z"),
        category: "Engineering",
        tags: ["astro"],
      },
    });

    const detail = PostDetailSchema.parse({ ...summary, body: "# Hello\n\nWorld" });
    expect(detail.body).toBe("# Hello\n\nWorld");
  });
});
