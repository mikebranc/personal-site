import type { APIRoute } from "astro";
import { siteMarkdown } from "../lib/content";

// Markdown version of the home page (same content as /llms.txt).
export const GET: APIRoute = async () =>
  new Response(await siteMarkdown(), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
