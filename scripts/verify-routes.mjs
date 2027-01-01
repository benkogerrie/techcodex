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
import { variantHtmlUrl } from "../src/lib/canonical.mjs";

const BASE = (process.argv[2] || "http://127.0.0.1:4321").replace(/\/$/, "");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const STATIC_PATHS = [
  "/",
  "/about",
  "/license",
  "/license.md",
  "/license.json",
  "/accreditations",
  "/accreditations/coverage",
  "/accreditations/coverage.json",
  "/verification",
  "/verification.json",
  "/verification-data/machinery-standards.json",
  "/food",
  "/food.md",
  "/food.json",
  "/standards",
  "/standards/ppe",
  "/standards/ppe.md",
  "/standards/ppe.json",
  "/standards/atex",
  "/standards/atex.md",
  "/standards/atex.json",
  "/standards/pressure",
  "/standards/pressure.md",
  "/standards/pressure.json",
  "/standards/machinery",
  "/standards/machinery.md",
  "/standards/machinery.json",
  "/vehicles/safety",
  "/vehicles/safety.md",
  "/vehicles/safety.json",
  "/marine/equipment",
  "/marine/equipment.md",
  "/marine/equipment.json",
  "/progress",
  "/progress.md",
  "/progress.json",
  "/inspections",
  "/inspections.md",
  "/inspections.json",
  "/freshness",
  "/freshness.json",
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
  "/license",
  "/license.md",
  "/license.json",
  "/accreditations",
  "/accreditations/coverage",
  "/accreditations/coverage.json",
  "/verification",
  "/verification.json",
  "/verification-data/machinery-standards.json",
  "/food",
  "/food.md",
  "/food.json",
  "/standards",
  "/standards/ppe",
  "/standards/ppe.md",
  "/standards/ppe.json",
  "/standards/atex",
  "/standards/atex.md",
  "/standards/atex.json",
  "/standards/pressure",
  "/standards/pressure.md",
  "/standards/pressure.json",
  "/standards/machinery",
  "/standards/machinery.md",
  "/standards/machinery.json",
  "/vehicles/safety",
  "/vehicles/safety.md",
  "/vehicles/safety.json",
  "/marine/equipment",
  "/marine/equipment.md",
  "/marine/equipment.json",
  "/progress",
  "/progress.md",
  "/progress.json",
  "/inspections",
  "/inspections.md",
  "/inspections.json",
  "/freshness",
  "/freshness.json",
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
    if (expectedMediaType(path) === "text/html") continue; // Pages supplies HTML by default.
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

function assertCanonicalLink(path, headers) {
  const link = headers?.link || "";
  const expected = variantHtmlUrl(path);
  if (!expected) {
    if (/\brel\s*=\s*"?canonical"?/i.test(link)) {
      fail(`${path} machine endpoint must not send Link rel=canonical`, link);
    }
    return;
  }
  if (!link.includes(expected) || !/\brel\s*=\s*"?canonical"?/i.test(link)) {
    fail(`${path} missing Link: <${expected}>; rel="canonical"`, link);
  }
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
    assertCanonicalLink(path, r.headers);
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
        for (const name of ["list_modules", "get_module", "get_section", "search_codex", "get_article", "get_definition", "lookup_classification", "lookup_food_law", "lookup_substance", "search_accredited_activities", "find_accredited_companies", "get_accreditation_scope", "compare_accreditation_scopes"]) {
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

  const articleModuleSpecs = [
    { slug: machinerySlug, expected: 59, samples: ["1", "3", "25a", "25e", "54"] },
    { slug: "eu-ai-act-2024-1689", expected: 119, samples: ["1", "4a", "5", "60a", "75a", "75d", "113"] },
    { slug: "eu-cra-2024-2847", expected: 71, samples: ["1", "13", "31", "32", "71"] },
  ];

  const articlePaths = [];
  for (const spec of articleModuleSpecs) {
    const articlesDoc = await jsonAt(`/modules/${spec.slug}/articles.json`);
    const articleItems = articlesDoc?.items ?? [];
    expectCount(`${spec.slug} articles.json items`, articleItems.length, spec.expected);
    const articleNumbers = articleItems.map((it) => String(it.id || "").replace(/^article-/, ""));
    for (const n of spec.samples) {
      if (!articleNumbers.includes(n)) fail(`${spec.slug} articles.json missing article-${n}`);
    }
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
  if (!dateText.includes("32026R2810")) fail("machinery timeline.json missing unconsolidated 32026R2810");
  const machOver = await jsonAt(`/modules/${machinerySlug}/overview.json`);
  if (!JSON.stringify(machOver).includes("32026R2810")) fail("machinery overview.json missing unconsolidated 32026R2810");
  if (!dateText.includes("2027-01-18") && !dateText.includes("18 January 2027")) {
    fail("machinery timeline.json missing 32026R2810 entry into force 2027-01-18");
  }
  const machArt20 = await jsonAt(`/modules/${machinerySlug}/articles/article-20.json`);
  if (machArt20?.article?.unconsolidated_amendment?.amending_act_celex !== "32026R2810") {
    fail("machinery article-20.json missing unconsolidated_amendment 32026R2810");
  }

  const naceSlug = "eu-nace-rev-2-1-hs-cn";
  const naceHier = await jsonAt(`/modules/${naceSlug}/nace-rev-2-1.json`);
  expectCount("nace-rev-2-1.json items", naceHier?.items?.length, 1047);
  const naceCorr = await jsonAt(`/modules/${naceSlug}/nace-correspondence.json`);
  expectCount("nace-correspondence.json items", naceCorr?.items?.length, 1598);
  const naceX = await jsonAt(`/modules/${naceSlug}/cn-hs-crosswalk.json`);
  expectCount("cn-hs-crosswalk.json fallback items", naceX?.items?.length, 28);
  const xText = JSON.stringify(naceX);
  if (!xText.includes("derived: true") && !xText.includes('"derived": true') && !xText.includes("derived: true")) {
    if (!/derived/i.test(xText)) fail("cn-hs-crosswalk.json missing derived flag");
  }
  if (!xText.includes("03.00.11") || !xText.includes("72.30.00")) {
    fail("cn-hs-crosswalk.json missing 03.00.11 / 72.30.00 fallbacks");
  }
  const naceMod = catalog.modules?.find((m) => m.slug === naceSlug);
  if (naceMod?.status !== "live") fail("catalog nace module is not live", naceMod?.status);

  const reachSlug = "eu-reach-svhc-oel";
  const reachSvhc = await jsonAt(`/modules/${reachSlug}/svhc-candidate-list.json`);
  expectCount("svhc-candidate-list.json items", reachSvhc?.items?.length, 253);
  const reachOel = await jsonAt(`/modules/${reachSlug}/occupational-exposure-limits.json`);
  expectCount("occupational-exposure-limits.json items", reachOel?.items?.length, 202);
  const svhcText = JSON.stringify(reachSvhc);
  if (!svhcText.includes("110-54-3") || !svhcText.includes("D(2025)7771-DC")) {
    fail("svhc-candidate-list.json missing n-hexane CAS / D(2025)7771-DC");
  }
  if (!svhcText.includes("2026-05-09") || !svhcText.includes("June 2027")) {
    fail("svhc-candidate-list.json missing snapshot provenance");
  }
  const oelText = JSON.stringify(reachOel);
  if (!oelText.includes("32026L2450") || !oelText.includes("78-79-5")) {
    fail("occupational-exposure-limits.json missing 32026L2450 / isoprene CAS");
  }
  const reachMod = catalog.modules?.find((m) => m.slug === reachSlug);
  if (reachMod?.status !== "live") fail("catalog reach module is not live", reachMod?.status);
  const reachOver = await jsonAt(`/modules/${reachSlug}/overview.json`);
  const reachOverText = JSON.stringify(reachOver);
  if (!reachOverText.includes("32026R2773")) fail("reach overview missing unconsolidated 32026R2773");
  if (!reachOverText.includes("02006R1907-20260622")) fail("reach overview missing pinned consolidation");

  const aiActSlug = "eu-ai-act-2024-1689";
  const aiActMod = catalog.modules?.find((m) => m.slug === aiActSlug);
  if (aiActMod?.status !== "live") fail("catalog ai-act module is not live", aiActMod?.status);
  const aiTl = await jsonAt(`/modules/${aiActSlug}/timeline.json`);
  expectCount("ai-act timeline.json items", aiTl?.items?.length, 20);
  const aiTlText = JSON.stringify(aiTl);
  for (const d of ["2026-12-02", "2027-12-02", "2028-08-02", "2030-08-02"]) {
    if (!aiTlText.includes(d)) fail(`ai-act timeline.json missing ${d}`);
  }
  const aiDefs = await jsonAt(`/modules/${aiActSlug}/definitions.json`);
  expectCount("ai-act definitions.json items", aiDefs?.items?.length, 70);
  const aiDefIds = new Set((aiDefs?.items ?? []).map((it) => it.id));
  for (const id of ["art-3-1", "art-3-14a", "art-3-14b", "art-3-63", "art-3-68"]) {
    if (!aiDefIds.has(id)) fail(`ai-act definitions.json missing ${id}`);
  }
  const aiArt5 = await jsonAt(`/modules/${aiActSlug}/article-5.json`);
  expectCount("ai-act article-5.json items", aiArt5?.items?.length, 10);
  const art5Ids = (aiArt5?.items ?? []).map((it) => it.id).join(" ");
  if (!/ba/.test(art5Ids) || !/bb/.test(art5Ids)) fail("ai-act article-5.json missing (ba)/(bb)");
  const aiAnn3 = await jsonAt(`/modules/${aiActSlug}/annex-iii.json`);
  const ann3Cats = (aiAnn3?.items ?? []).filter((it) => it.part === "category");
  const ann3Subs = (aiAnn3?.items ?? []).filter((it) => it.part === "sub-item");
  expectCount("ai-act annex-iii.json categories", ann3Cats.length, 8);
  expectCount("ai-act annex-iii.json sub-items", ann3Subs.length, 24);
  const aiAnn1 = await jsonAt(`/modules/${aiActSlug}/annex-i.json`);
  expectCount("ai-act annex-i.json items", aiAnn1?.items?.length, 20);
  const p21 = (aiAnn1?.items ?? []).find((it) => it.id === "annex-i-b-21");
  if (!p21) fail("ai-act annex-i.json missing Section B point 21");
  else if (!/2023\/1230/.test(p21.title || p21.text || "")) {
    fail("ai-act annex-i.json point 21 is not Regulation (EU) 2023/1230");
  } else if (!String(p21.href || "").includes("eu-machinery-regulation-2023-1230")) {
    fail("ai-act annex-i.json point 21 missing Module 1 cross-link");
  }
  const aiGpai = await jsonAt(`/modules/${aiActSlug}/gpai.json`);
  expectCount("ai-act gpai.json items", aiGpai?.items?.length, 6);
  if (!/10\^25/.test(JSON.stringify(aiGpai))) fail("ai-act gpai.json missing 10^25 threshold");
  const aiArticlesDoc = await jsonAt(`/modules/${aiActSlug}/articles.json`);
  expectCount("ai-act articles.json items", aiArticlesDoc?.items?.length, 119);
  const aiArticleNumbers = (aiArticlesDoc?.items ?? []).map((it) => String(it.id || "").replace(/^article-/, ""));
  for (const n of ["1", "4a", "5", "60a", "75a", "75b", "75c", "75d", "113"]) {
    if (!aiArticleNumbers.includes(n)) fail(`ai-act articles.json missing article-${n}`);
  }
  for (const n of ["4a", "5", "75a"]) {
    const sample = await jsonAt(`/modules/${aiActSlug}/articles/article-${n}.json`);
    const art = sample?.article;
    if (!art) {
      fail(`ai-act article-${n}.json missing article object`);
      continue;
    }
    if (art.article_number !== n) fail(`ai-act article-${n}.json article_number ${art.article_number}`);
    if (!art.verbatim_text || typeof art.verbatim_text !== "string") {
      fail(`ai-act article-${n}.json missing verbatim_text`);
    }
    if (art.consolidationId !== "02024R1689-20260727" && sample.consolidationId !== "02024R1689-20260727") {
      fail(`ai-act article-${n}.json missing consolidation ID`);
    }
    if (n === "4a" || n === "75a") {
      const blob = JSON.stringify(art);
      if (!blob.includes("32026R1744") && !blob.includes("M1")) {
        fail(`ai-act article-${n}.json missing Digital Omnibus 32026R1744 / M1`);
      }
    }
  }
  const aiArt4aPage = await get(`/modules/${aiActSlug}/articles/article-4a`);
  if (aiArt4aPage.status !== 200) fail(`ai-act article-4a HTML → ${aiArt4aPage.status}`);
  else if (!hasLink(aiArt4aPage.body, { rel: "alternate", type: "text/markdown", hrefIncludes: "/articles/article-4a.md" })) {
    fail("ai-act article-4a missing markdown alternate");
  }

  const craSlug = "eu-cra-2024-2847";
  const craMod = catalog.modules?.find((m) => m.slug === craSlug);
  if (craMod?.status !== "live") fail("catalog cra module is not live", craMod?.status);
  const craTl = await jsonAt(`/modules/${craSlug}/timeline.json`);
  expectCount("cra timeline.json items", craTl?.items?.length, 21);
  const craTlText = JSON.stringify(craTl);
  for (const d of ["2026-09-11", "2027-12-11", "2026-06-11"]) {
    if (!craTlText.includes(d)) fail(`cra timeline.json missing ${d}`);
  }
  const craDefs = await jsonAt(`/modules/${craSlug}/definitions.json`);
  expectCount("cra definitions.json items", craDefs?.items?.length, 51);
  const craDefIds = new Set((craDefs?.items ?? []).map((it) => it.id));
  for (const id of ["art-3-1", "art-3-14", "art-3-20", "art-3-30", "art-3-39", "art-3-42", "art-3-51"]) {
    if (!craDefIds.has(id)) fail(`cra definitions.json missing ${id}`);
  }
  const craAnn3 = await jsonAt(`/modules/${craSlug}/annex-iii.json`);
  const craClassI = (craAnn3?.items ?? []).filter((it) => it.part === "Class I");
  const craClassII = (craAnn3?.items ?? []).filter((it) => it.part === "Class II");
  expectCount("cra annex-iii.json Class I", craClassI.length, 19);
  expectCount("cra annex-iii.json Class II", craClassII.length, 4);
  const craAnn4 = await jsonAt(`/modules/${craSlug}/annex-iv.json`);
  expectCount("cra annex-iv.json items", craAnn4?.items?.length, 3);
  const craAnn1 = await jsonAt(`/modules/${craSlug}/annex-i.json`);
  const craPartI = (craAnn1?.items ?? []).filter((it) => it.part === "Part I");
  const craPartI2 = (craAnn1?.items ?? []).filter((it) => it.part === "Part I point (2)");
  const craPartII = (craAnn1?.items ?? []).filter((it) => it.part === "Part II");
  expectCount("cra annex-i.json Part I", craPartI.length, 2);
  expectCount("cra annex-i.json Part I (2)", craPartI2.length, 13);
  expectCount("cra annex-i.json Part II", craPartII.length, 8);
  const craArt13 = await jsonAt(`/modules/${craSlug}/article-13.json`);
  const craArt13Text = JSON.stringify(craArt13);
  if (!craArt13Text.includes("32025R0327") || !craArt13Text.includes("Article 104")) {
    fail("cra article-13.json missing EHDS 32025R0327 Art. 104");
  }
  if (!/32\(5a\)/.test(craArt13Text)) fail("cra article-13.json missing Art. 32(5a)");
  const craArt14 = await jsonAt(`/modules/${craSlug}/article-14.json`);
  if (!/11 September 2026/.test(JSON.stringify(craArt14))) {
    fail("cra article-14.json missing 11 September 2026");
  }
  const craArt24 = await jsonAt(`/modules/${craSlug}/article-24.json`);
  if (!/open-source software steward/i.test(JSON.stringify(craArt24))) {
    fail("cra article-24.json missing open-source software steward");
  }
  const craArticlesDoc = await jsonAt(`/modules/${craSlug}/articles.json`);
  expectCount("cra articles.json items", craArticlesDoc?.items?.length, 71);
  const craArticleNumbers = (craArticlesDoc?.items ?? []).map((it) => String(it.id || "").replace(/^article-/, ""));
  for (const n of ["1", "13", "31", "32", "71"]) {
    if (!craArticleNumbers.includes(n)) fail(`cra articles.json missing article-${n}`);
  }
  for (const n of ["13", "31", "32"]) {
    const sample = await jsonAt(`/modules/${craSlug}/articles/article-${n}.json`);
    const art = sample?.article;
    if (!art) {
      fail(`cra article-${n}.json missing article object`);
      continue;
    }
    if (art.article_number !== n) fail(`cra article-${n}.json article_number ${art.article_number}`);
    if (!art.verbatim_text) fail(`cra article-${n}.json missing pinned verbatim_text`);
    const ua = art.unconsolidated_amendment;
    if (!ua || ua.amending_act_celex !== "32025R0327") {
      fail(`cra article-${n}.json missing unconsolidated_amendment 32025R0327`);
    }
    if (!/interpretation/i.test(String(ua?.amending_act_application || ""))) {
      fail(`cra article-${n}.json missing EHDS interpretation note`);
    }
    if (n === "13" && !/13\(4\)/.test(String(ua?.effect || ""))) fail("cra article-13.json missing 13(4) replacement effect");
    if (n === "31" && !/31\(3\)/.test(String(ua?.effect || ""))) fail("cra article-31.json missing 31(3) replacement effect");
    if (n === "32" && !/32\(5a\)/.test(String(ua?.effect || ""))) fail("cra article-32.json missing 32(5a) insertion effect");
    if (n === "32" && !ua?.inserted_text_verbatim) fail("cra article-32.json missing inserted_text_verbatim");
    if ((n === "13" || n === "31") && !ua?.replacement_text_verbatim) {
      fail(`cra article-${n}.json missing replacement_text_verbatim`);
    }
  }

  if (catalog.version !== "0.5.0") fail("catalog.json version is not 0.5.0", catalog.version);
  const catalogLicense = "https://creativecommons.org/licenses/by/4.0/";
  for (const m of catalog.modules || []) {
    if (m.license !== catalogLicense) {
      fail(`catalog.json module ${m.slug} missing license ${catalogLicense}`, m.license);
    }
  }
  if (catalog.mcp?.get_article?.articles !== 249) {
    fail("catalog.json mcp.get_article.articles is not 249", catalog.mcp?.get_article);
  }
  const breakdown = catalog.mcp?.get_article?.breakdown;
  if (breakdown?.machinery !== 59 || breakdown?.aiAct !== 119 || breakdown?.cra !== 71) {
    fail("catalog.json mcp.get_article.breakdown is not 59/119/71", breakdown);
  }

  // Every list outside the modules is announced in the catalog, the OpenAPI file and the homepage.
  const lists = catalog.lists || [];
  const listPaths = lists.map((l) => new URL(l.json).pathname);
  const listSpec = JSON.parse((await get("/openapi.json")).body).paths;
  const listHome = (await get("/")).body;
  for (const p of ["/standards/machinery.json", "/standards/ppe.json", "/standards/atex.json", "/standards/pressure.json",
    "/vehicles/safety.json", "/marine/equipment.json", "/progress.json", "/inspections.json"]) {
    if (!listPaths.includes(p)) fail(`catalog.json lists misses ${p}`);
  }
  for (const p of [...listPaths, "/freshness.json"]) {
    const documented = p.startsWith("/standards/") ? "/standards/{law}.json" : p;
    const rows = listSpec[documented]?.get?.responses?.["200"]?.content?.["application/json"]?.schema?.required?.[0];
    const res = await get(p);
    if (!rows) fail(`openapi.json misses ${documented}`);
    else if (res.status !== 200 || !Array.isArray(JSON.parse(res.body)[rows])) fail(`${p} has no ${rows} array`, res.status);
    const page = p.startsWith("/standards/") ? "/standards" : p.replace(/\.json$/, "");
    if (!listHome.includes(`href="${page}"`)) fail(`Homepage misses ${page}`);
  }

  // The workplace module already holds the NL and DE rules. A new record must not repeat one.
  for (const c of JSON.parse((await get("/inspections.json")).body).countries) {
    const seen = new Set();
    for (const r of c.national) {
      const fromModule = r.evidence === "mixed";
      if (seen.has(r.asset) && fromModule) fail(`/inspections.json gives ${c.code} ${r.asset} twice`);
      seen.add(r.asset);
    }
  }

  const batterySlug = "eu-battery-regulation-2023-1542";
  const batteryMod = catalog.modules?.find((m) => m.slug === batterySlug);
  if (batteryMod?.status !== "live") fail("catalog battery module is not live", batteryMod?.status);
  const liveCount = (catalog.modules || []).filter((m) => m.status === "live").length;
  expectCount("catalog live modules", liveCount, 17);

  const batTl = await jsonAt(`/modules/${batterySlug}/timeline.json`);
  expectCount("battery timeline.json items", batTl?.items?.length, 102);
  const batTlText = JSON.stringify(batTl);
  for (const d of ["2027-02-18", "2027-08-18", "2026-08-13", "2026-11-11", "2025-1561", "2028-08-18", "2029-07-13"]) {
    if (!batTlText.includes(d) && d !== "2025-1561") fail(`battery timeline.json missing ${d}`);
  }
  if (!batTlText.includes("32025R1561") && !batTlText.includes("18 August 2027")) {
    fail("battery timeline.json missing due diligence deferral 32025R1561 / 18 August 2027");
  }
  if (!batTlText.includes("32026R2810")) fail("battery timeline.json missing unconsolidated 32026R2810");
  if (!batTlText.includes("32026R2835")) fail("battery timeline.json missing unconsolidated 32026R2835");

  const batDefs = await jsonAt(`/modules/${batterySlug}/definitions.json`);
  const batArt31 = (batDefs?.items ?? []).filter((it) => it.part === "art-3-1");
  const batArt32 = (batDefs?.items ?? []).filter((it) => it.part === "art-3-2");
  expectCount("battery definitions.json Art. 3(1)", batArt31.length, 68);
  expectCount("battery definitions.json Art. 3(2) groups", batArt32.length, 3);
  const batDefIds = new Set((batDefs?.items ?? []).map((it) => it.id));
  for (const id of ["art-3-1", "art-3-11", "art-3-12", "art-3-14", "art-3-42", "art-3-68"]) {
    if (!batDefIds.has(id)) fail(`battery definitions.json missing ${id}`);
  }

  const batSub = await jsonAt(`/modules/${batterySlug}/substances-recycled-content.json`);
  const annexIItems = (batSub?.items ?? []).filter((it) => it.part === "annex-i");
  expectCount("battery Annex I substances", annexIItems.length, 4);
  const batSubText = JSON.stringify(batSub);
  if (!/hexavalent chromium/i.test(batSubText)) fail("battery substances missing hexavalent chromium");
  if (!batSubText.includes("32026R1738")) fail("battery substances missing 32026R1738");
  if (!batSubText.includes("16 %") || !batSubText.includes("26 %")) {
    fail("battery Art. 8 recycled-content targets missing 16 % / 26 %");
  }

  const batCol = await jsonAt(`/modules/${batterySlug}/collection-recycling.json`);
  const colItems = (batCol?.items ?? []).filter((it) => it.part === "collection");
  const annexXiiB = (batCol?.items ?? []).filter((it) => it.part === "annex-xii-b");
  const annexXiiC = (batCol?.items ?? []).filter((it) => it.part === "annex-xii-c");
  expectCount("battery Art. 59–60 collection targets", colItems.length, 5);
  expectCount("battery Annex XII Part B", annexXiiB.length, 6);
  expectCount("battery Annex XII Part C", annexXiiC.length, 10);

  const batPass = await jsonAt(`/modules/${batterySlug}/battery-passport.json`);
  expectCount("battery Annex XIII items", batPass?.items?.length, 28);
  const batPassText = JSON.stringify(batPass);
  if (!batPassText.includes("2027-02-18") && !/18 February 2027/.test(batPassText)) {
    fail("battery passport missing 18 February 2027");
  }
  if (!batPassText.includes("32024R1781") && !/Art\. 77\(10\)/.test(batPassText)) {
    fail("battery passport missing M1 Art. 77(10)");
  }

  const batConf = await jsonAt(`/modules/${batterySlug}/conformity-operators.json`);
  const confArts = (batConf?.items ?? []).filter((it) => it.part === "conformity");
  const ch6 = (batConf?.items ?? []).filter((it) => it.part === "chapter-vi");
  expectCount("battery Art. 17–20", confArts.length, 4);
  expectCount("battery Chapter VI articles", ch6.length, 9);
  const batScope = await jsonAt(`/modules/${batterySlug}/scope-categories.json`);
  expectCount("battery categories", batScope?.items?.length, 5);
  if (!JSON.stringify(batScope).includes("32026R1770")) fail("battery scope-categories missing 32026R1770");

  const batOver = await jsonAt(`/modules/${batterySlug}/overview.json`);
  const batOverText = JSON.stringify(batOver);
  if (!batOverText.includes("eu-reach-svhc-oel")) fail("battery overview missing REACH cross-reference");
  if (!batOverText.includes("eu-machinery-regulation-2023-1230")) fail("battery overview missing Machinery cross-reference");
  if (!batOverText.includes("eu-cra-2024-2847")) fail("battery overview missing CRA cross-reference");
  for (const celex of ["32024R1781", "32025R1561", "32026R1738", "32026R1770", "32026R2810", "32026R2835"]) {
    if (!batOverText.includes(celex)) fail(`battery overview missing amending act ${celex}`);
  }

  const nis2Slug = "eu-nis2-directive-2022-2555";
  const nis2Mod = catalog.modules?.find((m) => m.slug === nis2Slug);
  if (nis2Mod?.status !== "live") fail("catalog nis2 module is not live", nis2Mod?.status);
  if (nis2Mod?.id !== "eu-nis2-directive-2022-2555") fail("catalog nis2 id", nis2Mod?.id);

  const nis2Tl = await jsonAt(`/modules/${nis2Slug}/timeline.json`);
  expectCount("nis2 timeline.json items", nis2Tl?.items?.length, 28);
  const nis2TlText = JSON.stringify(nis2Tl);
  for (const d of ["2024-10-17", "2024-10-18", "2024-11-07", "2025-01-17", "2025-04-17"]) {
    if (!nis2TlText.includes(d)) fail(`nis2 timeline.json missing ${d}`);
  }
  const nis2Over = await jsonAt(`/modules/${nis2Slug}/overview.json`);
  const nis2OverText = JSON.stringify(nis2Over);
  if (!nis2OverText.includes("relative")) fail("nis2 overview missing relative deadlines");
  const nis2RelHits = (nis2TlText.match(/Art\. 23\(4\)/g) || []).length;
  if (!nis2OverText.includes("14") && nis2RelHits < 1) {
    fail("nis2 missing relative-deadline coverage");
  }
  const nis2HtmlTl = await get(`/modules/${nis2Slug}/timeline`);
  if (nis2HtmlTl.status !== 200) fail("nis2 timeline HTML", nis2HtmlTl.status);
  else {
    const relCount = (nis2HtmlTl.body.match(/Art\. 23\(4\)/g) || []).length;
    if (!nis2HtmlTl.body.includes("32024R2690 Art. 4") && !nis2HtmlTl.body.includes("twice within 6 months")) {
      fail("nis2 timeline HTML missing 14th relative deadline 32024R2690 Art. 4");
    }
    if (relCount < 4) fail("nis2 timeline HTML missing Art. 23 relative deadlines", relCount);
  }

  const nis2Defs = await jsonAt(`/modules/${nis2Slug}/definitions.json`);
  expectCount("nis2 definitions.json items", nis2Defs?.items?.length, 41);
  const nis2DefIds = new Set((nis2Defs?.items ?? []).map((it) => it.id));
  for (const id of ["art-6-1", "art-6-6", "art-6-20", "art-6-21", "art-6-39", "art-6-40", "art-6-41"]) {
    if (!nis2DefIds.has(id)) fail(`nis2 definitions.json missing ${id}`);
  }

  const nis2Ann1 = await jsonAt(`/modules/${nis2Slug}/annex-i-sectors.json`);
  expectCount("nis2 annex-i-sectors.json entity types", nis2Ann1?.items?.length, 53);
  const nis2Ann1Text = JSON.stringify(nis2Ann1);
  if (!nis2Ann1Text.includes("eu-nace-rev-2-1-hs-cn")) fail("nis2 annex I missing NACE link");
  if (!nis2Ann1Text.includes("section C division 21 of NACE Rev. 2")) {
    fail("nis2 annex I missing NACE Rev. 2 division 21");
  }

  const nis2Ann2 = await jsonAt(`/modules/${nis2Slug}/annex-ii-sectors.json`);
  expectCount("nis2 annex-ii-sectors.json entity types", nis2Ann2?.items?.length, 14);
  const nis2Ann2Text = JSON.stringify(nis2Ann2);
  if (!nis2Ann2Text.includes("eu-nace-rev-2-1-hs-cn")) fail("nis2 annex II missing NACE link");
  if (!nis2Ann2Text.includes("eu-reach-svhc-oel")) fail("nis2 annex II missing REACH link");
  for (const div of ["26", "27", "28", "29", "30"]) {
    if (!nis2Ann2Text.includes(`section C division ${div} of NACE Rev. 2`)) {
      fail(`nis2 annex II missing NACE Rev. 2 division ${div}`);
    }
  }

  const nis2Scope = await jsonAt(`/modules/${nis2Slug}/scope-entities.json`);
  const essential = (nis2Scope?.items ?? []).filter((it) => it.part === "essential");
  const important = (nis2Scope?.items ?? []).filter((it) => it.part === "important");
  expectCount("nis2 essential entity classes", essential.length, 7);
  expectCount("nis2 important entity class", important.length, 1);

  const nis2Risk = await jsonAt(`/modules/${nis2Slug}/risk-management-reporting.json`);
  const art21 = (nis2Risk?.items ?? []).filter((it) => it.part === "art-21");
  expectCount("nis2 Art. 21 measures", art21.length, 10);
  const nis2RiskText = JSON.stringify(nis2Risk);
  if (!nis2RiskText.includes("32024R2690")) fail("nis2 risk-management missing 32024R2690");
  if (!nis2RiskText.includes("EUR 500 000") && !nis2RiskText.includes("500 000")) {
    fail("nis2 risk-management missing IR Art. 3 EUR 500 000 threshold");
  }
  if (!/24 hours/.test(nis2RiskText) || !/72 hours/.test(nis2RiskText)) {
    fail("nis2 risk-management missing 24h/72h reporting");
  }

  const nis2Fines = await jsonAt(`/modules/${nis2Slug}/enforcement-fines.json`);
  const nis2FinesText = JSON.stringify(nis2Fines);
  if (!nis2FinesText.includes("EUR 10 000 000") || !nis2FinesText.includes("2 %")) {
    fail("nis2 enforcement missing essential EUR 10 000 000 / 2 %");
  }
  if (!nis2FinesText.includes("EUR 7 000 000") || !nis2FinesText.includes("1,4 %")) {
    fail("nis2 enforcement missing important EUR 7 000 000 / 1,4 %");
  }

  if (!nis2OverText.includes("eu-cra-2024-2847")) fail("nis2 overview missing CRA cross-reference");
  if (!nis2OverText.includes("eu-nace-rev-2-1-hs-cn")) fail("nis2 overview missing NACE cross-reference");
  if (!nis2OverText.includes("eu-reach-svhc-oel")) fail("nis2 overview missing REACH cross-reference");
  if (!nis2OverText.includes("02022L2555-20221227")) fail("nis2 overview missing pinned consolidation");
  if (!nis2OverText.includes("32024R2690")) fail("nis2 overview missing 32024R2690");
  if (!nis2OverText.includes("Art. 3(43)") && !nis2OverText.includes("CRA Art. 3(43)")) {
    fail("nis2 overview missing CRA Art. 3(43) cross-reference");
  }

  const esprSlug = "eu-espr-2024-1781";
  const esprMod = catalog.modules?.find((m) => m.slug === esprSlug);
  if (esprMod?.status !== "live") fail("catalog espr module is not live", esprMod?.status);
  if (esprMod?.id !== "eu-espr-2024-1781") fail("catalog espr id", esprMod?.id);

  const esprTl = await jsonAt(`/modules/${esprSlug}/timeline.json`);
  expectCount("espr timeline.json items", esprTl?.items?.length, 51);
  const esprTlText = JSON.stringify(esprTl);
  for (const d of ["2024-06-13", "2024-07-18", "2026-07-19", "2025-04-16", "2028-12-31", "2027-01-18"]) {
    if (!esprTlText.includes(d)) fail(`espr timeline.json missing ${d}`);
  }
  if (!esprTlText.includes("32026R2810")) fail("espr timeline.json missing unconsolidated 32026R2810");
  if (!esprTlText.includes("31 December 2028") && !esprTlText.includes("2028-12-31")) {
    fail("espr timeline.json missing Art. 79(1)(a)(i) end date 31 December 2028");
  }

  const esprDefs = await jsonAt(`/modules/${esprSlug}/definitions.json`);
  expectCount("espr definitions.json items", esprDefs?.items?.length, 58);
  const esprDefIds = new Set((esprDefs?.items ?? []).map((it) => it.id));
  for (const id of ["art-2-1", "art-2-6", "art-2-27", "art-2-28", "art-2-37", "art-2-58"]) {
    if (!esprDefIds.has(id)) fail(`espr definitions.json missing ${id}`);
  }

  const esprEco = await jsonAt(`/modules/${esprSlug}/ecodesign-parameters.json`);
  const esprAspects = (esprEco?.items ?? []).filter((it) => it.part === "art-5-1");
  const esprAnnI = (esprEco?.items ?? []).filter((it) => it.part === "annex-i");
  expectCount("espr Art. 5(1) product aspects", esprAspects.length, 16);
  expectCount("espr Annex I parameters", esprAnnI.length, 20);

  const esprDpp = await jsonAt(`/modules/${esprSlug}/digital-product-passport.json`);
  const esprDppText = JSON.stringify(esprDpp);
  if (!esprDppText.includes("32026R1778")) fail("espr digital-product-passport missing 32026R1778");
  if (!esprDppText.includes("32026D1736")) fail("espr digital-product-passport missing 32026D1736");
  if (!esprDppText.includes("EN 18216")) fail("espr digital-product-passport missing EN 18216");
  expectCount("espr Annex III data elements", (esprDpp?.items ?? []).filter((it) => it.part === "annex-iii").length, 12);
  expectCount("espr DPP harmonised standards", (esprDpp?.items ?? []).filter((it) => it.part === "harmonised-standard").length, 6);

  const esprUnsold = await jsonAt(`/modules/${esprSlug}/unsold-goods-destruction.json`);
  expectCount("espr Annex VII CN entries", esprUnsold?.items?.length, 10);
  const esprUnsoldText = JSON.stringify(esprUnsold);
  if (!esprUnsoldText.includes("32026R0002")) fail("espr unsold-goods-destruction missing 32026R0002");
  if (!esprUnsoldText.includes("32026R0296")) fail("espr unsold-goods-destruction missing 32026R0296");
  for (const cn of ["4203", "61", "62", "6403"]) {
    if (!esprUnsoldText.includes(cn)) fail(`espr Annex VII missing CN ${cn}`);
  }

  const esprWp = await jsonAt(`/modules/${esprSlug}/working-plan-enforcement.json`);
  const esprWpText = JSON.stringify(esprWp);
  if (!esprWpText.includes("52025DC0187")) fail("espr working-plan-enforcement missing 52025DC0187");
  if (!esprWpText.includes("Article 74") && !esprWpText.includes("Art. 74")) fail("espr working-plan-enforcement missing Article 74");

  const esprOver = await jsonAt(`/modules/${esprSlug}/overview.json`);
  const esprOverText = JSON.stringify(esprOver);
  if (!esprOverText.includes("02024R1781-20240628")) fail("espr overview missing pinned consolidation");
  if (!esprOverText.includes("eu-battery-regulation-2023-1542")) fail("espr overview missing Battery cross-reference");
  if (!esprOverText.includes("eu-reach-svhc-oel")) fail("espr overview missing REACH cross-reference");
  if (!esprOverText.includes("eu-nace-rev-2-1-hs-cn")) fail("espr overview missing NACE/CN cross-reference");
  if (!esprOverText.includes("52025DC0187")) fail("espr overview missing Working Plan 52025DC0187");
  if (!esprOverText.includes("32026R2810")) fail("espr overview missing unconsolidated 32026R2810");

  const esprHtmlDefs = await get(`/modules/${esprSlug}/definitions`);
  if (esprHtmlDefs.status !== 200) fail("espr definitions HTML", esprHtmlDefs.status);
  else {
    if (!hasLink(esprHtmlDefs.body, { rel: "alternate", type: "text/markdown" })) {
      fail("espr definitions HTML missing rel=alternate markdown");
    }
    if (!esprHtmlDefs.body.includes("application/ld+json")) fail("espr definitions HTML missing JSON-LD");
  }

  const m9Slug = "eu-rohs-2011-65-ppwr-2025-40";
  const m9Mod = catalog.modules?.find((m) => m.slug === m9Slug);
  if (m9Mod?.status !== "live") fail("catalog module 9 is not live", m9Mod?.status);
  if (m9Mod?.id !== "eu-rohs-2011-65-ppwr-2025-40") fail("catalog module 9 id", m9Mod?.id);

  const m9Tl = await jsonAt(`/modules/${m9Slug}/timeline.json`);
  expectCount("module 9 timeline.json items", m9Tl?.items?.length, 61);
  const m9TlText = JSON.stringify(m9Tl);
  for (const d of ["2011-07-21", "2026-08-12", "2027-08-13", "2029-01-19", "2029-07-19"]) {
    if (!m9TlText.includes(d)) fail(`module 9 timeline.json missing ${d}`);
  }
  if (!m9TlText.includes("32026L2867")) fail("module 9 timeline.json missing unconsolidated 32026L2867");

  const m9RohsDefs = await jsonAt(`/modules/${m9Slug}/rohs-definitions.json`);
  expectCount("module 9 rohs-definitions.json items", m9RohsDefs?.items?.length, 28);
  const m9RohsDefIds = new Set((m9RohsDefs?.items ?? []).map((it) => it.id));
  for (const id of ["rohs-art-3-1", "rohs-art-3-28"]) {
    if (!m9RohsDefIds.has(id)) fail(`module 9 rohs-definitions.json missing ${id}`);
  }

  const m9PpwrDefs = await jsonAt(`/modules/${m9Slug}/ppwr-definitions.json`);
  expectCount("module 9 ppwr-definitions.json items", m9PpwrDefs?.items?.length, 71);
  const m9PpwrDefIds = new Set((m9PpwrDefs?.items ?? []).map((it) => it.id));
  for (const id of ["ppwr-art-3-1", "ppwr-art-3-71"]) {
    if (!m9PpwrDefIds.has(id)) fail(`module 9 ppwr-definitions.json missing ${id}`);
  }

  const m9Ann1 = await jsonAt(`/modules/${m9Slug}/rohs-scope-categories.json`);
  expectCount("module 9 Annex I categories", m9Ann1?.items?.length, 11);

  const m9Ann2 = await jsonAt(`/modules/${m9Slug}/rohs-annex-ii.json`);
  expectCount("module 9 Annex II substances", m9Ann2?.items?.length, 10);
  if (!JSON.stringify(m9Ann2).includes("Cadmium (0,01 %)")) fail("module 9 Annex II missing cadmium 0,01 %");

  const m9Ann3 = await jsonAt(`/modules/${m9Slug}/rohs-annex-iii.json`);
  expectCount("module 9 Annex III rows", m9Ann3?.items?.length, 122);
  const m9Ann3Sub = (m9Ann3?.items ?? []).filter((it) => it.part === "substantive");
  expectCount("module 9 Annex III substantive", m9Ann3Sub.length, 117);
  if (!JSON.stringify(m9Ann3).includes("Article 5(5)")) fail("module 9 Annex III missing Art. 5(5) caveat");

  const m9Ann4 = await jsonAt(`/modules/${m9Slug}/rohs-annex-iv.json`);
  expectCount("module 9 Annex IV entries", m9Ann4?.items?.length, 54);

  const m9Pfas = await jsonAt(`/modules/${m9Slug}/ppwr-substances.json`);
  const m9PfasText = JSON.stringify(m9Pfas);
  if (!m9PfasText.includes("25 ppb") || !m9PfasText.includes("250 ppb") || !m9PfasText.includes("50 ppm")) {
    fail("module 9 PFAS limits missing 25 ppb / 250 ppb / 50 ppm");
  }
  if (!m9PfasText.includes("100 mg/kg")) fail("module 9 missing heavy metals 100 mg/kg");

  const m9Grades = await jsonAt(`/modules/${m9Slug}/ppwr-recyclability.json`);
  expectCount("module 9 recyclability grades", m9Grades?.items?.length, 6);

  const m9Recycled = await jsonAt(`/modules/${m9Slug}/ppwr-recycled-content-reuse.json`);
  const m9RecycledText = JSON.stringify(m9Recycled);
  if (!m9RecycledText.includes("30 %") || !m9RecycledText.includes("40 %")) {
    fail("module 9 recycled content / reuse targets missing 30 % / 40 %");
  }

  const m9Waste = await jsonAt(`/modules/${m9Slug}/ppwr-labelling-waste.json`);
  const m9WasteText = JSON.stringify(m9Waste);
  if (!m9WasteText.includes("5 %") || !m9WasteText.includes("15 %")) {
    fail("module 9 waste reduction missing 5 % / 15 %");
  }

  const m9Acts = await jsonAt(`/modules/${m9Slug}/ppwr-2026-acts.json`);
  const m9ActsText = JSON.stringify(m9Acts);
  for (const celex of ["32026D0429", "32026D1948", "32026R2859"]) {
    if (!m9ActsText.includes(celex)) fail(`module 9 2026 acts missing ${celex}`);
  }

  const m9Over = await jsonAt(`/modules/${m9Slug}/overview.json`);
  const m9OverText = JSON.stringify(m9Over);
  if (!m9OverText.includes("02011L0065-20260701")) fail("module 9 overview missing pinned consolidation");
  if (!m9OverText.includes("02011L0065-20270813")) fail("module 9 overview missing future consolidation");
  if (!m9OverText.includes("32025L2456")) fail("module 9 overview missing M89 32025L2456");
  if (!m9OverText.includes("32026L2867")) fail("module 9 overview missing M90 32026L2867");
  if (!m9OverText.includes("eu-reach-svhc-oel")) fail("module 9 overview missing REACH cross-reference");
  if (!m9OverText.includes("eu-espr-2024-1781")) fail("module 9 overview missing ESPR cross-reference");
  if (!m9OverText.includes("eu-battery-regulation-2023-1542")) fail("module 9 overview missing Battery cross-reference");

  const m9HtmlDefs = await get(`/modules/${m9Slug}/rohs-definitions`);
  if (m9HtmlDefs.status !== 200) fail("module 9 rohs-definitions HTML", m9HtmlDefs.status);
  else {
    if (!hasLink(m9HtmlDefs.body, { rel: "alternate", type: "text/markdown" })) {
      fail("module 9 rohs-definitions HTML missing rel=alternate markdown");
    }
    if (!m9HtmlDefs.body.includes("application/ld+json")) fail("module 9 rohs-definitions HTML missing JSON-LD");
  }
  const m9HtmlPpwr = await get(`/modules/${m9Slug}/ppwr-definitions`);
  if (m9HtmlPpwr.status !== 200) fail("module 9 ppwr-definitions HTML", m9HtmlPpwr.status);
  else {
    if (!hasLink(m9HtmlPpwr.body, { rel: "alternate", type: "text/markdown" })) {
      fail("module 9 ppwr-definitions HTML missing rel=alternate markdown");
    }
    if (!m9HtmlPpwr.body.includes("application/ld+json")) fail("module 9 ppwr-definitions HTML missing JSON-LD");
  }

  const m10Slug = "eu-data-act-2023-2854";
  const m10Mod = catalog.modules?.find((m) => m.slug === m10Slug);
  if (m10Mod?.status !== "live") fail("catalog module 10 is not live", m10Mod?.status);
  if (m10Mod?.id !== "eu-data-act-2023-2854") fail("catalog module 10 id", m10Mod?.id);

  const m10Tl = await jsonAt(`/modules/${m10Slug}/timeline.json`);
  expectCount("module 10 timeline.json items", m10Tl?.items?.length, 29);
  const m10TlText = JSON.stringify(m10Tl);
  for (const d of ["2024-01-11", "2025-09-12", "2026-09-12", "2027-01-12", "2027-09-12", "2028-09-12"]) {
    if (!m10TlText.includes(d)) fail(`module 10 timeline.json missing ${d}`);
  }

  const m10Defs = await jsonAt(`/modules/${m10Slug}/definitions.json`);
  expectCount("module 10 definitions.json items", m10Defs?.items?.length, 43);
  const m10DefIds = new Set((m10Defs?.items ?? []).map((it) => it.id));
  for (const id of ["art-2-1", "art-2-5", "art-2-13", "art-2-34", "art-2-41", "art-2-43"]) {
    if (!m10DefIds.has(id)) fail(`module 10 definitions.json missing ${id}`);
  }

  const m10Frand = await jsonAt(`/modules/${m10Slug}/frand-unfair-terms.json`);
  const m10FrandItems = m10Frand?.items ?? [];
  expectCount("module 10 Art. 13 blacklist", m10FrandItems.filter((it) => it.part === "blacklist").length, 3);
  expectCount("module 10 Art. 13 greylist", m10FrandItems.filter((it) => it.part === "greylist").length, 7);

  const m10Cloud = await jsonAt(`/modules/${m10Slug}/cloud-switching.json`);
  const m10CloudText = JSON.stringify(m10Cloud);
  if (!m10CloudText.includes("Article 29") && !m10CloudText.includes("Art. 29")) {
    fail("module 10 cloud-switching missing Article 29");
  }
  if (!m10CloudText.toLowerCase().includes("switching")) fail("module 10 cloud-switching missing switching");

  const m10Over = await jsonAt(`/modules/${m10Slug}/overview.json`);
  const m10OverText = JSON.stringify(m10Over);
  if (!m10OverText.includes("32023R2854")) fail("module 10 overview missing pinned CELEX");
  if (!m10OverText.includes("02023R2854-20231222")) fail("module 10 overview missing no-EN consolidation");
  if (!m10OverText.includes("32023R2854R(01)")) fail("module 10 overview missing English corrigendum");
  if (!m10OverText.includes("32026H2394")) fail("module 10 overview missing 32026H2394");
  if (!m10OverText.includes("52025XC05026")) fail("module 10 overview missing 52025XC05026");
  if (!m10OverText.includes("2016/679")) fail("module 10 overview missing GDPR");
  if (!m10OverText.includes("2022/868")) fail("module 10 overview missing DGA");
  if (!m10OverText.includes("96/9/EC")) fail("module 10 overview missing Database Directive");
  if (!m10OverText.includes("eu-ai-act-2024-1689")) fail("module 10 overview missing AI Act cross-reference");

  for (const slug of ["overview", "timeline", "definitions", "iot-data-sharing", "frand-unfair-terms", "b2g-exceptional-need", "cloud-switching", "international-access-interoperability", "enforcement"]) {
    const html = await get(`/modules/${m10Slug}/${slug}`);
    if (html.status !== 200) fail(`module 10 ${slug} HTML`, html.status);
    else {
      if (!hasLink(html.body, { rel: "alternate", type: "text/markdown" })) {
        fail(`module 10 ${slug} HTML missing rel=alternate markdown`);
      }
      if (!html.body.includes("application/ld+json")) fail(`module 10 ${slug} HTML missing JSON-LD`);
    }
    const md = await get(`/modules/${m10Slug}/${slug}.md`);
    if (md.status !== 200) fail(`module 10 ${slug}.md`, md.status);
  }

  if (catalog.modules?.some((m) => m.status === "planned")) {
    fail("catalog still lists planned modules", catalog.modules.filter((m) => m.status === "planned").map((m) => m.slug));
  }

  await checkJsonNotFoundPages();
  await checkSeoAndDiscoverability(catalog);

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

function linkTags(html) {
  return [...(html.matchAll(/<link\b[^>]*>/gi) || [])].map((m) => m[0]);
}

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\b${name}=["']([^"']+)["']`, "i"));
  return m ? m[1] : null;
}

function metaRobots(html) {
  for (const tag of html.matchAll(/<meta\b[^>]*>/gi)) {
    const t = tag[0];
    if ((attr(t, "name") || "").toLowerCase() === "robots") {
      return (attr(t, "content") || "").toLowerCase();
    }
  }
  return "";
}

function extractJsonLd(html) {
  const blocks = [];
  const re = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    const raw = m[1].trim();
    try {
      blocks.push(JSON.parse(raw));
    } catch (err) {
      fail("invalid JSON-LD JSON", `${err.message}: ${raw.slice(0, 180)}`);
      blocks.push(null);
    }
  }
  return blocks.filter(Boolean);
}

function jsonLdNodes(blocks) {
  const nodes = [];
  for (const block of blocks) {
    if (!block || typeof block !== "object") continue;
    nodes.push(block);
    if (Array.isArray(block["@graph"])) nodes.push(...block["@graph"]);
  }
  return nodes;
}

function jsonLdTypes(node) {
  const t = node["@type"];
  if (Array.isArray(t)) return t;
  return t ? [t] : [];
}

function basedOnUrl(node) {
  const v = node.isBasedOn;
  if (typeof v === "string") return v;
  if (v && typeof v === "object") return String(v.url || v["@id"] || "");
  return "";
}

function hasLink(html, { rel, type, href, hrefIncludes }) {
  return linkTags(html).some((tag) => {
    if (rel && (attr(tag, "rel") || "").toLowerCase() !== rel.toLowerCase()) return false;
    if (type && (attr(tag, "type") || "").toLowerCase() !== type.toLowerCase()) return false;
    const linkHref = attr(tag, "href") || "";
    if (href && linkHref !== href) return false;
    if (hrefIncludes && !linkHref.includes(hrefIncludes)) return false;
    return true;
  });
}

const inspectionSources = {
  "nl-crane": "https://www.nlarbeidsinspectie.nl/onderwerpen/warenwet/hijskranen",
  "de-crane": "https://www.gesetze-im-internet.de/betrsichv_2015/anhang_3.html",
  "nl-electrical": "https://www.arboportaal.nl/externe-bronnen/wetgeving/arbobesluit-artikel-3.4",
  "de-electrical": "https://publikationen.dguv.de/widgets/pdf/download/article/1052#page=6",
  "nl-fire-protection": "https://iplo.nl/regelgeving/regels-voor-activiteiten/gebruiken-bouwwerk/rijksregels/brandveiligheidsinstallaties/",
  "de-fire-protection": "https://www.gesetze-im-internet.de/arbst_ttv_2004/__4.html",
  "nl-mewp": "https://www.arboportaal.nl/onderwerpen/veiligheid-op-het-werk/arbeidsmiddelen/keuring-van-arbeidsmiddelen",
  "de-mewp": "https://www.gesetze-im-internet.de/betrsichv_2015/__14.html",
  "nl-fall-protection": "https://www.arboportaal.nl/onderwerpen/persoonlijke-beschermingsmiddelen/gebruik-van-persoonlijke-beschermingsmiddelen",
  "de-fall-protection": "https://www.gesetze-im-internet.de/psa-bv/__2.html",

  "nl-lift": "https://zoek.officielebekendmakingen.nl/stb-2016-81.html",
  "de-lift": "https://www.gesetze-im-internet.de/betrsichv_2015/anhang_2.html",
  "nl-forklift": "https://www.arboportaal.nl/onderwerpen/veiligheid-op-het-werk/arbeidsmiddelen/keuring-van-arbeidsmiddelen",
  "de-forklift": "https://publikationen.dguv.de/widgets/pdf/download/article/1123#page=26",
  "nl-air-receiver": "https://zoek.officielebekendmakingen.nl/stcrt-2016-37419.html",
  "de-air-receiver": "https://www.gesetze-im-internet.de/betrsichv_2015/anhang_2.html",
  "nl-work-equipment": "https://www.arboportaal.nl/onderwerpen/veiligheid-op-het-werk/arbeidsmiddelen/keuring-van-arbeidsmiddelen",
  "de-work-equipment": "https://www.gesetze-im-internet.de/betrsichv_2015/__14.html",
};

const registrySources = {
  "nl-rva-scopes": "https://www.rva.nl/alle-geaccrediteerden/",
  "de-dakks-scopes": "https://www.dakks.de/de/akkreditierte-stellen-suche.html",
  "eu-nando-notified-bodies": "https://webgate.ec.europa.eu/es/search-api/rest/search",
  "nl-bbl-bal-eu-crosswalk": "https://repository.officiele-overheidspublicaties.nl",
  "eu-accreditation-ea-rva": "https://european-accreditation.org/ea-members/directory-of-ea-members-and-mla-signatories/",
};

function assertContentJsonLd(path, html, { types, requireBasedOn, requireDateModified, requireCitation }) {
  const nodes = jsonLdNodes(extractJsonLd(html));
  if (!nodes.length) {
    fail(`${path} missing JSON-LD`);
    return;
  }
  const have = new Set(nodes.flatMap(jsonLdTypes));
  for (const t of types) {
    if (!have.has(t)) fail(`${path} JSON-LD missing @type ${t}`, [...have].join(","));
  }
  const primary = nodes.find((n) =>
    jsonLdTypes(n).some((t) => t === "Dataset" || t === "TechArticle"),
  );
  if (requireBasedOn) {
    if (!primary) {
      fail(`${path} JSON-LD missing Dataset/TechArticle for isBasedOn`);
    } else {
      const url = basedOnUrl(primary);
      const [, , moduleSlug, sectionSlug] = path.split("/");
      const expected = moduleSlug === "workplace-inspections"
        ? inspectionSources[sectionSlug]
        : registrySources[moduleSlug];
      if (expected) {
        if (url !== expected) fail(`${path} JSON-LD expected ${expected}`, url);
      } else if (!url.includes("eur-lex.europa.eu") && !url.includes("CELEX")) {
        fail(`${path} JSON-LD isBasedOn missing EUR-Lex/CELEX URL`, url || JSON.stringify(primary.isBasedOn));
      }
    }
  }
  if (requireDateModified) {
    if (!primary || !/^\d{4}-\d{2}-\d{2}$/.test(String(primary.dateModified || ""))) {
      fail(`${path} JSON-LD missing dateModified YYYY-MM-DD`, primary?.dateModified);
    }
  }
  if (requireCitation) {
    const citation = primary?.citation;
    const ok =
      typeof citation === "string"
        ? citation.length > 0
        : Array.isArray(citation) && citation.length > 0;
    if (!ok) fail(`${path} JSON-LD missing citation`);
  }
}

function stripCodeFences(text) {
  return text.replace(/```[\s\S]*?```/g, "");
}

function bareHttpUrls(text) {
  const withoutLinks = stripCodeFences(text).replace(/\[[^\]]*\]\([^)]+\)/g, "");
  return withoutLinks.match(/https?:\/\/[^\s)<>"']+/g) || [];
}

async function checkSeoAndDiscoverability(catalog) {
  const home = await get("/");
  if (!home.body.includes(`v${catalog.version}`)) fail("Homepage version differs from catalog.json");
  assertContentJsonLd("/", home.body, {
    types: ["WebSite", "Dataset"],
    requireBasedOn: false,
    requireDateModified: false,
    requireCitation: false,
  });
  if (!hasLink(home.body, { rel: "alternate", type: "text/plain", hrefIncludes: "/llms.txt" })) {
    fail("/ missing <link rel=\"alternate\" … /llms.txt>");
  }
  console.log("OK JSON-LD + llms.txt discovery", "/");

  const about = await get("/about");
  if (about.status !== 200) fail("/about", about.status);
  if (!hasLink(about.body, { rel: "alternate", type: "text/plain", hrefIncludes: "/llms.txt" })) {
    fail("/about missing llms.txt alternate");
  } else {
    console.log("OK llms.txt discovery", "/about");
  }

  const license = await get("/license");
  if (license.status !== 200) fail("/license", license.status);
  else {
    assertContentJsonLd("/license", license.body, {
      types: ["WebPage", "BreadcrumbList"],
      requireBasedOn: false,
      requireDateModified: false,
      requireCitation: false,
    });
    if (!license.body.includes("https://creativecommons.org/licenses/by/4.0/")) {
      fail("/license HTML missing CC BY 4.0 URL");
    }
    if (!license.body.includes("MIT License")) fail("/license HTML missing MIT License");
    console.log("OK JSON-LD + licences", "/license");
  }

  const live = (catalog.modules || []).filter((m) => m.status === "live");
  const planned = (catalog.modules || []).filter((m) => m.status === "planned");
  if (!live.length) fail("catalog has no live modules");

  for (const m of live) {
    const htmlPath = new URL(m.html).pathname;
    const mdUrl = m.md;
    const page = await get(htmlPath);
    if (page.status !== 200) {
      fail(`${htmlPath} → ${page.status}`);
      continue;
    }
    assertContentJsonLd(htmlPath, page.body, {
      types: ["Dataset", "BreadcrumbList"],
      requireBasedOn: true,
      requireDateModified: true,
      requireCitation: true,
    });
    if (!hasLink(page.body, { rel: "alternate", type: "text/markdown", href: mdUrl })) {
      fail(`${htmlPath} missing markdown alternate ${mdUrl}`);
    }
    if (!hasLink(page.body, { rel: "alternate", type: "text/plain", hrefIncludes: "/llms.txt" })) {
      fail(`${htmlPath} missing llms.txt alternate`);
    }
    console.log("OK JSON-LD + discovery", htmlPath);

    const section = (m.sections || [])[0];
    if (section) {
      const sPath = new URL(section.html).pathname;
      const sPage = await get(sPath);
      if (sPage.status !== 200) fail(`${sPath} → ${sPage.status}`);
      else {
        assertContentJsonLd(sPath, sPage.body, {
          types: ["Dataset", "BreadcrumbList"],
          requireBasedOn: true,
          requireDateModified: true,
          requireCitation: true,
        });
        if (!hasLink(sPage.body, { rel: "alternate", type: "text/markdown", href: section.md })) {
          fail(`${sPath} missing markdown alternate ${section.md}`);
        }
        if (!hasLink(sPage.body, { rel: "alternate", type: "text/plain", hrefIncludes: "/llms.txt" })) {
          fail(`${sPath} missing llms.txt alternate`);
        }
        console.log("OK JSON-LD + discovery", sPath);
      }
    }
  }

  const articlePath = "/modules/eu-machinery-regulation-2023-1230/articles/article-3";
  const articlePage = await get(articlePath);
  if (articlePage.status !== 200) fail(`${articlePath} → ${articlePage.status}`);
  else {
    assertContentJsonLd(articlePath, articlePage.body, {
      types: ["TechArticle", "BreadcrumbList"],
      requireBasedOn: true,
      requireDateModified: true,
      requireCitation: true,
    });
    const mdUrl = `https://techcodex.org${articlePath}.md`;
    if (!hasLink(articlePage.body, { rel: "alternate", type: "text/markdown", href: mdUrl })) {
      fail(`${articlePath} missing markdown alternate ${mdUrl}`);
    }
    if (!hasLink(articlePage.body, { rel: "alternate", type: "text/plain", hrefIncludes: "/llms.txt" })) {
      fail(`${articlePath} missing llms.txt alternate`);
    }
    console.log("OK JSON-LD + discovery", articlePath);
  }

  async function assert404Hygiene(path) {
    const r = await get(path);
    const robots = metaRobots(r.body);
    if (!robots.includes("noindex") || !robots.includes("nofollow")) {
      fail(`${path} robots must be noindex, nofollow`, robots);
    }
    if (hasLink(r.body, { rel: "canonical" })) {
      fail(`${path} must not emit rel=canonical`);
    }
    if (/rel=["']canonical["']/i.test(r.body) && /\/404/.test(r.body)) {
      fail(`${path} must not canonicalize to /404`);
    }
    console.log("OK 404 hygiene", path, r.status, robots);
  }

  await assert404Hygiene("/404");
  await assert404Hygiene("/this-path-is-not-in-the-catalog");

  for (const m of planned) {
    const htmlPath = new URL(m.html).pathname;
    const page = await get(htmlPath);
    if (page.status !== 200) {
      fail(`${htmlPath} → ${page.status}`);
      continue;
    }
    const robots = metaRobots(page.body);
    if (!robots.includes("noindex")) {
      fail(`${htmlPath} planned module must be noindex`, robots);
    }
    console.log("OK planned noindex", htmlPath, robots);
  }

  const sitemap = await get("/sitemap.xml");
  if (sitemap.status !== 200) fail("/sitemap.xml", sitemap.status);
  else {
    const blocks = [...sitemap.body.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
    if (!blocks.length) fail("/sitemap.xml has no <url> entries");
    for (const block of blocks) {
      if (!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(block)) {
        fail("/sitemap.xml entry missing <lastmod> YYYY-MM-DD", block.replace(/\s+/g, " ").trim());
      }
    }
    for (const m of planned) {
      const slug = m.slug;
      if (sitemap.body.includes(`/modules/${slug}`)) {
        fail(`/sitemap.xml must exclude planned module ${slug}`);
      }
    }
    console.log("OK sitemap lastmod + planned exclusion", blocks.length, "urls");
  }

  const openapiRes = await get("/openapi.json");
  if (openapiRes.status !== 200) fail("/openapi.json", openapiRes.status);
  else {
    const spec = JSON.parse(openapiRes.body);
    for (const name of ["Module", "Section"]) {
      const schema = spec.components?.schemas?.[name];
      const props = schema?.properties;
      if (!props || Object.keys(props).length < 2) {
        fail(`/openapi.json components.schemas.${name} is not a full schema`);
      }
    }
    const http = new Set(["get", "put", "post", "delete", "options", "head", "patch", "trace"]);
    for (const [p, item] of Object.entries(spec.paths || {})) {
      for (const [method, op] of Object.entries(item)) {
        if (!http.has(method)) continue;
        if (!op?.description || typeof op.description !== "string" || !op.description.trim()) {
          fail(`/openapi.json ${method.toUpperCase()} ${p} missing description`);
        }
      }
    }
    for (const p of [
      "/modules/{slug}.json",
      "/modules/{slug}/{section}.json",
      "/modules/{slug}/articles/{article}.json",
    ]) {
      const res404 = spec.paths?.[p]?.get?.responses?.["404"];
      const example =
        res404?.content?.["application/json"]?.example ||
        res404?.content?.["application/json"]?.schema?.example;
      if (!res404) fail(`/openapi.json ${p} missing 404 response`);
      else if (!example || example.error !== "Not found" || example.status !== 404) {
        const dumped = JSON.stringify(res404);
        if (!dumped.includes('"error":"Not found"') && !dumped.includes('"error": "Not found"')) {
          fail(`/openapi.json ${p} 404 must document {"error":"Not found","status":404}`);
        }
      }
    }
    if (spec.info?.version !== "0.5.0") fail("openapi.json info.version is not 0.5.0", spec.info?.version);
    console.log("OK openapi.json schemas, descriptions, 404s");
  }

  const llms = await get("/llms.txt");
  if (llms.status !== 200) fail("/llms.txt", llms.status);
  else {
    if (!llms.body.includes("Version: 0.5.0")) fail("/llms.txt missing Version: 0.5.0");
    if (!llms.body.includes("249")) fail("/llms.txt missing 249 full articles");
    if (!llms.body.includes("eu-battery-regulation-2023-1542")) {
      fail("/llms.txt missing Module 6 slug");
    }
    if (!llms.body.includes("eu-nis2-directive-2022-2555")) {
      fail("/llms.txt missing Module 7 slug");
    }
    if (!llms.body.includes("eu-espr-2024-1781")) {
      fail("/llms.txt missing Module 8 slug");
    }
    if (!llms.body.includes("eu-rohs-2011-65-ppwr-2025-40")) {
      fail("/llms.txt missing Module 9 slug");
    }
    if (!llms.body.includes("eu-data-act-2023-2854")) {
      fail("/llms.txt missing Module 10 slug");
    }
    const disclaimerHits = llms.body.split("Do not rely on this site as legal advice").length - 1;
    if (disclaimerHits !== 1) {
      fail("/llms.txt must contain the disclaimer exactly once", disclaimerHits);
    }
    const bare = bareHttpUrls(llms.body);
    if (bare.length) fail("/llms.txt has bare URLs (expected Markdown links)", bare.slice(0, 8).join(" "));
    console.log("OK llms.txt single disclaimer, no bare URLs");
  }

  const llmsFull = await get("/llms-full.txt");
  if (llmsFull.status !== 200) fail("/llms-full.txt", llmsFull.status);
  else {
    const h1 = llmsFull.body.split(/\r?\n/).filter((line) => /^# /.test(line));
    if (h1.length !== 1) {
      fail("/llms-full.txt must have exactly one H1 (`^# `)", h1);
    } else {
      console.log("OK llms-full.txt single H1", h1[0]);
    }
  }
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
