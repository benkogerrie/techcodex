// Run on a preview or live site. Use --all-current for the release check.
import assert from "node:assert/strict";
import { evaluate } from "../src/lib/freshness.js";

const site = process.argv[2] || "http://127.0.0.1:4321";
let calls = 0;
async function request(path, options) {
  const res = await fetch(new URL(path, site), { signal: AbortSignal.timeout(30000), ...options });
  assert.equal(res.status, 200, path);
  return res;
}
async function call(name, args, invalid = false) {
  const id = ++calls;
  const res = await request("/mcp", {
    method:"POST", headers:{ "Content-Type":"application/json" },
    body:JSON.stringify({ jsonrpc:"2.0", id, method:"tools/call", params:{ name, arguments:args } }),
  });
  const doc = await res.json();
  assert.equal(doc.id, id);
  if (invalid) {
    assert.equal(doc.error?.code, -32602);
    return;
  }
  assert.ok(!doc.error && !doc.result.isError, name + " " + JSON.stringify(doc).slice(0,200));
  const result = doc.result.structuredContent;
  assert.deepEqual(result, JSON.parse(doc.result.content[0].text));
  return result;
}
const {sources} = await (await request("/freshness.json")).json();
const live = await call("get_data_freshness", {});
assert.ok(sources.length >= 47);
assert.equal(live.count, sources.length);
assert.equal(new Set(live.sources.map(row => row.id)).size, sources.length);
const result = id => live.sources.find(row => row.id === id);
for (const row of sources) {
  const x = result(row.id);
  assert.equal(x.status === "not_monitored",row.id === "inspection-duties-national",row.id);
  assert.equal(evaluate(row,Date.parse(live.evaluatedAt)).status,x.status,row.id);
  assert.deepEqual(row.comparison,x.comparison,row.id);
}
for (const code of ["FR","IT","LT"]) {
  const x = (await call("get_data_freshness",{country:code})).sources[0];
  assert.deepEqual(x,result(code.toLowerCase()+"-register"));
  if (x.comparison?.method === "independent" && x.status === "current") {
    assert.ok(x.comparison.coverage.registrationsCompared > 0);
    if (x.lastError) assert.ok(x.lastError.at < x.checkedAt);
    if (x.comparison.coverage.retainedRegistrations) assert.match(x.note,/manual/);
  }
}
const candidate = result("reach-candidate-list");
if (candidate.status === "current") {
  assert.equal(candidate.comparison.coverage.identities,253);
  assert.equal(candidate.comparison.coverage.reasonsCompared,253);
  assert.equal(candidate.comparison.publications.length,6);
  assert.equal(candidate.comparison.directEchaTable,"unverified");
}
async function substance(args) {
  const reply=await call("lookup_substance",args);
  const x=reply.freshness.find(s=>s.source===candidate.id);
  assert.equal(x.status,candidate.status);
  if (x.status==="current") assert.equal(x.directEchaTable,"unverified");
  const hit=reply.hits.find(h=>h.kind==="svhc");
  assert.match(hit.record.verification.crossReference.url,/^https:\/\/www\.(fedlex|anmeldestelle)\.admin\.ch\//);
  return hit.record;
}
const bap=await substance({cas:"50-32-8"});
assert.equal(bap.name,"Benzo[def]chrysene (Benzo[a]pyrene)");
assert.equal(bap.inclusionDate,"2016-06-20");
assert.match(bap.verification.warnings.join(" "),/114/);
const dbp=await substance({cas:"84-74-2"});
assert.equal(dbp.inclusionDate,"2008-10-28");
assert.deepEqual(dbp.verification.additionalGrounds.map(x=>x.listUpdate).sort(),["2017-07-07","2024-01-23"]);
assert.ok(dbp.verification.additionalGrounds.every(g=>g.sources.every(s=>s.url.startsWith("https://"))));
assert.match((await substance({cas:"90640-81-6"})).verification.warnings.join(" "),/0\.005%/);
assert.match((await substance({ec:"799-990-1"})).name,/^4-Nonylphenol/);
assert.equal((await substance({cas:"110-54-3"})).inclusionDate,"2026-02-04");
const affected=live.sources.filter(s=>s.status!=="current").map(s=>s.id);
console.log(site,live.evaluatedAt,live.count,"monitored,",affected.length,"need attention",affected,calls,"MCP requests passed");
if (process.argv.includes("--all-current")) assert.deepEqual(affected,[]);
