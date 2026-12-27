#!/usr/bin/env node
/**
 * Hit every catalogued TechCodex route and assert HTTP 200 plus JSON/Markdown sanity.
 * Also checks that each response has exactly one Content-Type, and that public/_headers
 * (and dist/_headers after a build) will not emit duplicate Content-Type on Cloudflare Pages.
 * Usage: node scripts/verify-routes.mjs [baseUrl]
 */

import { existsSync, readFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = (process.argv[2] || "http://127.0.0.1:4321").replace(/\/$/, "");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const STATIC_PATHS = [
  "/",
  "/about",
  "/llms.txt",
  "/llms-full.txt",
  "/catalog.json",
  "/openapi.json",
  "/.well-known/mcp.json",
  "/sitemap.xml",
  "/robots.txt",
];

const MEDIA_TYPE_RE = /[A-Za-z0-9][\w!#$&^.+-]*\/[A-Za-z0-9][\w!#$&^.+-]*/g;

const HEADER_PROBE_PATHS = [
  "/",
  "/about",
  "/llms.txt",
  "/llms-full.txt",
  "/catalog.json",
  "/openapi.json",
  "/.well-known/mcp.json",
  "/sitemap.xml",
  "/robots.txt",
  "/modules/sample.md",
  "/modules/sample.json",
  "/modules/sample/section.md",
  "/modules/sample/section.json",
  "/modules/sample/articles/article-1.md",
  "/modules/sample/articles/article-1.json",
];

function fail(msg, extra) {
  console.error("FAIL", msg, extra ?? "");
  process.exitCode = 1;
}

function expectedMediaType(path) {
  if (path.endsWith(".json")) return "application/json";
  if (path.endsWith(".md")) return "text/markdown";
  if (path.endsWith(".txt")) return "text/plain";
  if (path.endsWith(".xml")) return "application/xml";
  return "text/html";
}

function mediaTypesIn(value) {
  return value.match(MEDIA_TYPE_RE) || [];
}

function parseHeadersFile(text) {
  const rules = [];
  let current = null;
  for (const rawLine of text.split(/\r?\n/)) {
    if (!rawLine.trim() || rawLine.trim().startsWith("#")) continue;
    if (!/^[ \t]/.test(rawLine)) {
      current = { pattern: rawLine.trim(), set: [], unset: [] };
      rules.push(current);
      continue;
    }
    if (!current) {
      throw new Error(`Header line without a path pattern: ${rawLine}`);
    }
    const line = rawLine.trim();
    if (line.startsWith("! ")) {
      current.unset.push(line.slice(2).trim().toLowerCase());
      continue;
    }
    const idx = line.indexOf(":");
    if (idx === -1) {
      throw new Error(`Invalid header assignment: ${line}`);
    }
    current.set.push({
      name: line.slice(0, idx).trim(),
      value: line.slice(idx + 1).trim(),
    });
  }
  return rules;
}

function patternToRegExp(pattern) {
  const splatCount = (pattern.match(/\*/g) || []).length;
  if (splatCount > 1) {
    throw new Error(
      `Cloudflare Pages allows only one splat (*): ${pattern}`,
    );
  }
  let re = "^";
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === "*") {
      re += "(.*)";
      continue;
    }
    if (ch === ":" && /[A-Za-z]/.test(pattern[i + 1] || "")) {
      i++;
      while (i < pattern.length && /\w/.test(pattern[i])) i++;
      i--;
      re += "([^/]+)";
      continue;
    }
    re += ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  re += "$";
  return new RegExp(re);
}

function contentTypesForPath(rules, path) {
  const values = [];
  for (const rule of rules) {
    let re;
    try {
      re = patternToRegExp(rule.pattern);
    } catch (err) {
      fail(`_headers ${err.message}`);
      continue;
    }
    if (!re.test(path)) continue;
    if (rule.unset.includes("content-type")) {
      values.length = 0;
    }
    for (const header of rule.set) {
      if (header.name.toLowerCase() === "content-type") {
        values.push(header.value);
      }
    }
  }
  return values;
}

function overlappingContentTypeIssues(rules, paths) {
  const issues = [];
  for (const path of paths) {
    const values = contentTypesForPath(rules, path);
    if (values.length > 1) {
      issues.push(
        `${path} matches ${values.length} Content-Type rules: ${values.join(" | ")}`,
      );
    }
  }
  return issues;
}

function checkHeadersFile(filePath) {
  const label = filePath.slice(ROOT.length + 1);
  if (!existsSync(filePath)) {
    fail(`missing ${label}`);
    return;
  }
  let rules;
  try {
    rules = parseHeadersFile(readFileSync(filePath, "utf8"));
  } catch (err) {
    fail(`${label} parse error`, err.message);
    return;
  }
  const issues = overlappingContentTypeIssues(rules, HEADER_PROBE_PATHS);
  if (issues.length) {
    for (const issue of issues) fail(`${label}: ${issue}`);
    return;
  }
  for (const path of HEADER_PROBE_PATHS) {
    if (path === "/" || path === "/about") continue;
    const values = contentTypesForPath(rules, path);
    const expected = expectedMediaType(path);
    if (values.length !== 1) {
      fail(`${label}: ${path} expected one Content-Type rule, got ${values.length}`);
      continue;
    }
    const types = mediaTypesIn(values[0]);
    if (types.length !== 1 || types[0] !== expected) {
      fail(`${label}: ${path} rule is ${JSON.stringify(values[0])}, expected ${expected}`);
    }
    if (!/charset=utf-8/i.test(values[0])) {
      fail(`${label}: ${path} Content-Type missing charset=utf-8: ${values[0]}`);
    }
  }
  console.log("OK", label, "Content-Type rules do not overlap");
}

function selfTestOverlapDetector() {
  const bad = [
    "/*.md",
    "  Content-Type: text/markdown; charset=utf-8",
    "",
    "/modules/*.md",
    "  Content-Type: text/markdown; charset=utf-8",
  ].join("\n");
  const issues = overlappingContentTypeIssues(parseHeadersFile(bad), [
    "/modules/sample.md",
    "/modules/sample/section.md",
  ]);
  if (issues.length < 2) {
    fail("overlap detector missed nested splat Content-Type rules", issues);
    return;
  }
  const good = [
    "/*.md",
    "  Content-Type: text/markdown; charset=utf-8",
    "",
    "/*.json",
    "  Content-Type: application/json; charset=utf-8",
  ].join("\n");
  const goodIssues = overlappingContentTypeIssues(parseHeadersFile(good), HEADER_PROBE_PATHS);
  if (goodIssues.length) {
    fail("overlap detector false-positive on non-overlapping rules", goodIssues);
    return;
  }
  console.log("OK _headers overlap detector");
}

function request(urlString) {
  const url = new URL(urlString);
  const lib = url.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.request(url, { method: "GET", timeout: 20000 }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const contentTypes = [];
        const raw = res.rawHeaders;
        for (let i = 0; i < raw.length; i += 2) {
          if (raw[i].toLowerCase() === "content-type") {
            contentTypes.push(raw[i + 1]);
          }
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          contentTypes,
          body: Buffer.concat(chunks).toString("utf8"),
          location: res.headers.location,
        });
      });
    });
    req.on("error", reject);
    req.on("timeout", () => {
      req.destroy(new Error(`timeout ${urlString}`));
    });
    req.end();
  });
}

