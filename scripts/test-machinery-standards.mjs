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

test("the set matches the row numbering of Annex I", () => {
  const part2 = machineryStandards.filter(r => r.row !== "Part One");
  const numbers = part2.map(r => r.row).filter(r => /^\d+$/.test(r)).map(Number);
  assert.deepEqual(numbers, Array.from({ length: 105 }, (_, i) => i + 1));
  assert.deepEqual(part2.map(r => r.row).filter(r => /a$/.test(r)).sort(), ["104a", "26a", "32a", "53a", "66a", "71a", "77a"]);
  assert.equal(machineryStandards.length, 113);
  for (const r of machineryStandards) {
    assert.ok(parseReference(r.reference)?.edition, r.reference);
    assert.ok(r.from >= LIST_FROM && r.from < r.until && r.until <= LIST_REPEALED);
  }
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
  check("EN 474-1:2022", "2026-12-28", "not_covered");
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
