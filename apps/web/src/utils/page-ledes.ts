export const countLabel = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const TAG_GROUP_THRESHOLD = 24;

export const categoriesLede = (categoryCount: number, postCount: number) =>
  `${categoryCount} ${categoryCount === 1 ? "category" : "categories"}, ${countLabel(postCount, "post")}. Pick a topic to see its posts.`;

export const categoryLede = (postCount: number, name: string) => `${countLabel(postCount, "post")} in ${name}.`;

export const tagsLede = (tagCount: number, postCount: number) =>
  `${countLabel(tagCount, "topic")} across ${countLabel(postCount, "post")}${tagCount > TAG_GROUP_THRESHOLD ? ", grouped by letter" : ""}.`;

export const tagLede = (postCount: number, name: string) => `${countLabel(postCount, "post")} tagged with ${name}.`;

export const changelogLede = (siteName: string, releases: number, changes: number) =>
  releases > 0
    ? `Every release of ${siteName}, newest first: ${countLabel(releases, "release")} and ${countLabel(changes, "change")} so far.`
    : `Release history for ${siteName}.`;

export const newsletterLede = "An email now and then, written and sent by hand. No spam, unsubscribe anytime.";
