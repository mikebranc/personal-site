# Personal Website

Source for [michaelbranconier.com](https://www.michaelbranconier.com/). A fully static [Astro](https://astro.build) site: every page is plain HTML generated at build time, so people, search engines, and AI agents all see the full content without running JavaScript.

## Editing content

All content is in `src/content/`. Edit, commit, push; the host rebuilds.

| What | File |
| --- | --- |
| About / bio | `src/content/about.md` |
| Experience | `src/content/experience.yaml` |
| Projects | `src/content/projects.yaml` |
| Blog posts | `src/content/blog/<slug>.md` (file name = URL) |
| Hero text, links, education | `src/data/site.ts` |

A blog post is a markdown file with frontmatter:

```md
---
title: My Post
date: 2026-02-03
description: Optional one-liner for search/social previews.
draft: true   # optional; drafts are not built
---

Post body in GitHub-flavored markdown.
```

## For agents

Generated from the same files on every build, so they never drift:

- `/llms.txt`: the whole site as markdown ([llmstxt.org](https://llmstxt.org))
- `/llms-full.txt`: the same, plus the full text of every blog post
- `/index.md`, `/blog/<slug>.md`: markdown version of any page
- `/sitemap-index.xml` and schema.org JSON-LD in every page head

## Develop

```sh
npm install
npm run dev     # http://localhost:4321
npm run build   # outputs to build/
```
