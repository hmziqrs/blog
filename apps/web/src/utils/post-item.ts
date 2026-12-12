import type { CollectionEntry } from "astro:content";
import { artFor } from "@hmziqrs/brand-core/motion/line-art";
import type { PostItem } from "@hmziqrs/brand-core/vocabulary";
import { routes } from "../config/site";
import { normalizeCover } from "./cover-image";
import { readingTime } from "./reading-time";

const items = new WeakMap<CollectionEntry<"posts">, PostItem>();

/** A post as the kit's lists, cards and post page read it. */
export function postItem(post: CollectionEntry<"posts">): PostItem {
  const cached = items.get(post);
  if (cached) return cached;
  const { data } = post;
  const minutes = readingTime(post.body ?? "");
  const cover = normalizeCover(data.cover);
  const item: PostItem = {
    title: data.title,
    summary: data.description,
    date: data.date,
    updated: data.updated,
    readingTime: `${minutes} min read`,
    minutes,
    topic: data.category,
    href: routes.post(post.id),
    tags: data.tags,
    cover: cover && {
      // An imported image keeps its metadata, so ThemedImage optimises it.
      src: typeof data.cover === "string" ? cover.src : (data.cover ?? cover.src),
      width: cover.width,
      height: cover.height,
      alt: data.cover_alt ?? data.title,
      lineArt: data.cover_line_art,
    },
    art: artFor(post.id),
  };
  if (import.meta.env.PROD) items.set(post, item);
  return item;
}
