import type { APIRoute } from "astro";
import { siteMarkdown } from "../lib/content";

// https://llmstxt.org — generated from src/content at build time, never edited by hand.
export const GET: APIRoute = async () =>
  new Response(await siteMarkdown(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
