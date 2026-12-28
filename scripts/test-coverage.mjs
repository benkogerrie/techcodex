import { test } from "node:test";
import assert from "node:assert/strict";
import { additional, readNational, validateSource } from "../src/lib/national-sources.mjs";
import { registerCoverage, registerLinks } from "../src/lib/register-coverage.mjs";

const { countries, comparison, totals } = registerCoverage();
test("Compare register listings without counting directory access as indexing", () => {
  const members = new Set(countries.map(c => c.code));
  assert.equal(countries.length, 27);
  assert.equal(members.size, 27);
  for (const service of comparison.services) {
    assert.equal(service.countries.length, new Set(service.countries).size);
    assert.ok(service.countries.every(c => members.has(c)));
    assert.equal(new URL(service.source).protocol, "https:");
  }
  assert.deepEqual(totals.listed, [...new Set(comparison.services.flatMap(s => s.countries))].sort());
  assert.deepEqual([...totals.overlap, ...totals.gaps].sort(), totals.listed);
  for (const c of countries) {
    assert.equal(new URL(c.eaProfile).protocol, "https:");
    assert.equal(totals.gaps.includes(c.code), ["directory","references"].includes(c.mode) && c.listedBy.length > 0);
    if (totals.gaps.includes(c.code)) assert.equal(new URL(c.authorityLink).protocol, "https:");
    if (c.supplemental) {
      assert.equal(c.snapshot, null);
      assert.equal(totals.selected.includes(c.code), c.supplemental.extent==="sample");
      assert.ok(c.supplemental.registrations > 0);
    }
    else if (c.mode === "directory") assert.equal(c.snapshot, null);
    else {
      assert.ok(c.snapshot.covered <= c.snapshot.registrations);
      assert.ok(c.snapshot.attribution && c.snapshot.detail);
    }
  }
  assert.equal(countries.find(c => c.code === "SE").snapshot.attribution, "Source: Swedac");
});
test("Official links have a single protocol and redirect outdated directory entries to current registers", () => {
  const links = registerLinks({ country_iso2: "CY", ea_mla_scopes: [
    { scope: "Testing", cab_database_url: "http://example.org/a/http://example.org/b" },
    { scope: "Inspection", cab_database_url: "https://example.org/inspection" },
  ] });
  assert.deepEqual(links, [["Inspection", "https://example.org/inspection"]]);
  for (const code of ["LU","LV"]) {
    const authority = countries.find(c => c.code === code);
    const updated = registerLinks({country_iso2: code, ea_mla_scopes: [{scope: "Testing", cab_database_url: "https://example.org/old"}]});
    assert.equal(updated[0][1], authority.authorityLink);
  }
});

test("Every added country has dated source evidence and explicit population limits", () => {
  assert.equal(totals.searchable.length, 17);
  for(const code of additional){
    const data=readNational(code);
    const row=countries.find(c=>c.code===code);
    assert.ok(totals.searchable.includes(code));
    assert.equal(row.supplemental.registrations, data.records.length);
    assert.equal(row.supplemental.references,data.records.flatMap(r=>r.rows).length);
    assert.equal(totals.indexed.includes(code),data.extent!=="sample");
    assert.equal(row.supplemental.checkedAt,data.checkedAt);
    const one=data.records[0];
    assert.throws(()=>validateSource(code,{...data,records:[one,one]}));
    assert.throws(()=>validateSource(code,{...data,records:[{...one,link:"http://example.org/"}]}));
  }
});

