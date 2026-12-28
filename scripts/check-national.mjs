// Run against a local build, preview or production. Uses only public read routes.
import assert from "node:assert/strict";
import {additional} from "../src/lib/national-sources.mjs";
const site=(process.argv[2]||"http://127.0.0.1:4321").replace(/\/$/,"");
let id=0;
async function get(path,params){
  const init=params?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    jsonrpc:"2.0",id:++id,method:"tools/call",params:{name:"search_eu_accreditations",arguments:params},
  })}:{};
  const r=await fetch(site+path,{...init,signal:AbortSignal.timeout(30000)});
  assert.equal(r.status,200,path);
  const data=await r.json();
  if(!params)return data;
  assert.ok(!data.error && !data.result.isError,JSON.stringify(data).slice(0,200));
  return data.result.structuredContent;
}
const call=params=>get("/mcp",params);
const coverage=await get("/accreditations/coverage.json");
const directory=await call({});
assert.equal(coverage.countries.length,27);
assert.equal(coverage.totals.searchable.length,17);
const common=await call({standard:"ISO 6892-1",limit:5});
assert.equal(common.results.length,17);
assert.equal(common.notSearched.length,10);
assert.ok(common.results.every(g=>!g.error));
const negative=await call({countries:additional,standard:"ISO 6892-99999"});
assert.equal(negative.results.length,additional.length);
for(const g of negative.results){
  assert.equal(g.total,0,g.country);
  assert.ok(g.warning && g.lookup?.checkedLive===false);
}
async function check(code){
  const c=coverage.countries.find(c=>c.code===code),s=c.supplemental;
  const meta=directory.countries.find(d=>d.code===code);
  assert.equal(meta.authorityLink,c.authorityLink);
  assert.equal(meta.mode,c.mode);
  assert.equal(c.mode,s.extent==="sample"?"references":"register");
  const source=await get(s.path);
  assert.equal(source.code,code);
  assert.equal(source.records.length,s.registrations);
  assert.equal(source.checkedAt,s.checkedAt);
  const ref=source.records.find(r=>r.rows.length) || source.records[0];
  const query=async filters=>(await call({countries:[code],...filters})).results[0];
  const [yes,no,browse]=await Promise.all([query({registration:ref.reg}),query({registration:"NO-SUCH-REG-999999"}),query({browse:true,limit:1})]);
  assert.equal(browse.total,s.registrations-s.restrictedCount,code);
  assert.equal(browse.browseCount,browse.total,code);
  const notice = source.records.find(r=>r.restricted);
  if(notice){
    const row=(await query({registration:notice.reg})).results[0];
    assert.equal(row.restricted,true);
    assert.equal(row.status,notice.status);
    const ordinary=await query({company:notice.name.slice(0,85)});
    assert.ok(!ordinary.results.some(r=>r.reg===notice.reg));
  }
  assert.equal(browse.nextOffset,browse.total>1?1:null);
  if(browse.nextOffset){
    const second=await query({browse:true,offset:1,limit:1});
    assert.notEqual(second.results[0].reg,browse.results[0].reg);
  }
  assert.ok(yes.scope && yes.warning && yes.lookup.url.startsWith("https://"));
  assert.equal(yes.total,1,code);
  assert.equal(yes.results[0].link,ref.link);
  assert.equal(yes.results[0].reg,ref.reg);
  assert.equal(yes.results[0].evidence,ref.rows.join(" · "));
  assert.equal(no.total,0);
  assert.equal(no.extent,s.extent);
  assert.equal(no.lookup.checkedLive,false);
  if(s.extent==="sample")assert.match(no.warning,/inconclusive/);
  const result=common.results.find(g=>g.country===code);
  if(["FR","IT","ES"].includes(code))assert.ok(result.total>=1);
  for(const entry of result.results) {
    assert.equal(entry.kind,"source_reference");
    assert.equal(entry.referenceMatch,"exact");
    assert.match(entry.evidence,/6892-1\b/);
  }
  console.log(code,s.extent,s.registrations,"records,",s.references,"method references, lookup",ref.reg,"passed");
}
for(let i=0;i<additional.length;i+=3) await Promise.all(additional.slice(i,i+3).map(check));
const pl=await call({countries:["PL"],registration:"AB001",standard:"ISO 6892-1"});
assert.equal(pl.results[0].total,0);
const it=await call({countries:["IT"],standard:"ISO 6892-1:2019"});
assert.ok(it.results[0].results.some(x=>x.reg==="01199"));
assert.ok(!it.results[0].results.some(x=>x.reg==="01224"));
const italianSite=await call({countries:["IT"],registration:"00009"});
assert.equal(new URL(italianSite.results[0].lookup.url).searchParams.get("classification"),"B");
assert.equal(italianSite.results[0].results[0].kind,"register_entry");
const wine=await call({countries:["IT"],category:"Wine"});
assert.ok(wine.results[0].total>0 && wine.results[0].results.every(r=>r.category.includes("Wine")));
const noInference=await call({countries:["IT"],category:"Wine",standard:"ISO 6892-1"});
assert.equal(noInference.results[0].total,0);
const lt=await call({countries:["LT"],category:"Testing laboratory"});
assert.ok(lt.results[0].total>100);
console.log(site,id,"MCP requests passed");
