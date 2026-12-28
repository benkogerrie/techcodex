import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { matchLinks } from "../src/lib/link-match.mjs";
const site=(process.argv[2]||"http://localhost:4321").replace(/\/$/,"");
let id=0;
async function get(path,params){
  const init=params?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    jsonrpc:"2.0",id:++id,method:"tools/call",params:{name:"search_eu_accreditations",arguments:params},
  })}:{};
  const r=await fetch(site+path,{...init,signal:AbortSignal.timeout(45000)});
  assert.equal(r.status,200,path);
  if(!params&&!path.endsWith(".json"))return r.text();
  const data=await r.json();
  if(!params)return data;
  assert.ok(!data.error && !data.result.isError);
  const first=data.result.structuredContent.results[0];
  assert.ok(first&&!first.error);
  return first;
}
const call=(country,registration,standard)=>get("/mcp",{countries:[country],registration,standard});
const [index,study,page,comparison]=await Promise.all([
  get("/eu-data/source-links.json"),get("/eu-data/link-comparison.json"),
  get("/accreditations/links"),get("/accreditations/coverage"),
]);
assert.ok(page.includes("Find a source link")&&comparison.includes("link-study"));
assert.equal(study.totals.locations,study.totals.navigationLocations+study.totals.profileLocations);
assert.equal(study.totals.uniqueKeys,study.totals.matchingKeys+study.totals.unmatchedKeys);
assert.equal(Object.keys(study.countries).length,8);
assert.equal(index.authorities.length,27);
assert.deepEqual(index.externalDirectories.map(d=>d.agency),["UKAS","A2LA"]);
const sources=JSON.parse(readFileSync("data/eu/register-comparison.json"));
for(const service of sources.services) for(const code of service.countries)assert.ok(index.authorities.find(x=>x.country===code)?.links>0);
const urlSet=new Set(),idSet=new Set();
for(const link of index.links){
  const u=new URL(link.url);u.hash="";
  assert.ok(!u.username&&!u.password&& (u.protocol==="https:" || link.country==="LT" && u.origin==="http://db.nab.lt"));
  assert.ok(!/(?:scopematch|labcoda|findtestinglabs)\./i.test(u.hostname));
  assert.ok(link.reg&&["listed","opened"].includes(link.check)&&Number.isFinite(Date.parse(link.checkedAt)));
  urlSet.add(u.href);idSet.add(link.country+"|"+link.reg);
}
assert.equal(index.uniqueTargets,urlSet.size);
assert.equal(index.registrations,idSet.size);
assert.ok(!idSet.has("LT|LA.238-01"));
const matches=matchLinks(index.links,"FR","1-7209\nhttps://tools.cofrac.fr/annexes/sect1/1-7209.pdf#page=1\nNO-SUCH-ID");
assert.equal(matches.results.length,2);
assert.deepEqual(matches.missing,["NO-SUCH-ID"]);
const yes=await call("FR","1-7209","ISO 6892-1"), no=await call("FR","1-7209","ISO 6892-2");
assert.equal(yes.total,1);
assert.equal(yes.results[0].revision,"2");
assert.equal(yes.results[0].documentHash.length,64);
assert.equal(no.total,0);
for(const [cc,reg,kind] of [["FR","4-0057","certificate"],["ES","119/LE296","certificate"],["CZ","1001","profile"],["LT","LA.01.112","document"]]){
  const r=(await call(cc,reg)).results[0];
  assert.ok(r.officialLinks.some(l=>l.kind===kind&&urlSet.has(l.url)));
  assert.equal(r.kind,"register_entry");
}
for(const [cc,reg] of [["PL","AP 001"],["DK","05-0026"]]){
  const r=await call(cc,reg);
  assert.equal(r.lookup.url,r.results[0].link);
  assert.ok(urlSet.has(r.lookup.url));
  assert.equal((await call(cc,reg,"ISO 6892-1")).total,0);
}
console.log(site,index.uniqueTargets,"distinct links,",index.registrations,"registrations,",id,"MCP requests passed");
