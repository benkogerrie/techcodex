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
