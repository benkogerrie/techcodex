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
const report=JSON.parse(await readFile(join(dir,"rva-data/changes.json")));
const register=JSON.parse(await readFile("data/rva/register.json"));
assert.equal(docs.length,report.editions);
assert.equal(new Set(docs.filter(d=>d.primary).map(d=>d.reg)).size,report.withAnnex);
assert.equal(docs.length,register.reduce((n,r)=>n+r.scope_pdf_urls.length,0));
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
for (const r of register.filter(r=>!r.scope_pdf_urls.length)) {
  assert.ok((await get({registration:r.registration_number})).error);
}
for (const r of docs.filter(d=>d.primary && d.restricted)) {
  const result=await call("find_accredited_companies",{company:r.name});
  assert.ok(!result.results.some(x=>x.registration.reg===r.reg));
}
const onlyEnglish = docs.find(d=>d.primary && d.lang==="EN");
if (onlyEnglish) {
  assert.ok((await get({registration:onlyEnglish.reg,language:"NL"})).error);
  assert.equal((await get({registration:onlyEnglish.reg})).registration.lang,"EN");
}
const sample=docs.find(d=>d.primary && d.entries>1).reg;
const first=await get({registration:sample,limit:1});
assert.equal(first.nextOffset,1);
assert.ok((await get({registration:sample,offset:first.nextOffset,limit:1})).results.length);
console.log(
  "MCP checked",
  docs.length,
  "editions, withdrawals, restrictions, languages and pagination",
);
