import { test } from "node:test";
import assert from "node:assert/strict";
import { registerCoverage } from "../src/lib/register-coverage.mjs";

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
    assert.equal(totals.gaps.includes(c.code), c.mode === "directory" && c.listedBy.length > 0);
    if (totals.gaps.includes(c.code)) assert.equal(new URL(c.authorityLink).protocol, "https:");
    if (c.mode === "directory") assert.equal(c.snapshot, null);
    else {
      assert.ok(c.snapshot.covered <= c.snapshot.registrations);
      assert.ok(c.snapshot.attribution && c.snapshot.detail);
    }
  }
  assert.equal(countries.find(c => c.code === "SE").snapshot.attribution, "Source: Swedac");
});
