import { atomFeed, rssFeed } from "@hmziqrs/brand-core/feed";
import { escapeXml } from "@hmziqrs/brand-core/i18n/routing";

export type FeedSite = {
  name: string;
  description: string;
  url: string;
  rssUrl: string;
  atomUrl: string;
  logoUrl: string;
  author: { name: string; url?: string };
  postUrl: (id: string) => string;
};

type FeedPost = { id: string; data: { title: string; description: string; date: Date; updated?: Date } };

const lastChange = ({ data }: FeedPost) => data.updated ?? data.date;

function feedEntry(site: FeedSite, { data, id }: FeedPost) {
  return {
    title: data.title,
    link: site.postUrl(id),
    description: data.description,
    content: data.description,
    date: data.date,
  };
}

export function rssXml(site: FeedSite, posts: readonly FeedPost[]) {
  return rssFeed(
    {
      title: site.name,
      link: site.url,
      description: site.description,
      language: "en-us",
      selfUrl: site.rssUrl,
      image: { url: site.logoUrl, title: site.name, link: site.url },
    },
    posts.map((post) => {
      const entry = feedEntry(site, post);
      // why: readers use the original slashless GUID to recognize previously delivered posts.
      const guid = entry.link.replace(/\/$/, "");
      return { ...entry, guid, author: site.author.name };
    }),
  );
}

function atomEntryId(siteUrl: string, { id, data }: FeedPost) {
  return `tag:${new URL(siteUrl).hostname},${data.date.toISOString().slice(0, 10)}:${id}`;
}

// why: atomFeed uses the site link as the feed id and has no icon or logo; subscribers know this feed by its own URL.
function withAtomIdentity(feed: string, site: FeedSite) {
  const kitId = `<id>${escapeXml(site.url)}</id>`;
  if (!feed.includes(kitId)) throw new Error("atomFeed no longer writes the site link as the feed id");
  const logo = escapeXml(site.logoUrl);
  return feed.replace(
    kitId,
    () => `<id>${escapeXml(site.atomUrl)}</id>\n  <icon>${logo}</icon>\n  <logo>${logo}</logo>`,
  );
}

export function atomXml(site: FeedSite, posts: readonly FeedPost[]) {
  const newest = Math.max(...posts.map((post) => lastChange(post).getTime()));
  const feed = atomFeed(
    {
      title: site.name,
      link: site.url,
      description: site.description,
      selfUrl: site.atomUrl,
      updated: posts.length > 0 ? new Date(newest) : new Date(),
    },
    posts.map((post) => ({
      ...feedEntry(site, post),
      updated: lastChange(post),
      guid: atomEntryId(site.url, post),
      author: site.author,
    })),
  );
  return withAtomIdentity(feed, site);
}
