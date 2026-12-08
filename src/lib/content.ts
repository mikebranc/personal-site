import { getCollection, type CollectionEntry } from "astro:content";
import aboutRaw from "../content/about.md?raw";
import projectsRaw from "../content/projects.yaml?raw";
import { site, education } from "../data/site";

export type Job = CollectionEntry<"experience">;
export type Project = CollectionEntry<"projects">;
export type Post = CollectionEntry<"blog">;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2025-07" -> "Jul 2025" */
export function fmtYearMonth(value: string): string {
  const [y, m] = value.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** Date -> "Feb 3, 2026" (UTC, so the build machine's timezone can't shift it). */
export function fmtDate(d: Date): string {
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** Date -> "2026-02-03" */
export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function getExperience(): Promise<Job[]> {
  const jobs = await getCollection("experience");
  return jobs.sort((a, b) => b.data.start.localeCompare(a.data.start));
}

export async function getProjects(): Promise<Project[]> {
  // Display order is the order in projects.yaml (the loader itself doesn't preserve it).
  const order = [...projectsRaw.matchAll(/^- id:\s*["']?([^"'\s]+)/gm)].map((m) => m[1]);
  const projects = await getCollection("projects", (p) => !p.data.hidden);
  return projects.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection("blog", (p) => !p.data.draft);
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export const aboutMarkdown = aboutRaw.trim();

export function postUrl(post: Post): string {
  return `/blog/${post.id}`;
}

/** Full markdown for one post, as served at /blog/<slug>.md */
export function postMarkdown(post: Post): string {
  return [
    `# ${post.data.title}`,
    "",
    `By ${site.name} · ${fmtDate(post.data.date)} · ${site.url}${postUrl(post)}`,
    "",
    (post.body ?? "").trim(),
    "",
  ].join("\n");
}

/**
 * The whole site as one markdown document. Served at /llms.txt (and /index.md).
 * With `full`, blog post bodies are inlined (served at /llms-full.txt).
 */
export async function siteMarkdown({ full = false } = {}): Promise<string> {
  const [jobs, projects, posts] = await Promise.all([getExperience(), getProjects(), getPosts()]);
  const out: string[] = [];
  const push = (...lines: string[]) => out.push(...lines);

  push(
    `# ${site.name}`,
    "",
    `> ${site.title} · ${site.location} · ${site.email}. ${site.headline} ${site.headlineAccent}`,
    "",
    "This file is generated at build time from the same source files as the HTML site, so it is always current.",
    full
      ? "This is the full version, with every blog post inlined."
      : `A version with every blog post inlined is at ${site.url}/llms-full.txt. Each post is also available as markdown by adding .md to its URL.`,
    "",
    "## About",
    "",
    aboutMarkdown,
    "",
    "## Experience",
    "",
  );
  for (const { data: j } of jobs) {
    const where = [j.location, j.seasonal ? "seasonal" : ""].filter(Boolean).join(" · ");
    push(`### ${j.position} at ${j.company}`);
    push(`${fmtYearMonth(j.start)} – ${j.end ? fmtYearMonth(j.end) : "Present"}${where ? ` · ${where}` : ""}`, "");
    for (const b of j.bullets) push(`- ${b}`);
    push("");
  }

  push("## Projects", "");
  for (const { data: p } of projects) {
    push(`- [${p.name}](${p.url})${p.year ? ` (${p.year})` : ""}: ${p.description}${p.skills.length ? ` — ${p.skills.join(", ")}` : ""}`);
  }

  push(
    "",
    "## Education",
    "",
    `**${education.school}** — ${education.location} · ${education.graduated}`,
    "",
    `- ${education.degree}, ${education.minor}`,
    `- ${education.honors}`,
    `- Awards: ${education.awards.join("; ")}`,
    "",
    "## Blog",
    "",
  );
  if (posts.length === 0) push("No posts yet.");
  for (const post of posts) {
    push(`- [${post.data.title}](${site.url}${postUrl(post)}.md) (${isoDate(post.data.date)})${post.data.description ? `: ${post.data.description}` : ""}`);
  }
  if (full) {
    for (const post of posts) push("", "---", "", postMarkdown(post).replace(/^# /, "## "));
  }

  push(
    "",
    "## Contact",
    "",
    `- Email: ${site.email}`,
    `- GitHub: ${site.socials.github}`,
    `- LinkedIn: ${site.socials.linkedin}`,
    `- Twitter/X: ${site.socials.twitter}`,
    `- Consulting: https://summitandshark.com/`,
    "",
  );
  return out.join("\n");
}

/** schema.org Person, embedded in every page head. */
export function personJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    jobTitle: site.title,
    url: site.url,
    email: `mailto:${site.email}`,
    image: `${site.url}/headshot.jpg`,
    worksFor: { "@type": "Organization", name: site.employer.name, url: site.employer.url },
    address: { "@type": "PostalAddress", addressLocality: "Madison", addressRegion: "WI", addressCountry: "US" },
    alumniOf: { "@type": "CollegeOrUniversity", name: education.school },
    sameAs: [site.socials.github, site.socials.linkedin, site.socials.twitter],
    knowsAbout: site.knowsAbout,
  };
}
