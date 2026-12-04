import { SITE } from "./site";
import type {
  CategoriesResponse,
  CategoryPostsResponse,
  CoverImage,
  PageConfigResponse,
  PostDetail,
  PostsResponse,
  TagsResponse,
  TagPostsResponse,
} from "./types";

const BASE = (process.env.EXPO_PUBLIC_SITE_URL ?? SITE.siteUrl).replace(/\/$/, "");

type CoverInput = string | { src: string; width?: number; height?: number } | null | undefined;

function resolveAssetUrl(src: string): string {
  if (src.startsWith("http")) return src;
  return `${BASE}${src.startsWith("/") ? src : `/${src}`}`;
}

function normalizeCover(cover: CoverInput): CoverImage | null {
  if (!cover) return null;
  if (typeof cover === "string") {
    return cover ? { src: resolveAssetUrl(cover) } : null;
  }
  if (!cover.src) return null;
  const normalized: CoverImage = { src: resolveAssetUrl(cover.src) };
  if (typeof cover.width === "number" && cover.width > 0) normalized.width = cover.width;
  if (typeof cover.height === "number" && cover.height > 0) normalized.height = cover.height;
  return normalized;
}

function normalizePost<T extends { cover: CoverInput }>(
  post: T,
): Omit<T, "cover"> & { cover: CoverImage | null } {
  return { ...post, cover: normalizeCover(post.cover) };
}

async function fetchApi<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
  return res.json() as Promise<T>;
}

export function getPosts() {
  return fetchApi<PostsResponse>("/api/index.json").then((r) => ({
    posts: r.posts
      .map(normalizePost)
      .toSorted((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
  }));
}

export function getPost(slug: string) {
  return fetchApi<PostDetail>(`/api/posts/${slug}.json`).then(normalizePost);
}

export function getTags() {
  return fetchApi<TagsResponse>("/api/tags/index.json");
}

export function getTagPosts(tag: string) {
  return fetchApi<TagPostsResponse>(`/api/tags/${encodeURIComponent(tag)}.json`).then((r) => ({
    tag: r.tag,
    posts: r.posts.map(normalizePost),
  }));
}

export function getCategories() {
  return fetchApi<CategoriesResponse>("/api/categories.json");
}

export function getCategoryPosts(category: string) {
  return fetchApi<CategoryPostsResponse>(`/api/category/${encodeURIComponent(category)}.json`).then(
    (r) => ({ category: r.category, posts: r.posts.map(normalizePost) }),
  );
}

export function getPageConfig(page: "about" | "contact" | "privacy" | "terms") {
  return fetchApi<PageConfigResponse>(`/api/${page}.json`);
}
