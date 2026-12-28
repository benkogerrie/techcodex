import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyRule } from "../src/lib/verification/rules.js";
import { machineryStandards, versionShowing, LIST_FROM, LIST_REPEALED } from "../src/lib/verification/machinery-standards.js";
import { parseReference } from "../src/lib/verification/references.js";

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
  check("EN ISO/IEC 80079-38:2016/A1:2018", "2026-12-28", "verified");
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

test("an edition cited only with an amendment is not confirmed on its own", () => {
  for (const [bare, whole] of [
    ["EN ISO 11202:2010", "EN ISO 11202:2010/A1:2021"],
    ["EN 60335-1:2012/A13:2017", null], ["EN ISO 4254-1:2015", null], ["EN 62841-1:2015/AC:2015", null],
  ]) {
    const x = check(bare, "2026-12-28", "conditional");
    assert.deepEqual(x.missing, ["amendments applied"]);
    assert.ok(x.publishedWith.some(a => /^A\d/.test(a)));
    if (whole) check(whole, "2026-12-28", "verified");
  }
  // A corrigendum alone does not make the edition conditional, but is named.
  const x = check("EN 14439:2025", "2026-12-28", "verified");
  assert.deepEqual(x.publishedWith, ["AC:2026"]);
  const earlier = check("EN 13155:2020+A1:2025", "2026-05-01", "verified");
  assert.match(earlier.reason, /From 2026-09-07 the entry also names AC:2026/);
});

test("every listed citation is confirmed when repeated in full, and only then", () => {
  let conditional = 0;
  for (const r of machineryStandards) {
    const whole = [r.reference, ...r.publishedWith].join(" with ");
    const x = ask(whole, r.from);
    assert.equal(x.result, "verified", whole + ": " + x.reason);
    assert.equal(x.restricted, r.restrictions.length > 0, whole);
    assert.ok(x.listedUntil >= r.until);
    assert.equal(ask(whole, LIST_REPEALED).result, "insufficient_evidence");
    const amendments = r.publishedWith.map(a => parseReference(a).amendment);
    const alone = machineryStandards.some(o => o.reference === r.reference && o.from <= r.from && o.until > r.from &&
      o.publishedWith.every(a => parseReference(a).amendment.startsWith("AC")));
    const expected = alone ? "verified" : "conditional";
    if (amendments.some(a => a.startsWith("A") && !a.startsWith("AC"))) { conditional++; assert.equal(ask(r.reference, r.from).result, expected, r.reference); }
  }
  assert.ok(conditional > 100);
});

test("evidence shows the row, type and version on the date", () => {
  const ended = check("EN 16590-1:2014", "2025-01-01", "verified");
  assert.equal(ended.evidence[1].celex, "02023D1586-20240916");
  const early = check("EN 1127-2:2014", "2024-01-01", "verified");
  assert.equal(early.type, "A");
  assert.equal(early.evidence[1].citation, "Annex I, Part One");
  assert.match(check("EN ISO 11554:2017", "2024-01-01", "verified").evidence[1].citation, /Part Three, row 259/);
  assert.equal(check("EN 1127-2:2014", "2024-05-15", "verified").type, "B");
  for (const r of machineryStandards) assert.ok(versionShowing(r, r.from));
});

test("spelling variants and printed short forms", () => {
  for (const s of ["EN12100:2010", "ENISO12100:2010"]) check(s, "2026-12-28", s === "EN12100:2010" ? "not_covered" : "verified");
  check("EN ISO 14119/A11:2026", "2026-09-07", "verified");
  check("EN 16590-1", "2026-01-01", "insufficient_evidence");
  check("EN ISO 13849-1:2023 with EN ISO 12100:2010", "2026-12-28", "insufficient_evidence");
});

test("conflicting years in one citation are never resolved", () => {
  for (const s of ["EN ISO 14119 with EN ISO 14119:2013/A11:2026", "EN ISO 11202 with EN ISO 11202:1995/A1:2021",
    "EN 62841-1 with EN 62841-1:2015/AC:2015 with EN 62841-1:2099/A11:2022"]) assert.notEqual(ask(s, "2026-12-28").result, "verified", s);
  check("EN ISO 11202 with EN ISO 11202:2010/A1:2021", "2026-12-28", "verified");
  check("EN ISO 12100/A1:2099", "2026-12-28", "insufficient_evidence");
});

test("rows from (EU) 2026/546 never cite a version without them", () => {
  const added = machineryStandards.filter(r => r.addedBy === "32026D0546");
  assert.equal(added.length, 23);
  for (const r of added) for (const day of ["2026-03-12", "2026-03-13", "2026-05-14", "2026-05-15", "2026-09-07"])
    assert.ok(versionShowing(r, day) >= "02023D1586-20260515", r.reference);
});

test("a corrigendum to an amendment does not count as a missing amendment", () => {
  const whole = "EN 60335-2-40:2003 with " + ["A11:2004", "A12:2005", "A1:2006", "A13:2012", "A2:2009"]
    .map(a => "EN 60335-2-40:2003/" + a).join(" with ");
  assert.ok(check(whole, "2026-08-01", "verified").publishedWith.includes("A13:2012/AC:2013"));
  assert.match(check("EN ISO 4254-1:2015", "2024-06-01", "conditional").reason, /Annexes II and III may still cite/);
});
