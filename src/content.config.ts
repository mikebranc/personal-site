import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";

// All site content lives in src/content as plain files. Nothing is fetched at runtime:
// every page, /llms.txt, /llms-full.txt and the per-post .md files are built from these.

// Accepts "2025-07", "2025-07-01", or an unquoted YAML date (which parses as a Date). Normalized to "YYYY-MM".
const yearMonth = z
  .union([z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/, "use YYYY-MM or YYYY-MM-DD"), z.date()])
  .transform((v) => (v instanceof Date ? v.toISOString() : v).slice(0, 7));

const experience = defineCollection({
  loader: file("src/content/experience.yaml"),
  schema: z.object({
    position: z.string(),
    company: z.string(),
    location: z.string().optional(),
    seasonal: z.boolean().default(false),
    start: yearMonth,
    end: yearMonth.optional(),
    bullets: z.array(z.string()).default([]),
  }),
});

const projects = defineCollection({
  loader: file("src/content/projects.yaml"),
  schema: z.object({
    name: z.string(),
    url: z.string().url(),
    description: z.string(),
    year: z.union([z.string(), z.number()]).optional(),
    skills: z.array(z.string()).default([]),
    hidden: z.boolean().default(false),
  }),
});

const blog = defineCollection({
  // The file name (minus .md) is the URL slug: /blog/<slug>
  loader: glob({ pattern: "**/*.md", base: "src/content/blog" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { experience, projects, blog };
