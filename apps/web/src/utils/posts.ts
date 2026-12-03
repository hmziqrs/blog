export function sortByDateDesc<T extends { data: { date: Date } }>(items: readonly T[]) {
  return items.toSorted((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function collectSortedValues(values: Iterable<string>) {
  return [...new Set(values)].toSorted((a, b) => a.localeCompare(b));
}

export function countSortedValues(values: Iterable<string>) {
  const counts = new Map<string, number>();

  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return [...counts.entries()].toSorted(([left], [right]) => left.localeCompare(right));
}

type RelatedCandidate = {
  id: string;
  data: { draft?: boolean; tags?: readonly string[]; category: string; date: Date };
};

/**
 * Posts related to `current`: shared tags count double, a shared category
 * counts once. Posts with neither are left out. Highest score first, then
 * newest; at most `limit`.
 */
export function relatedPosts<T extends RelatedCandidate>(
  posts: readonly T[],
  current: { id: string; tags: readonly string[]; category: string },
  limit = 3,
): T[] {
  return posts
    .filter((post) => !post.data.draft && post.id !== current.id)
    .map((post) => {
      let score = 0;
      for (const tag of current.tags) {
        if (post.data.tags?.includes(tag)) score += 2;
      }
      if (post.data.category === current.category) score += 1;
      return { post, score };
    })
    .filter(({ score }) => score > 0)
    .toSorted(
      (a, b) => b.score - a.score || b.post.data.date.getTime() - a.post.data.date.getTime(),
    )
    .slice(0, limit)
    .map(({ post }) => post);
}
