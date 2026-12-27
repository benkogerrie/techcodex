#!/usr/bin/env node
/**
 * Bundle the MCP handler for Node tests / local preview.
 * Mirrors Cloudflare Pages Functions esbuild (platform:neutral, no Node fs).
 */
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = join(ROOT, ".cache");
const HANDLER_OUT = join(CACHE, "mcp-handler.mjs");
const PAGES_OUT = join(CACHE, "pages-mcp.mjs");
const MIDDLEWARE_OUT = join(CACHE, "pages-middleware.mjs");

async function loadEsbuild() {
  try {
    return await import("esbuild");
  } catch {
    const require = createRequire(import.meta.url);
    return require(require.resolve("esbuild", { paths: [ROOT] }));
  }
}

function assertNoNodeFs(code, label) {
  if (/\bfrom\s*["']node:fs["']|\brequire\(\s*["']fs["']|\brequire\(\s*["']node:fs["']/.test(code)) {
    throw new Error(`${label} bundle depends on Node filesystem APIs`);
  }
}

export async function bundleMcp({ pagesFunction = true } = {}) {
  const esbuild = await loadEsbuild();
  mkdirSync(CACHE, { recursive: true });

  await esbuild.build({
    entryPoints: [join(ROOT, "src/lib/mcp/handler.ts")],
    bundle: true,
    format: "esm",
    platform: "neutral",
    target: "es2022",
    outfile: HANDLER_OUT,
    logLevel: "silent",
    legalComments: "none",
  });
  const handlerCode = readFileSync(HANDLER_OUT, "utf8");
  assertNoNodeFs(handlerCode, "handler");

  let pagesBytes = 0;
  let pagesGzipBytes = 0;
  if (pagesFunction) {
    await esbuild.build({
      entryPoints: [join(ROOT, "functions/mcp.ts")],
      bundle: true,
      format: "esm",
      platform: "neutral",
      target: "es2022",
      outfile: PAGES_OUT,
      logLevel: "silent",
      legalComments: "none",
    });
    const pagesCode = readFileSync(PAGES_OUT, "utf8");
    assertNoNodeFs(pagesCode, "Pages Function");
    pagesBytes = pagesCode.length;
    pagesGzipBytes = gzipSync(pagesCode).length;

    await esbuild.build({
      entryPoints: [join(ROOT, "functions/_middleware.ts")],
      bundle: true,
      format: "esm",
      platform: "neutral",
      target: "es2022",
      outfile: MIDDLEWARE_OUT,
      logLevel: "silent",
      legalComments: "none",
    });
    assertNoNodeFs(readFileSync(MIDDLEWARE_OUT, "utf8"), "Pages middleware");
  }

  return {
    handlerOut: HANDLER_OUT,
    pagesOut: PAGES_OUT,
    handlerBytes: handlerCode.length,
    pagesBytes,
    pagesGzipBytes,
  };
}

export async function loadMcpHandler() {
  await bundleMcp({ pagesFunction: true });
  return import(pathToFileURL(HANDLER_OUT).href + `?t=${Date.now()}`);
}

export async function loadPagesMcp() {
  await bundleMcp({ pagesFunction: true });
  return import(pathToFileURL(PAGES_OUT).href + `?t=${Date.now()}`);
}
