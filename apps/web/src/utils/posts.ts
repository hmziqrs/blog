export function sortByDateDesc<T extends { data: { date: Date } }>(items: readonly T[]) {
  return items.toSorted((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

type ArchivePost = { data: { category: string; tags: readonly string[]; date: Date; draft?: boolean } };

export function indexPosts<T extends ArchivePost>(entries: readonly T[]) {
  const posts = sortByDateDesc(entries.filter(({ data }) => !data.draft));
  const byCategory = new Map<string, T[]>();
  const byTag = new Map<string, T[]>();

  function add(groups: Map<string, T[]>, key: string, post: T) {
    const group = groups.get(key);
    if (group) group.push(post);
    else groups.set(key, [post]);
  }

  for (const post of posts) {
    add(byCategory, post.data.category, post);
    for (const tag of new Set(post.data.tags)) add(byTag, tag, post);
  }

  function sortedGroups(groups: Map<string, T[]>) {
    return [...groups].toSorted(([a], [b]) => a.localeCompare(b));
  }

  return { posts, categories: sortedGroups(byCategory), tags: sortedGroups(byTag) };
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
    .toSorted((a, b) => b.score - a.score || b.post.data.date.getTime() - a.post.data.date.getTime())
    .slice(0, limit)
    .map(({ post }) => post);
}