async function get(path) {
  let url = BASE + path;
  for (let hop = 0; hop < 5; hop++) {
    const res = await request(url);
    if (res.status >= 300 && res.status < 400 && res.location) {
      url = new URL(res.location, url).href;
      continue;
    }
    return { path, url, ...res };
  }
  return { path, url, status: 310, contentTypes: [], body: "" };
}

function assertSingleContentType(path, contentTypes) {
  if (contentTypes.length !== 1) {
    fail(
      `${path} expected exactly one Content-Type header line, got ${contentTypes.length}`,
      JSON.stringify(contentTypes),
    );
    return false;
  }
  const value = contentTypes[0];
  const types = mediaTypesIn(value);
  if (types.length !== 1) {
    fail(
      `${path} Content-Type is comma-duplicated or not a single media type`,
      JSON.stringify(value),
    );
    return false;
  }
  const expected = expectedMediaType(path);
  if (types[0] !== expected) {
    fail(`${path} Content-Type ${types[0]} !== ${expected}`);
    return false;
  }
  if (!/charset=utf-8/i.test(value)) {
    fail(`${path} Content-Type missing charset=utf-8`, value);
    return false;
  }
  return true;
}

async function main() {
  selfTestOverlapDetector();
  checkHeadersFile(join(ROOT, "public/_headers"));
  const distHeaders = join(ROOT, "dist/_headers");
  if (existsSync(distHeaders)) {
    checkHeadersFile(distHeaders);
  }

  const catalogRes = await get("/catalog.json");
  if (catalogRes.status !== 200) {
    fail("catalog.json", catalogRes.status);
    return;
  }
  assertSingleContentType("/catalog.json", catalogRes.contentTypes);
  let catalog;
  try {
    catalog = JSON.parse(catalogRes.body);
  } catch (err) {
    fail("catalog.json is not JSON", err);
    return;
  }

  const paths = [...STATIC_PATHS];
  for (const m of catalog.modules) {
    paths.push(new URL(m.html).pathname, new URL(m.md).pathname, new URL(m.json).pathname);
    for (const s of m.sections || []) {
      paths.push(new URL(s.html).pathname, new URL(s.md).pathname, new URL(s.json).pathname);
    }
  }

  const machinerySlug = "eu-machinery-regulation-2023-1230";
  const articlesJsonPath = `/modules/${machinerySlug}/articles.json`;
  const definitionsJsonPath = `/modules/${machinerySlug}/definitions.json`;
  const annexJsonPath = `/modules/${machinerySlug}/annex-i.json`;
  const timelineJsonPath = `/modules/${machinerySlug}/timeline.json`;

  const extraJsonChecks = [
    articlesJsonPath,
    definitionsJsonPath,
    annexJsonPath,
    timelineJsonPath,
  ];
  for (const extra of extraJsonChecks) {
    if (!paths.includes(extra)) paths.push(extra);
  }

  const unique = [...new Set(paths)];
  console.log(`Checking ${unique.length} catalogued routes on ${BASE}`);

  for (const path of unique) {
    const r = path === "/catalog.json" ? catalogRes : await get(path);
    if (r.status !== 200) {
      fail(`${path} → ${r.status}`);
      continue;
    }
    const okType = assertSingleContentType(path, r.contentTypes);
    if (path.endsWith(".json") || path === "/catalog.json" || path === "/openapi.json") {
      try {
        JSON.parse(r.body);
      } catch {
        fail(`${path} invalid JSON`);
      }
    }
    if (path.endsWith(".md") && !r.body.startsWith("#")) {
      fail(`${path} does not look like Markdown`);
    }
    if (path === "/llms.txt" && !r.body.includes("# TechCodex")) {
      fail("/llms.txt missing heading");
    }
    if (path === "/sitemap.xml" && !r.body.includes("<urlset")) {
      fail("/sitemap.xml missing urlset");
    }
    if (path === "/" && !r.body.includes("TechCodex")) {
      fail("/ missing TechCodex");
    }
    if (path === "/.well-known/mcp.json") {
      try {
        const doc = JSON.parse(r.body);
        if (doc.url !== "https://techcodex.org/mcp" || doc.transport !== "streamable-http" || doc.auth !== false) {
          fail("/.well-known/mcp.json missing MCP endpoint metadata", JSON.stringify({
            url: doc.url,
            transport: doc.transport,
            auth: doc.auth,
          }));
        }
        const tools = Array.isArray(doc.tools) ? doc.tools : [];
        for (const name of ["list_modules", "get_module", "get_section", "search_codex", "get_article", "get_definition"]) {
          if (!tools.includes(name)) fail(`/.well-known/mcp.json missing tool ${name}`);
        }
      } catch {
        fail("/.well-known/mcp.json invalid JSON");
      }
    }
    const shown = okType ? mediaTypesIn(r.contentTypes[0])[0] : "invalid-content-type";
    console.log("OK", r.status, path, shown);
  }

  async function jsonAt(path) {
    const r = await get(path);
    if (r.status !== 200) {
      fail(`${path} → ${r.status}`);
      return null;
    }
    assertSingleContentType(path, r.contentTypes);
    try {
      return JSON.parse(r.body);
    } catch {
      fail(`${path} invalid JSON`);
      return null;
    }
  }

  const articlesDoc = await jsonAt(articlesJsonPath);
  const articleItems = articlesDoc?.items ?? [];
  expectCount("articles.json items", articleItems.length, 59);
  const articleNumbers = articleItems.map((it) => String(it.id || "").replace(/^article-/, ""));
  for (const n of ["1", "3", "25a", "25e", "54"]) {
    if (!articleNumbers.includes(n)) fail(`articles.json missing article-${n}`);
  }

  const articlePaths = [];
  for (const it of articleItems) {
    for (const key of ["html", "md", "json", "href"]) {
      const value = it[key];
      if (typeof value === "string" && value) {
        try {
          articlePaths.push(new URL(value, BASE).pathname);
        } catch {
          articlePaths.push(value);
        }
      }
    }
  }
  const uniqueArticles = [...new Set(articlePaths)];
  console.log(`Checking ${uniqueArticles.length} per-article routes`);
  for (const path of uniqueArticles) {
    const r = await get(path);
    if (r.status !== 200) {
      fail(`${path} → ${r.status}`);
      continue;
    }
    const okType = assertSingleContentType(path, r.contentTypes);
    if (path.endsWith(".json")) {
      try {
        JSON.parse(r.body);
      } catch {
        fail(`${path} invalid JSON`);
      }
    }
    if (path.endsWith(".md") && !r.body.startsWith("#")) {
      fail(`${path} does not look like Markdown`);
    }
    const shown = okType ? mediaTypesIn(r.contentTypes[0])[0] : "invalid-content-type";
    console.log("OK", r.status, path, shown);
  }

  for (const n of ["1", "3", "25a", "54"]) {
    const sample = await jsonAt(`/modules/${machinerySlug}/articles/article-${n}.json`);
    const art = sample?.article;
    if (!art) {
      fail(`article-${n}.json missing article object`);
      continue;
    }
    if (art.article_number !== n) fail(`article-${n}.json article_number ${art.article_number}`);
    if (!art.verbatim_text || typeof art.verbatim_text !== "string") {
      fail(`article-${n}.json missing verbatim_text`);
    }
    if (art.consolidationId !== "02023R1230-20260727" && sample.consolidationId !== "02023R1230-20260727") {
      fail(`article-${n}.json missing consolidation ID`);
    }
    if (!String(art.officialSource?.url || sample.officialSource?.url || "").includes("02023R1230-20260727")) {
      fail(`article-${n}.json missing EUR-Lex URL`);
    }
  }

  const definitionsDoc = await jsonAt(definitionsJsonPath);
  expectCount("definitions.json items", definitionsDoc?.items?.length, 38);
  const defIds = new Set((definitionsDoc?.items ?? []).map((it) => it.id));
  for (const id of ["art-3-1", "art-3-37", "art-3-38"]) {
    if (!defIds.has(id)) fail(`definitions.json missing ${id}`);
  }

  const annexDoc = await jsonAt(annexJsonPath);
  const annexItems = annexDoc?.items ?? [];
  const partA = annexItems.filter((it) => it.part === "A" || String(it.id).includes("-a-"));
  const partB = annexItems.filter((it) => it.part === "B" || String(it.id).includes("-b-"));
  expectCount("annex-i Part A items", partA.length, 6);
  expectCount("annex-i Part B items", partB.length, 19);

  const timelineDoc = await jsonAt(timelineJsonPath);
  const dateItems = timelineDoc?.items ?? [];
  if (dateItems.length < 5) fail("timeline.json missing Article 54 date items", dateItems.length);
  const dateText = JSON.stringify(timelineDoc);
  for (const d of ["20 January 2027", "20 January 2024", "20 October 2026", "19 July 2023", "20 July 2024"]) {
    if (!dateText.includes(d)) fail(`timeline.json missing Article 54 date ${d}`);
  }

  await checkJsonNotFoundPages();

  if (process.exitCode) {
    console.error("Verification failed.");
    process.exit(process.exitCode);
  }
  console.log(
    `All routes returned HTTP 200 with a single accurate Content-Type (${unique.length} catalogued + ${uniqueArticles.length} per-article).`,
  );
}

