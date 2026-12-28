import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyRule } from "../src/lib/verification/rules.js";
import { machineryStandards, parseReference, LIST_FROM, LIST_REPEALED } from "../src/lib/verification/machinery-standards.js";

const ask = (standard, asOf) => verifyRule({ rule: "machinery-standard", standard, asOf });
const check = (standard, asOf, expected) => {
  const x = ask(standard, asOf);
  assert.equal(x.result, expected, standard + " " + asOf + ": " + x.reason);
  assert.ok(x.claim && x.scope && x.reason && x.evidence.length >= 2);
  return x;
};

test("the data matches the numbering and size of Annex I", () => {
  const last = machineryStandards.filter(r => r.until === LIST_REPEALED);
  assert.equal(last.length, 912);
  assert.equal(new Set(last.map(r => r.type + r.row)).size, 912);
  const count = type => machineryStandards.filter(r => r.type === type).length;
  assert.deepEqual([count("A"), count("B"), count("C")], [1, 112, 828]);
  for (const r of machineryStandards) {
    assert.ok(parseReference(r.reference)?.edition, r.reference);
    for (const a of r.publishedWith) assert.ok(parseReference(a)?.amendment, a);
    assert.ok(r.from >= LIST_FROM && r.from < r.until && r.until <= LIST_REPEALED);
    assert.ok(r.restrictions.every(t => t.length > 40 && !/[►◄▼]/.test(t)));
  }
});

test("type C standards report restrictions and the day they start", () => {
  const before = check("EN 474-1:2022", "2026-03-12", "verified");
  assert.equal(before.restricted, false);
  assert.match(before.reason, /restriction applies from 2026-03-13/);
  assert.equal(before.listedUntil, LIST_REPEALED);
  const after = check("EN 474-1:2022", "2026-03-13", "verified");
  assert.equal(after.restricted, true);
  assert.ok(after.evidence.some(e => e.restrictions?.[0].includes("4.12.7.2")));
  assert.equal(check("EN 50434:2014", "2026-01-12", "verified").restricted, false);
  assert.equal(check("EN 50434:2014", "2026-01-13", "verified").restricted, true);
  check("EN 15194:2017", "2026-05-14", "verified");
  check("EN 15194:2017", "2026-05-15", "contradicted");
  check("EN ISO 10218-1:2025", "2026-09-06", "contradicted");
  check("EN ISO 10218-1:2025", "2026-09-07", "verified");
  check("EN ISO/IEC 80079-38:2016", "2026-12-28", "verified");
});

test("the repeal ends EN ISO 13849-1:2015 before its scheduled deletion", () => {
  const x = check("EN ISO 13849-1:2015", "2027-01-19", "verified");
  assert.equal(x.listedUntil, "2027-01-20");
  assert.ok(x.evidence.some(e => e.finding.includes("2027-05-15")));
  for (const day of ["2027-01-20", "2027-05-14"]) {
    const y = check("EN ISO 13849-1:2015", day, "insufficient_evidence");
    assert.equal(y.law, "Regulation (EU) 2023/1230");
  }
});

test("additions, deletions and corrected types use exact boundaries", () => {
  check("EN ISO 13849-1:2023", "2024-05-14", "contradicted");
  check("EN ISO 13849-1:2023", "2024-05-15", "verified");
  check("EN 16590-1:2014", "2025-11-14", "verified");
  check("EN 16590-1:2014", "2025-11-15", "contradicted");
  check("EN ISO 13855:2024", "2026-09-06", "contradicted");
  check("EN ISO 13855:2024", "2026-09-07", "verified");
  check("EN ISO 13855:2010", "2026-12-28", "verified");
  for (const s of ["EN 1127-2:2014", "EN ISO 11554:2017"]) check(s, "2023-08-02", "verified");
  check("EN ISO 12100:2010", "2023-08-01", "not_covered");
  assert.equal(check("EN ISO 12100:2010", "2023-08-02", "verified").type, "A");
});

test("amendments are checked separately from the base edition", () => {
  check("EN IEC 62061:2021", "2026-09-06", "verified");
  check("EN IEC 62061:2021/A1:2024", "2026-09-06", "contradicted");
  check("EN IEC 62061:2021/A1:2024", "2026-09-07", "verified");
  check("EN ISO 14119:2025/A11:2026", "2026-09-07", "verified");
  check("EN ISO 13850:2015/A1:2030", "2026-09-07", "insufficient_evidence");
});

test("unknown editions, families and national references stay unresolved", () => {
  const x = check("EN ISO 13849-1", "2026-12-28", "conditional");
  assert.deepEqual(x.listedEditions, ["EN ISO 13849-1:2015", "EN ISO 13849-1:2023"]);
  check("EN ISO 13849-1:2008", "2026-12-28", "insufficient_evidence");
  check("EN 99999:2020", "2026-12-28", "not_covered");
  for (const s of ["ISO 13849-1:2023", "DIN EN ISO 13849-1:2023-12", "NEN-EN-ISO 13849-1:2023", "machine safety"])
    assert.deepEqual(check(s, "2026-12-28", "insufficient_evidence").missing, ["EN reference"]);
  for (const s of ["en iso 13849-1:2023", " EN-ISO 13849-1 : 2023 ", "EN ISO 13849\u20111:2023"]) check(s, "2026-12-28", "verified");
});

test("arguments stay tied to their rule", () => {
  for (const bad of [{ rule: "machinery-standard", asOf: "2026-12-28" },
    { rule: "machinery-standard", asOf: "2026-12-28", standard: "EN ISO 12100:2010", article: "6" },
    { rule: "machinery-standard", asOf: "2026-12-28", standard: "EN ISO 12100:2010", limitedTest: false },
    { rule: "machinery-application", asOf: "2026-12-28", standard: "EN ISO 12100:2010" },
    { rule: "data-act-switching", asOf: "2026-12-28", standard: "EN ISO 12100:2010" }])
    assert.throws(() => verifyRule(bad));
});
