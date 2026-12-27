/**
 * Lightweight env.ASSETS.fetch adapter backed by dist/.
 * Mirrors Cloudflare Pages' ASSETS binding so MCP get_article uses the same
 * static JSON assets in local tests and `node scripts/serve.mjs`.
 */
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const MIME = {
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

function toUrl(input) {
  if (typeof input === "string") return new URL(input, "https://techcodex.org");
  if (input instanceof URL) return input;
  if (input && typeof input === "object" && typeof input.url === "string") {
    return new URL(input.url);
  }
  throw new TypeError("ASSETS.fetch expected a Request, URL, or string");
}

export function createDistAssets(distRoot) {
  const root = normalize(distRoot);
  return {
    async fetch(input) {
      const url = toUrl(input);
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.includes("\0") || pathname.split("/").includes("..")) {
        return new Response("Not found", { status: 404 });
      }
      const candidates = [join(root, pathname)];
      if (!extname(pathname)) {
        candidates.push(join(root, `${pathname}.html`));
        candidates.push(join(root, pathname, "index.html"));
      }
      for (const file of candidates) {
        const normalized = normalize(file);
        if (!normalized.startsWith(root)) continue;
        try {
          const info = await stat(normalized);
          if (!info.isFile()) continue;
          const body = await readFile(normalized);
          const type = MIME[extname(normalized)] || "application/octet-stream";
          return new Response(body, {
            status: 200,
            headers: {
              "Content-Type": type,
              "Cache-Control": "public, max-age=60",
            },
          });
        } catch {
          /* try next */
        }
      }
      return new Response(JSON.stringify({ error: "Not found", status: 404 }) + "\n", {
        status: 404,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    },
  };
}
