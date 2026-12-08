import type { APIRoute } from "astro";
import { getPosts, postMarkdown, type Post } from "../../lib/content";

// /blog/<slug>.md — raw markdown of each post, for agents.
export async function getStaticPaths() {
  const posts = await getPosts();
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(postMarkdown((props as { post: Post }).post), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
