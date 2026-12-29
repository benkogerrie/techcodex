// Pairs: subjects that TechCodex covers must not be called unknown, and the reverse.
import assert from "node:assert/strict";
import { test } from "node:test";
import { mainTerms, summarise } from "../src/lib/search-match.js";
import { loadMcpHandler } from "./mcp-bundle.mjs";

const { handleMcpRequest } = await loadMcpHandler();
async function search(query, extra = {}) {
  const r = await handleMcpRequest(new Request("https://techcodex.org/mcp", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "search_codex", arguments: { query, ...extra } } }) }));
  return (await r.json()).result.structuredContent;
}

test("subjects outside the data are marked few_words or none", async () => {
  assert.notEqual((await search("0.1% SVHC article complex product component")).match.level, "all_words");
  for (const q of ["spare parts availability smartphones", "tyre noise limits", "drone registration", "pizza recipe"]) {
    const { match, hits } = await search(q);
    assert.ok(["few_words", "none"].includes(match.level), `${q}: ${match.level}`);
    assert.match(match.note, /No match is not a finding that no rule exists/);
    if (hits.length) assert.ok(hits.every(h => h.missingTerms.length), q);
  }
});

test("subjects inside the data are marked all_words", async () => {
  for (const q of ["battery passport", "what is a high-risk AI system", "NIS2 maximum fine essential entity", "software bill of materials", "CRA article 14", "110-54-3",
    "cloud switching charges 12 January 2027", "reporting obligations products placed on the market before 11 December 2027", "empty space ratio e-commerce packaging"])
    assert.equal((await search(q)).match.level, "all_words", q);
});

test("results name the words that they lack", async () => {
  const { hits } = await search("0.1% SVHC article complex product component");
  assert.ok(hits.every(h => h.missingTerms.includes("complex") || h.missingTerms.includes("component")));
});

test("an answer below the limit is pointed out", () => {
  const terms = mainTerms("empty space packaging"), h = (title, missingTerms) => ({ title, missingTerms, snippet: "", module: { slug: "m" }, html: "u" });
  const m = summarise(terms, [h("A", ["empty", "space"])], [h("B", [])]);
  assert.equal(m.level, "few_words");
  assert.equal(m.lowerResultsWithAllWords[0].title, "B");
});

test("a warning never tells an agent to drop a right result", async () => {
  const { match, hits } = await search("tyre noise limits");
  assert.ok(hits.length);
  assert.match(match.note, /can still be right. Use one only if its text is about your subject/);
});

test("vague questions and unknown filters are named as such", async () => {
  assert.equal((await search("when does it apply")).match.level, "not_assessed");
  assert.match((await search("battery passport", { module: "nope" })).match.note, /No module is called nope/);
  assert.match((await search("GDPR fines")).match.note, /can merely mention the subject/);
});

test("words are compared whole, with simple endings and decimals", () => {
  assert.deepEqual([...mainTerms("Which batteries are placed on the market, 0,1 % or 0.1%?").keys()], ["battery", "plac", "market", "0.1"]);
  assert.equal(mainTerms("article 5").size, 0);
});

test("existing fields stay and higher scores come first", async () => {
  const { hits, count } = await search("self-evolving", { limit: 3 });
  assert.equal(count, 3);
  assert.ok(hits[0].score >= hits[1].score);
  for (const k of ["kind", "title", "snippet", "module", "citation", "officialSource", "html"]) assert.ok(k in hits[0], k);
});
