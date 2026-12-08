# Agent Instructions

## Project

Static personal site built with Astro. No database, no client-side data fetching, no React. All content lives in files under `src/content/` and `src/data/site.ts`; see README.md for the map.

## Build & Verify

```
npm run build
```

The build validates every content file against the schemas in `src/content.config.ts` and fails on bad data.

## Rules

- Every page must be fully readable as raw HTML. Don't add content that only appears after JavaScript runs.
- Never hand-edit `llms.txt`, `llms-full.txt` or the `.md` routes. They are generated from `src/lib/content.ts` (`siteMarkdown`, `postMarkdown`). Change content in `src/content/` and it flows everywhere.
- Collapsible home page sections use native `<details>`, so collapsed content stays in the HTML. Keep it that way.

## Styling

All styles are in `src/styles/global.css`. Dark theme with CSS variables in `:root` (`--bg`, `--fg`, `--accent`, …). Fonts: Inter (body), JetBrains Mono (labels/dates).