function expectCount(label, actual, expected) {
  if (actual !== expected) fail(`${label}: expected ${expected}, got ${actual}`);
  else console.log("OK", label, actual);
}

function looksLikeHtml(body) {
  const trimmed = (body || "").trimStart();
  return trimmed.startsWith("<") || /<!doctype html/i.test(trimmed);
}

async function checkJsonNotFoundPages() {
  const missing = [
    "/__missing__.json",
    "/modules/__missing__.json",
    "/.well-known/__missing__.json",
    "/.well-known/__missing__",
  ];
  for (const path of missing) {
    const r = await get(path);
    if (r.status !== 404) {
      fail(`${path} expected HTTP 404, got ${r.status}`);
      continue;
    }
    const types = r.contentTypes.flatMap((v) => mediaTypesIn(v));
    if (r.contentTypes.length !== 1 || types.length !== 1 || types[0] !== "application/json") {
      fail(
        `${path} 404 must have exactly one Content-Type application/json`,
        JSON.stringify(r.contentTypes),
      );
    } else if (!/charset=utf-8/i.test(r.contentTypes[0])) {
      fail(`${path} 404 Content-Type missing charset=utf-8`, r.contentTypes[0]);
    } else {
      console.log("OK", r.status, path, types[0]);
    }
    if (looksLikeHtml(r.body)) {
      fail(`${path} 404 body is HTML while Content-Type is JSON`);
    }
    try {
      const payload = JSON.parse(r.body);
      if (payload.error !== "Not found" || payload.status !== 404) {
        fail(`${path} 404 JSON payload`, JSON.stringify(payload));
      }
    } catch {
      fail(`${path} 404 body is not JSON`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
