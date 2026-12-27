#!/usr/bin/env node
/**
 * Static server for dist/ with UTF-8 Content-Type on .md/.txt/.json/.html.
 * Astro preview infers MIME without charset, which garbles “Höll” in Chromium.
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../dist", import.meta.url));
const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 4321);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const cleaned = decoded.replace(/\\/g, "/");
  if (cleaned.includes("\0") || cleaned.split("/").includes("..")) return null;
  return cleaned;
}

async function resolve(urlPath) {
  const rel = safePath(urlPath);
  if (rel == null) return null;
  const candidates = [];
  if (rel.endsWith("/")) {
    candidates.push(join(ROOT, rel, "index.html"));
  } else {
    candidates.push(join(ROOT, rel));
    if (!extname(rel)) {
      candidates.push(join(ROOT, `${rel}.html`));
      candidates.push(join(ROOT, rel, "index.html"));
    }
  }
  for (const file of candidates) {
    const normalized = normalize(file);
    if (!normalized.startsWith(ROOT)) continue;
    try {
      const info = await stat(normalized);
      if (info.isFile()) return normalized;
    } catch {
      /* try next */
    }
  }
  return null;
}

const server = createServer(async (req, res) => {
  try {
    const file = await resolve(req.url || "/");
    if (!file) {
      const fallback = join(ROOT, "404.html");
      try {
        const body = await readFile(fallback);
        res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        res.end(body);
      } catch {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not found\n");
      }
      return;
    }
    const type = MIME[extname(file)] || "application/octet-stream";
    const body = await readFile(file);
    res.writeHead(200, {
      "Content-Type": type,
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=60",
    });
    res.end(body);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(String(err));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`TechCodex static server http://${HOST}:${PORT}`);
});
