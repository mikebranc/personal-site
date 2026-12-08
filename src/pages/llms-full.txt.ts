import type { APIRoute } from "astro";
import { siteMarkdown } from "../lib/content";

// Everything in /llms.txt plus the full text of every blog post.
export const GET: APIRoute = async () =>
  new Response(await siteMarkdown({ full: true }), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
