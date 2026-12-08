/**
 * One-time migration: copies experience, projects and blog posts out of Firestore
 * into src/content so the site no longer depends on the database.
 *
 *   npm run export-firestore -- <firebase-project-id>
 *
 * Uses the public Firestore REST API (the same reads the old site did from the browser).
 * Overwrites src/content/experience.yaml, src/content/projects.yaml and src/content/blog/*.md.
 * Review the diff with `git diff` afterwards. Delete this script once you're done with Firestore.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const projectId = process.argv[2] ?? process.env.FIREBASE_PROJECT_ID ?? process.env.REACT_APP_FIREBASE_PROJECT_ID;
if (!projectId) {
  console.error("Usage: npm run export-firestore -- <firebase-project-id>");
  process.exit(1);
}

function unwrap(v) {
  if (v == null) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values ?? []).map(unwrap);
  if ("mapValue" in v) return Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, unwrap(x)]));
  return null;
}

async function fetchCollection(name) {
  const docs = [];
  let pageToken = "";
  do {
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${name}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ""}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${name}: ${res.status} ${await res.text()}`);
    const json = await res.json();
    for (const d of json.documents ?? []) {
      docs.push({ _id: d.name.split("/").pop(), ...Object.fromEntries(Object.entries(d.fields ?? {}).map(([k, v]) => [k, unwrap(v)])) });
    }
    pageToken = json.nextPageToken ?? "";
  } while (pageToken);
  return docs;
}

const slugify = (s) => String(s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const clean = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const pad = (n) => String(n).padStart(2, "0");

/** Any date-ish string -> "YYYY-MM" */
function yearMonth(s) {
  if (!s) return undefined;
  const m = String(s).match(/^(\d{4})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}`;
  const d = new Date(s);
  return isNaN(d) ? String(s) : `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** Old blog dates look like "2-03-2026" (M-D-YYYY). -> "YYYY-MM-DD" */
function blogDate(s) {
  const m = String(s ?? "").match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (m) return `${m[3]}-${pad(m[1])}-${pad(m[2])}`;
  const d = new Date(s);
  return isNaN(d) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
}

const used = new Set();
const uniqueId = (base) => {
  let id = base || "item", n = 2;
  while (used.has(id)) id = `${base}-${n++}`;
  used.add(id);
  return id;
};

mkdirSync(resolve(ROOT, "src/content/blog"), { recursive: true });
const [exp, proj, blog] = await Promise.all(["experience", "project", "blog"].map(fetchCollection));

const experience = exp
  .sort((a, b) => new Date(b.startDate) - new Date(a.startDate))
  .map((j) => ({
    id: uniqueId(slugify(j.company)),
    position: clean(j.position),
    company: clean(j.company),
    ...(j.location ? { location: clean(j.location) } : {}),
    ...(j.seasonal ? { seasonal: true } : {}),
    start: yearMonth(j.startDate),
    ...(j.endDate ? { end: yearMonth(j.endDate) } : {}),
    bullets: (Array.isArray(j.description) ? j.description : String(j.description ?? "").split(";")).map(clean).filter(Boolean),
  }));

const projects = proj
  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  .map((p) => ({
    id: uniqueId(slugify(p.name)),
    name: clean(p.name),
    url: clean(p.link),
    description: clean(p.description),
    ...(p.year ? { year: p.year } : {}),
    skills: (p.skills ?? []).map(clean).filter(Boolean),
    ...(p.hidden ? { hidden: true } : {}),
  }));

const header = (text) => text.split("\n").map((l) => `# ${l}`).join("\n") + "\n\n";
const yamlOpts = { lineWidth: 0 };
writeFileSync(
  resolve(ROOT, "src/content/experience.yaml"),
  header("Work history, newest first. Rendered on the home page, in /llms.txt, and in JSON-LD.\nstart/end are YYYY-MM (or YYYY-MM-DD). Omit `end` for a current role.") +
    YAML.stringify(experience, yamlOpts),
);
writeFileSync(
  resolve(ROOT, "src/content/projects.yaml"),
  header("Projects, in display order. Set `hidden: true` to keep one in the file but off the site.") + YAML.stringify(projects, yamlOpts),
);

for (const post of blog) {
  const slug = slugify(post.slug || post.title);
  const fm = { title: clean(post.title), date: blogDate(post.date), ...(post.publishWebsite ? {} : { draft: true }) };
  writeFileSync(resolve(ROOT, `src/content/blog/${slug}.md`), `---\n${YAML.stringify(fm, yamlOpts)}---\n\n${String(post.body ?? "").trim()}\n`);
  console.log(`  blog/${slug}.md${fm.draft ? " (draft)" : ""}`);
}

console.log(`✓ Exported ${experience.length} jobs, ${projects.length} projects, ${blog.length} blog posts. Review with: git diff`);
