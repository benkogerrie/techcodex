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
const [report,review,manifest]=await Promise.all([
  get("/eu-data/link-review.json"),get("/accreditations/review"),get("/dakks-data/catalog.json"),
]);
const sum=rows=>Object.values(rows).reduce((a,b)=>a+b,0);
assert.ok(review.includes("Accreditation link review") && page.includes("/accreditations/review"));
assert.equal(report.baseline.links,18877);
assert.equal(sum(report.counts),report.baseline.links);
assert.equal(Object.values(report.countries).reduce((n,c)=>n+sum(c),0),report.baseline.links);
assert.equal(sum(report.differences.counts),4700);
for(const {baseline,...categories} of Object.values(report.differences.countries))assert.equal(sum(categories),baseline);
const tagged=index.links.filter(r=>r.review);
assert.equal(index.review.attached,tagged.length);
assert.ok(tagged.length>0 && tagged.every(r=>report.legend[r.review]&&!report.legend[r.review].hidden));
for(const d of manifest.catalog.filter(d=>d.withheld))assert.ok(!d.url && !d.pages && d.part===undefined);
const held=manifest.catalog.find(d=>d.reg==="D-IS-11075-21-00" && d.lang==="DE");
if(held?.withheld){
  assert.ok(!index.links.some(r=>r.url.includes("/D-IS-11075-21-00.pdf")));
  const de=await call("DE",held.reg);
  assert.equal(de.total,0);
  assert.ok(de.withheld && de.authorityLink.endsWith(held.reg));
}
const rva=await get("/rva-data/catalog.json");
if(rva.documents.some(d=>d.reg==="L099" && d.sha256==="017a218355c4d6a0d10072c8769d53cb9630b07fb719f6e1de3cf24788bc58c8")){
  const qlip=await call("NL","L099","ANA-1019");
  assert.equal(qlip.total,1);
  assert.ok(qlip.results[0].page===6 && qlip.results[0].evidence.includes("zuigelingenvoeding"));
  assert.equal((await call("NL","L099","ANA-10190")).total,0);
}
const deParent=manifest.catalog.find(d=>d.reg==="D-PL-13347-01-00" && d.lang==="DE");
if(deParent?.sha256==="d1ab41ceeb6e5c3f639d0f49350bb437c74fb9761545839aa85d9ecf0d2d6154"){
  assert.equal(deParent.pages,2);
  assert.ok(!urlSet.has("https://www.dakks.de/files/data/as/pdf/D-PL-13347-01-00.pdf?v=1776070802"));
  for (const suffix of ["00","01","02"]){
    const reg="D-PL-13347-01-"+suffix;
    const doc=manifest.catalog.find(d=>d.reg===reg && d.lang==="DE");
    const result=await call("DE",reg);
    assert.ok(doc.pages && result.total===doc.pages && urlSet.has(doc.url));
    assert.ok(result.results.every(page=>page.link.startsWith(doc.url+"#page=")&&page.documentHash===doc.sha256));
  }
}
const deNotice=manifest.catalog.find(d=>d.status==="T" && d.primary && d.pages);
if(deNotice){
  const restricted=await call("DE",deNotice.reg);
  assert.ok(restricted.results[0].restricted && restricted.status.includes("partially suspended"));
}
const it=await call("IT","00495");
assert.deepEqual(it.results.map(x=>x.siteCode).sort(),["A","C","N"]);
assert.equal(it.lookup.kind,"register");
assert.equal((await call("IT","00495","ISO 6892-1")).total,0);
for(const [cc,reg,host] of [["IT","02310","www.provincia.tn.it"],["FR","1-1828","www.labocea.fr"],
    ["ES","76/LE201","www.gencat.cat"],["SK","S-003","ais.snas.sk"]]){
  const item=await call(cc,reg);
  assert.equal(item.total,1);
  assert.equal(new URL(item.results[0].link).host,host);
  assert.ok(item.results[0].kind==="register_entry" && !item.results[0].evidence);
  assert.equal((await call(cc,reg,"ISO 6892-1")).total,0);
}
const sk=await call("SK","S-023");
assert.ok(sk.results[0].restricted && sk.lookup.url.startsWith("https://ais.snas.sk/"));
const pl=await call("PL","AB 001");
const poland=await get("/eu-data/official-pl.json");
const profiles=index.links.filter(r=>r.country==="PL");
const active=new Map(profiles.map(r=>[r.reg,r]));
assert.equal(active.size,profiles.length);
assert.equal(active.size,poland.records.filter(r=>!r.restricted).length);
const pins=readFileSync("scripts/eu/official/pl.py","utf8");
const limits=JSON.parse(readFileSync("data/eu/review/pl-limits.json","utf8"));
const reviewed=new Map(JSON.parse(readFileSync("data/eu/review/pl-annexes.json","utf8")).map(([id,,,day,hash])=>[id,[day,hash]]));
for(const n of limits) reviewed.set(n.reg,[n.checkedAt,n.sha256]);
assert.equal(poland.records.filter(r=>r.restricted).length,limits.length);
for(const r of poland.records){
  const suffix=r.reg.startsWith("AB")?"badawcze":"wzorcujace";
  const profile="https://bip.pca.gov.pl/wykazy-i-archiwa/akredytacje-aktywne/laboratoria-"+suffix+"/"+encodeURIComponent(r.reg)+",podmiot.html";
  assert.equal(r.link,profile);
  if(r.restricted)assert.ok(!active.has(r.reg) && !r.rows.length);
  else {
    const target=active.get(r.reg);
    assert.ok(target.kind==="profile" && target.url===profile && target.check==="listed");
  }
  assert.equal(r.officialLinks.length,1);
  const [route]=r.officialLinks;
  assert.ok(route.url===profile && route.kind==="profile" && route.check==="listed" && route.note.includes("annex"));
  if(r.rows.length){
    assert.equal(r.evidence,profile);
    assert.equal(route.documentHash,r.documentHash);
    assert.equal(route.documentCheckedAt,poland.checkedAt);
    assert.ok(pins.includes('"'+r.reg+'": ("'+route.documentHash+'", '+route.documentPage+','));
  }else assert.deepEqual([route.documentCheckedAt,route.documentHash],reviewed.get(r.reg));
}
assert.deepEqual(pl.results[0].officialLinks,poland.records.find(r=>r.reg==="AB 001").officialLinks);
for(const reg of ["AB 342","AB 792","AB 1869"]){
  const match=await call("PL",reg,"ISO 6892-1");
  const row=poland.records.find(r=>r.reg===reg);
  assert.ok(match.total===1 && match.lookup.url===row.link && match.results[0].link===row.link);
  assert.deepEqual(match.results[0].officialLinks,row.officialLinks);
}
assert.equal((await call("PL","AB 342","ISO 6892-2")).total,0);
assert.equal((await call("PL","AB 001","ISO 6892-1")).total,0);
assert.equal((await call("LT","LA.01.138","EN 1388-2")).total,1);
assert.equal((await call("LT","LA.01.138","EN 1388-3")).total,0);
assert.equal((await call("DK","04-0300","ISO 6892-1")).total,1);
assert.equal((await call("DK","04-0300","ISO 6892-2")).total,0);
for(const [cc,reg] of [["PL","AB 052"],["CZ","1367"],["LT","LA.01.146"],["SK","S-084"]]){
  const notification=await call(cc,reg,"ISO 6892-1");
  assert.equal(notification.total,0);
  assert.equal(notification.statusNotice?.reg,reg);
  assert.equal(notification.lookup.url,notification.statusNotice.source);
  assert.equal(notification.lookup.kind,"notice");
}
const partial=await call("PL","AB 103");
assert.ok(partial.results[0].restricted && /partial suspension/.test(partial.results[0].status));
assert.ok(partial.results[0].officialLinks.length>0 && !idSet.has("PL|AB 103"));
assert.equal((await call("PL","AB 103","ISO 6892-1")).total,0);
const hu=await call("HU","NAH-1-1035/2022");
assert.ok(hu.results[0].restricted && !hu.results[0].officialLinks?.length);
assert.equal((await call("HU","NAH-1-1035/2022","ISO 6892-1")).total,0);
const swedish=await call("SE","1608","LCK 114");
assert.ok(swedish.results.some(r=>r.evidence.includes("114, mod")));
assert.equal((await call("SE","1608","814")).total,0);
// Only enforce each restriction while it still applies in this snapshot.
for(const [cc,reg,standard] of [["HR","1408","17025"],["LV","I-124","17020"],["LV","S1-256","17065"],["SE","10597","17025"]]){
  const list=(await get("/eu-data/"+cc.toLowerCase()+".json")).list;
  const entry=list.find(x=>x.reg===reg);
  if(!entry || ["Active","Listed"].includes(entry.status))continue;
  const exact=await call(cc,reg);
  assert.ok(exact.results[0].restricted && !exact.results[0].evidence && !exact.results[0].standard);
  assert.ok(!exact.results[0].link.includes("/scope-rows"));
  const absent=await call(cc,reg,standard);
  assert.equal(absent.total,0);
  assert.equal(absent.statusNotice?.status,entry.status);
}
for(const [cc,reg,standard] of [["HR","1022","17025"],["LV","I-132","17020"]]){
  const active=await call(cc,reg,standard);
  assert.ok(active.total===1 && active.results[0].evidence && !active.results[0].restricted);
}
const disputed=await call("HU","NAH-1-1422/2024");
assert.ok(disputed.results[0].status.includes("NAH-1-1422/2022") && !disputed.results[0].officialLinks?.length);
console.log("Reviewed link and edition controls passed",id,"total MCP requests",tagged.length,"baseline checks shown");