import { matchLinks } from "../src/lib/link-match.mjs";
test("Document matching retains the edition and ignores the page number",()=>{
  const rows=[{country:"FR",reg:"1-7209",url:"https://tools.cofrac.fr/annexes/sect1/1-7209.pdf#page=4"}];
  const base=rows[0].url.split("#")[0];
  const result=matchLinks(rows,"FR",[base,base+"#page=1","1-7209","1-72090",base+"?v=1","https://tools.cofrac.fr.example.com/1-7209.pdf"].join("\n"));
  assert.deepEqual(result.results,rows);
  assert.equal(result.total,5);
  assert.equal(result.missing.length,3);
  assert.equal(matchLinks(rows,"IT","1-7209").results.length,0);
  assert.equal(matchLinks(rows,"","javascript:alert(1)").results.length,0);
});
test("A reviewed link cannot be moved to an unrelated holder or arbitrary host",()=>{
  for(const code of ["FR","ES","LT","CZ"]){
    const data=readNational(code),entry=data.records.find(r=>r.officialLinks?.length);
    const first=entry.officialLinks[0];
    const reject=url=>assert.throws(()=>validateSource(code,{...data,records:[{...entry,officialLinks:[{...first,url}]}]}));
    reject("https://invalid.example/certificate.pdf");
    reject(first.url.replace(/:\/\//,"://account@"));
    if(code==="LT")reject("http://db.nab.lt/ais/accreditation/11111111-1111-1111-1111-111111111111");
    if(code==="FR")reject("https://tools.cofrac.fr/annexes/sect4/4-9999.pdf");
  }
});

import { attachAnnexes } from "../src/lib/national-sources.mjs";
import { reviewKey } from "./eu/review.mjs";
import { readFileSync } from "node:fs";

test("Italian site letters separate a holder's locations but cannot duplicate a site",()=>{
  const data=readNational("IT");
  const sites=data.records.filter(r=>r.reg==="00495");
  assert.deepEqual(sites.map(r=>r.siteCode).sort(),["A","C","N"]);
  assert.throws(()=>validateSource("IT",{...data,records:[...sites,{...sites[0],name:"Another site"}]}));
  assert.throws(()=>validateSource("IT",{...data,records:[{...sites[0],siteCode:"AA"}]}));
});

test("An annex check is bound to the dated profile, holder and number",()=>{
  for(const code of ["PL","HU"]){
    const read=path=>JSON.parse(readFileSync("data/eu/"+path+".json","utf8"));
    const data=read("official/"+code.toLowerCase());
    const all=read("review/"+code.toLowerCase()+"-annexes");
    const pin=all.find(([id])=>data.records.some(r=>r.reg===id&&!r.restricted&&!r.rows.length));
    const r=data.records.find(r=>r.reg===pin[0]);
    const attach=(patch={},date=data.checkedAt,entry=pin)=>attachAnnexes({...data,checkedAt:date,records:[{...r,...patch}]},[entry]);
    assert.equal(attach().records[0].officialLinks[0].url,pin[2]);
    for(const patch of [{name:r.name+" changed"},{restricted:true},{reg:"NEW"},{link:r.link+"?new=1"},{rows:["method"]}])
      assert.ok(!attach(patch).records[0].officialLinks?.length);
    assert.ok(!attach({},"2099-01-01T00:00:00Z").records[0].officialLinks?.length);
    const wrong=[...pin];wrong[2]="https://example.org/a.pdf";
    assert.throws(()=>validateSource(code,attach({},data.checkedAt,wrong)));
  }
});

test("Changing an edition, country, number, date or purpose invalidates the review",()=>{
  const base={country:"DE",reg:"D-PL-12345-01-00",url:"https://www.dakks.de/a.pdf?v=1",checkedAt:"2026-12-28T01:00:00Z",kind:"annex"};
  const original=reviewKey(base);
  assert.equal(original,reviewKey({...base,url:base.url+"#page=5"}));
  for (const patch of [{reg:"other"},{country:"FR"},{checkedAt:"2026-12-29T01:00:00Z"},{kind:"profile"},{url:base.url+"2"}])
    assert.notEqual(original,reviewKey({...base,...patch}));
});

import { applyPolishNotices } from "../src/lib/national-sources.mjs";
test("A partial PCA suspension hides method matches and keeps a dated source for the exact ID",()=>{
  const entry=JSON.parse(readFileSync("data/eu/review/pl-limits.json","utf8")).find(n=>n.reg==="AB 103");
  const source=()=>JSON.parse(readFileSync("data/eu/official/pl.json","utf8"));
  const one=()=>{const d=source();d.records=d.records.filter(r=>r.reg===entry.reg);return d;};
  const held=applyPolishNotices(one(),[entry]).records[0];
  assert.ok(held.restricted && !held.rows.length && held.officialLinks[0].url===entry.url);
  assert.match(held.status,/partial suspension/);
  const old=structuredClone(entry);
  old.notices[0].end="2025-01-01";
  assert.throws(()=>applyPolishNotices(source(),[old]));
  assert.throws(()=>applyPolishNotices({...one(),checkedAt:"2099-01-01T00:00:00Z"},[entry]));
  for (const patch of [{name:"New holder"},{link:"https://example.org/AB%20103,podmiot.html"}]){
    const input=one();
    Object.assign(input.records[0],patch);
    assert.throws(()=>applyPolishNotices(input,[entry]));
  }
  const different=one();
  different.records[0].link=different.records[0].link.replace("103","999");
  assert.throws(()=>applyPolishNotices(different,[entry]));
  for(const code of ["CZ","PL","LT","SK"]){
    const data=readNational(code);
    assert.ok(data.notices.length && !data.notices.some(n=>data.records.some(r=>r.reg===n.reg)));
  }
});
