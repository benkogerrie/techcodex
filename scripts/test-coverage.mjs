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
