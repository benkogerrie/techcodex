#!/usr/bin/env node
/**
 * SEO checks over the built HTML (dist/).
 *
 * Asserts that every HTML page has a unique <title>, a unique meta description,
 * a canonical link, and exactly one <h1>; that robots.txt has a Sitemap line;
 * and that every sitemap URL maps to a built page.
 *
 * Usage: node scripts/verify-seo.mjs
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { canonicalLinkHeader, variantHtmlUrl } from "../src/lib/canonical.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");

function fail(msg) {
  console.error("FAIL", msg);
  process.exitCode = 1;
}

function walkHtml(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(path, acc);
    else if (entry.name.endsWith(".html")) acc.push(path);
  }
  return acc;
}

function expect(cond, msg) {
  if (!cond) fail(msg);
}

expect(
  variantHtmlUrl("/food.md") === "https://techcodex.org/food",
  "food.md canonical should be the HTML food page",
);
expect(
  variantHtmlUrl("/modules/eu-cra-2024-2847/articles/article-3.json") ===
    "https://techcodex.org/modules/eu-cra-2024-2847/articles/article-3",
  "article JSON canonical should be the HTML article",
);
expect(variantHtmlUrl("/catalog.json") === null, "catalog.json is not an HTML variant");
expect(variantHtmlUrl("/openapi.json") === null, "openapi.json is not an HTML variant");
expect(variantHtmlUrl("/verification.json") === null, "verification.json is not an HTML variant");
expect(variantHtmlUrl("/freshness.json") === null, "freshness.json is not an HTML variant");
expect(canonicalLinkHeader("/food.md") === '<https://techcodex.org/food>; rel="canonical"', "Link header format");

if (!existsSync(DIST)) {
  fail(`dist/ is missing. Run npm run build first.`);
  process.exit(1);
}

const htmlFiles = walkHtml(DIST);
const titles = new Map();
const descriptions = new Map();
let pages = 0;

for (const file of htmlFiles) {
  const rel = "/" + relative(DIST, file).replace(/\\/g, "/");
  if (rel === "/404.html") continue;
  const html = readFileSync(file, "utf8");
  pages += 1;

  const title = html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim();
  const description = html.match(
    /<meta\s+name="description"\s+content="([^"]*)"/i,
  )?.[1]?.trim();
  const canonical = html.match(
    /<link\s+rel="canonical"\s+href="(https:\/\/techcodex\.org[^"]*)"/i,
  )?.[1];
  const h1 = [...html.matchAll(/<h1\b[^>]*>/gi)];

  if (!title) fail(`${rel}: missing <title>`);
  else if (titles.has(title)) fail(`${rel}: duplicate title "${title}" (also ${titles.get(title)})`);
  else titles.set(title, rel);

  if (!description) fail(`${rel}: missing meta description`);
  else if (descriptions.has(description)) {
    fail(`${rel}: duplicate description (also ${descriptions.get(description)})`);
  } else descriptions.set(description, rel);

  if (!canonical) fail(`${rel}: missing absolute canonical https://techcodex.org URL`);
  if (h1.length !== 1) fail(`${rel}: expected exactly one <h1>, found ${h1.length}`);
  if (!/<html[^>]*\blang="en"/i.test(html)) fail(`${rel}: missing html lang="en"`);
}

const robots = readFileSync(join(DIST, "robots.txt"), "utf8");
if (!/^\s*Sitemap:\s*https:\/\/techcodex\.org\/sitemap\.xml\s*$/im.test(robots)) {
  fail("robots.txt is missing a Sitemap: https://techcodex.org/sitemap.xml line");
}

const FUNCTION_PATHS = new Set(["/mcp"]);

const sitemapPath = join(DIST, "sitemap.xml");
if (!existsSync(sitemapPath)) fail("dist/sitemap.xml is missing");
else {
  const sitemap = readFileSync(sitemapPath, "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (!locs.length) fail("sitemap.xml has no <loc> entries");
  for (const loc of locs) {
    const path = loc.replace("https://techcodex.org", "") || "/";
    if (FUNCTION_PATHS.has(path)) continue;
    const candidates = path.endsWith("/")
      ? [join(DIST, "index.html")]
      : [
          join(DIST, path.slice(1)),
          join(DIST, path.slice(1) + ".html"),
          join(DIST, path.slice(1), "index.html"),
        ];
    if (!candidates.some((p) => existsSync(p))) {
      fail(`sitemap URL has no built file: ${loc}`);
    }
  }
  console.log(`sitemap URLs: ${locs.length}`);
}

function jsonLdBlocks(html) {
  const blocks = [];
  for (const match of html.matchAll(
    /<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      blocks.push(JSON.parse(match[1]));
    } catch (err) {
      return { error: err.message, raw: match[1].slice(0, 180) };
    }
  }
  return { blocks };
}

function jsonLdNodes(blocks) {
  return blocks.flatMap((b) => (Array.isArray(b) ? b : [b]));
}

function jsonLdTypes(node) {
  const t = node?.["@type"];
  return Array.isArray(t) ? t : t ? [t] : [];
}

function isModuleOverview(rel) {
  const parts = rel.replace(/^\//, "").split("/");
  return parts[0] === "modules" && parts.length === 2 && parts[1].endsWith(".html");
}

let datasetPages = 0;
for (const file of htmlFiles) {
  const rel = "/" + relative(DIST, file).replace(/\\/g, "/");
  if (rel === "/404.html" || !isModuleOverview(rel)) continue;
  const html = readFileSync(file, "utf8");
  const parsed = jsonLdBlocks(html);
  if (parsed.error) {
    fail(`${rel} Dataset JSON-LD is not parseable: ${parsed.error}: ${parsed.raw}`);
    continue;
  }
  const dataset = jsonLdNodes(parsed.blocks).find((n) =>
    jsonLdTypes(n).includes("Dataset"),
  );
  if (!dataset) {
    fail(`${rel} missing JSON-LD @type Dataset`);
    continue;
  }
  for (const field of ["name", "description", "url", "license"]) {
    if (!dataset[field]) fail(`${rel} Dataset JSON-LD missing ${field}`);
  }
  const dist = Array.isArray(dataset.distribution)
    ? dataset.distribution
    : dataset.distribution
      ? [dataset.distribution]
      : [];
  const downloads = dist.filter((d) => jsonLdTypes(d).includes("DataDownload"));
  if (!downloads.length) {
    fail(`${rel} Dataset JSON-LD distribution has no DataDownload`);
  } else if (!downloads.some((d) => d.contentUrl && d.encodingFormat)) {
    fail(`${rel} Dataset JSON-LD DataDownload missing contentUrl+encodingFormat`);
  }
  datasetPages += 1;
}
if (!datasetPages) fail("no module overview pages found for Dataset JSON-LD");
else console.log(`Dataset JSON-LD: ${datasetPages} module overview pages`);

if (process.exitCode) {
  console.error(`SEO checks failed (${pages} HTML pages scanned).`);
  process.exit(process.exitCode);
}

console.log(`SEO checks passed (${pages} HTML pages).`);
