import { getCollection } from "astro:content";
import { oncePerBuild } from "./build-cache";
import site from "#src/site";
import { indexPosts } from "./posts";

async function loadArchive() {
  return indexPosts(await getCollection("posts"), site.lang);
}

export const archive = oncePerBuild(loadArchive);

export async function postPaths() {
  const { posts } = await archive();
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}

export async function categoryPaths() {
  const { categories } = await archive();
  return categories.map(([category, posts]) => ({
    params: { category: encodeURIComponent(category.toLowerCase()) },
    props: { category, posts },
  }));
}

export async function tagPaths() {
  const { tags } = await archive();
  return tags.map(([tag, posts]) => ({
    params: { tag: encodeURIComponent(tag) },
    props: { tag, posts },
  }));
}
