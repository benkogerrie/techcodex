// Run in-process, or pass a preview/production URL to exercise the same cases there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { loadMcpHandler } from "./mcp-bundle.mjs";

const site = process.argv[2];
const send = site ? fetch : (await loadMcpHandler()).handleMcpRequest;
let id = 0;
async function call(name, args) {
  const request = new Request(new URL("/mcp", site || "https://techcodex.org"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method: "tools/call", params: { name, arguments: args } }),
    signal: AbortSignal.timeout(30000),
  });
  const response = await send(request);
  assert.equal(response.status, 200);
  const { result, error } = await response.json();
  assert.ok(!error && !result.isError, name);
  return result.structuredContent;
}

test("high-risk AI application dates point to Article 113 with both branches and the exception", async () => {
  for (const [query, limit] of [["when do high-risk AI obligations apply", 4], ["application date high-risk AI systems", 5]]) {
    const { hits } = await call("search_codex", { query, limit });
    const hit = hits.find(h => h.kind === "article" && h.citation === "Article 113");
    assert.ok(hit, query);
    assert.equal(hit.module.slug, "eu-ai-act-2024-1689");
    assert.match(hit.snippet, /exception of Article 6\(5\)/);
    assert.match(hit.snippet, /2 December 2027.*Annex III.*2 August 2028.*Annex I\b/);
  }
});

test("classification and explicit module filters retain priority", async () => {
  const general = await call("search_codex", { query: "high-risk AI systems", limit: 1 });
  assert.match(general.hits[0].title, /Annex III|Classification rules/);
  const filtered = await call("search_codex", { query: "application date high-risk AI systems", module: "eu-reach-svhc-oel" });
  assert.ok(filtered.hits.every(h => h.module.slug === "eu-reach-svhc-oel"));
});

test("asbestos pointer explains scope without manufacturing an indexed record", async () => {
  for (const [name, args] of [["search_codex", { query: "asbestos" }], ["lookup_substance", { name: "asbestos" }], ["lookup_substance", { query: "ASBEST" }]]) {
    const output = await call(name, args);
    assert.equal(output.count, 0);
    assert.deepEqual(output.hits, []);
    assert.match(output.coverageGap.message, /Article 8 of Directive 2009\/148\/EC/);
    assert.deepEqual(output.coverageGap.sources.map(s => s.celex), ["32009L0148", "32023L2668"]);
  }
  for (const [name, args] of [["search_codex", { query: "asbestos", module: "eu-ai-act-2024-1689" }], ["lookup_substance", { name: "asbestosis" }]]) {
    assert.equal((await call(name, args)).coverageGap, undefined);
  }
});
