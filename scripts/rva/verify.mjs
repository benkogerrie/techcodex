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
// Production checks compare both the feed and the MCP history with
// the stored change events, including the original extracted examples.
const history=JSON.parse(await readFile("data/rva/changes.json"));
assert.deepEqual(report.changes,history,"Published RvA events must reproduce the monitor history");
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
const section=await call("get_section",{module:"nl-rva-scopes",section:"changes"});
assert.deepEqual(section.dataset.recent,history.slice(0,50),"MCP must return the original recent events");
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
const edition = (reg,lang,sha256) => docs.some(d => d.reg === reg && d.lang === lang && d.sha256 === sha256);
if (edition("I369","EN","02a59e195abcce89c4e76ee6fe6002c1adb99c972ad587443f757bf942f9f705")) {
  const search = location => get({registration:"I369", language:"EN", location});
  const [hit] = (await search("9723 TV Groningen")).results;
  assert.equal(hit.values.at(-1), "Ro Gr-N");
  assert.equal(hit.page, 2);
  assert.deepEqual(hit.siteEvidence.map(s => [s.code,s.page]), [["Gr-N",1]]);
  assert.equal((await search("3087 BM Groningen")).total, 0);
}
if (edition("K033","NL","fc67651f4df96406bbf0fa0d779f3967ba5a333cf16b714eef1360bcd321fcbb")) {
  const {results} = await get({registration:"K033", language:"NL", limit:12});
  assert.equal(results[0].locationBasis, "registration_city_only");
  assert.equal(results[0].siteEvidence, undefined);
  assert.equal(results[2].siteEvidence[0].code, "KLZ"); // existing single-site address
  assert.match(results[2].site, /Doorndistel/);
  assert.deepEqual(results[11].siteEvidence.map(s => [s.code,s.page,s.mode]),
    [["KLZ",1,undefined],["OS-KLZ",1,"on_site"]]);
}
// Page 3 mentions Hoe in both editions. Only the Dutch key on page 2
// defines Hoe. Never borrow the Dutch mapping to complete the English list.
if (edition("I251","NL","aa4c817e00e179bc681d4c33ba656b7593f792f7c03abd2ec7d42ebcd97e0cc7") &&
    edition("I251","EN","dab4928b6d99427cd9027c4cdb8f191ddda0a54bee1055d38f08952c31855c42")) {
  const firstRows = async language => (await get({registration:"I251",language,limit:8}))
    .results.filter(r => r.kind === "table");
  const [nl, inherited] = await firstRows("NL");
  const [en] = await firstRows("EN");
  assert.equal(nl.values[0], "1");
  assert.equal(en.values[0], "1");
  assert.equal(nl.siteEvidence.find(s => s.code === "Hoe").page, 2);
  assert.equal(inherited.siteEvidence, undefined);
  assert.equal(inherited.locationCell, "merged_continuation");
  assert.equal(en.siteEvidence, undefined);
}
if (docs.some(d => d.reg === "I019" && d.lang === "EN" &&
    d.sha256 === "c01121dcd91f142a843da1a55f8e0af599d8a18df39c5c57d5a40a99ad1a1cb2")) {
  const search = location => call("search_accredited_activities", {
    country: "NL", registration: "I019", language: "EN", standard: "EN 10307", location,
  });
  const found = await search("Beverwijk");
  assert.equal(found.total, 1);
  const [hit] = found.results;
  assert.equal(hit.page, 5);
  assert.equal(hit.values[0], "65");
  assert.equal(hit.locationBasis, "row_site");
  assert.deepEqual(hit.siteEvidence, [
    { code: "Bev", place: "1948 RJ Beverwijk", page: 1, link: hit.registration.url + "#page=1" },
  ]);
  assert.equal((await search("1948 RJ Beverwijk")).total, 1);
  assert.equal((await search("2984 BM Beverwijk")).total, 0);
  assert.equal((await search("Utrecht")).total, 0);
  const byMethod = (standard, query) => get({
    registration: "I019", language: "EN", standard, location: "Beverwijk", query,
  });
  assert.equal((await byMethod("EN ISO 3452-1")).results[0].values[0], "40");
  assert.equal((await byMethod("EN ISO 3452-1", "ultrasonic")).total, 0);
  assert.equal((await byMethod("EN ISO 3452-10")).total, 0);
  assert.equal((await byMethod("EN 13814")).total, 0); // Din only.
}
console.log(
  "MCP checked",
  docs.length,
  "editions, withdrawals, restrictions, languages and pagination",
);
