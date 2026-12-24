import type { AboutPageConfig, ContactMethod, ContactPageConfig, ContentSection, LegalPageConfig } from "@blog/site";

export type { AboutPageConfig, ContactMethod, ContactPageConfig, ContentSection, LegalPageConfig };

export interface CoverImage {
  src: string;
  width?: number;
  height?: number;
}

export interface PostSummary {
  id: string;
  title: string;
  description: string;
  date: string;
  updated: string | null;
  category: string;
  tags: string[];
  cover: CoverImage | null;
  cover_alt: string | null;
}

export interface PostDetail extends PostSummary {
  body: string;
}

export interface PostsResponse {
  posts: PostSummary[];
}

export interface TagEntry {
  tag: string;
  count: number;
}

export interface TagsResponse {
  tags: TagEntry[];
}

export interface TagPostsResponse {
  tag: string;
  posts: PostSummary[];
}

export interface CategoryEntry {
  category: string;
  count: number;
}

export interface CategoriesResponse {
  categories: CategoryEntry[];
}

export interface CategoryPostsResponse {
  category: string;
  posts: PostSummary[];
}

export interface PageConfigResponse {
  page: "about" | "contact" | "privacy" | "terms";
  config: AboutPageConfig | ContactPageConfig | LegalPageConfig;
}
