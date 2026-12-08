import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://www.michaelbranconier.com",
  // Fully static: every page is plain HTML at build time. No client JS is needed to read anything.
  output: "static",
  // `build/` so the existing Firebase Hosting config (and any CRA-era host settings) keep working.
  outDir: "./build",
  integrations: [sitemap()],
});
