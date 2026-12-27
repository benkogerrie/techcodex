#!/usr/bin/env node
/**
 * Hit every catalogued TechCodex route and assert HTTP 200 plus JSON/Markdown sanity.
 * Usage: node scripts/verify-routes.mjs [baseUrl]
 */

const BASE = (process.argv[2] || "http://127.0.0.1:4321").replace(/\/$/, "");

const STATIC_PATHS = [
  "/",
  "/about",
  "/llms.txt",
  "/llms-full.txt",
  "/catalog.json",
  "/openapi.json",
  "/sitemap.xml",
  "/robots.txt",
];

async function get(path) {
  const url = BASE + path;
  const res = await fetch(url, { redirect: "follow" });
  const body = await res.text();
  return { path, url, status: res.status, type: res.headers.get("content-type") || "", body };
}

function fail(msg, extra) {
  console.error("FAIL", msg, extra ?? "");
  process.exitCode = 1;
}

async function main() {
  const catalogRes = await get("/catalog.json");
  if (catalogRes.status !== 200) {
    fail("catalog.json", catalogRes.status);
    return;
  }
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

  const unique = [...new Set(paths)];
  console.log(`Checking ${unique.length} routes on ${BASE}`);

  for (const path of unique) {
    const r = await get(path);
    if (r.status !== 200) {
      fail(`${path} → ${r.status}`);
      continue;
    }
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
    console.log("OK", r.status, path, r.type.split(";")[0]);
  }

  if (process.exitCode) {
    console.error("Verification failed.");
    process.exit(process.exitCode);
  }
  console.log("All routes returned HTTP 200 with expected payload type.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
