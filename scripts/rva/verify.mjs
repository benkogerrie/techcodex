// Exercise every edition using the same Pages Function as production.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createDistAssets } from "../assets-fetch.mjs";
import { loadPagesMcp } from "../mcp-bundle.mjs";
const dir = process.argv[2] || "dist";
const env = { ASSETS: createDistAssets(dir) };
const catalog = JSON.parse(await readFile(join(dir, "rva-data/catalog.json")));
const docs = catalog.documents;
assert.equal(docs.length, 1014);
assert.equal(
  new Set(docs.filter((d) => d.primary).map((d) => d.reg)).size,
  808,
);
assert.equal(docs.filter((d) => d.lang === "EN").length, 369);
const { onRequest } = await loadPagesMcp();
async function call(name, args) {
  const request = new Request("https://techcodex.org/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 10,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });
  const reply = await onRequest({ request, env });
  assert.equal(reply.status, 200);
  const rpc = await reply.json();
  assert.ok(!rpc.error, JSON.stringify(rpc.error));
  return rpc.result.structuredContent;
}
const get = (args) => call("get_accreditation_scope", args);
for (const d of docs) {
  const data = await get({
    registration: d.reg,
    language: d.lang,
    limit: 1,
    offset: d.entries - 1,
  });
  assert.equal(data.total, d.entries, d.reg);
  assert.equal(data.registration.sha256, d.sha256);
  assert.ok(data.results[0].link.startsWith(d.url + "#page="));
  assert.equal(data.results[0].page, d.pages, d.reg);
  assert.equal(data.nextOffset, null);
}
for (const registration of [
  "C043",
  "I198",
  "I247",
  "L536",
  "L690",
  "L692",
  "L717",
  "M038",
  "M089",
  "M279",
  "M295",
]) {
  assert.ok((await get({ registration })).error, registration);
}
const onlyEnglish = docs.find((d) => d.primary && d.lang === "EN");
assert.ok((await get({ registration: onlyEnglish.reg, language: "NL" })).error);
assert.equal(
  (await get({ registration: onlyEnglish.reg })).registration.lang,
  "EN",
);
const lab = await get({
  registration: "L106",
  location: "Oosterhout",
  query: "legionella",
});
assert.ok(
  lab.total > 0 && lab.results.every((r) => r.site.includes("Oosterhout")),
);
const first = await get({ registration: "L701", limit: 1 });
assert.equal(first.nextOffset, 1);
assert.ok(
  (await get({ registration: "L701", offset: first.nextOffset, limit: 1 }))
    .results.length,
);
console.log(
  "MCP checked",
  docs.length,
  "editions, 11 withdrawals, languages, location and pagination",
);
