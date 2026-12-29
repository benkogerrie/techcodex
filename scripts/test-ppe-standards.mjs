import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyRule } from "../src/lib/verification/rules.js";
import { LAWS } from "../src/lib/verification/harmonised-standards.js";
import { parseReference } from "../src/lib/verification/references.js";

const ask = (standard, asOf, law) => verifyRule({ rule: "harmonised-standard", standard, asOf, ...(law ? { law } : {}) });
const check = (standard, asOf, expected, law) => {
  const x = ask(standard, asOf, law);
  assert.equal(x.result, expected, standard + " " + asOf + ": " + x.reason);
  assert.ok(x.claim && x.scope && x.reason && x.evidence.length);
  return x;
};
const { records, from: START } = LAWS.ppe;
const cite = r => [r.reference, ...r.publishedWith].join(" with ");
const before = day => new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);

test("the list matches the annexes", () => {
  const on = day => records.filter(r => r.from <= day && (!r.until || r.until > day)).length;
  assert.equal(on("2026-06-16"), 204 + 16);
  assert.equal(on("2023-05-11"), 208);
  for (const r of records) {
    assert.ok(parseReference(r.reference)?.edition, r.reference);
    assert.ok(r.publishedWith.every(a => parseReference(a)?.amendment), r.reference);
    assert.ok(r.from >= START && (!r.until || r.until > r.from) && r.shown[0][0] === r.from);
  }
});

test("safety footwear: three citations with three end dates", () => {
  check("EN ISO 20345:2011", "2024-11-10", "verified");
  // The printed date of withdrawal itself can be read either way.
  assert.match(check("EN ISO 20345:2011", "2024-11-11", "conditional").reason, /printed date of withdrawal/);
  const old = check("EN ISO 20345:2011", "2024-11-12", "contradicted");
  assert.match(old.reason, /Removed from the list on 2024-11-11/);
  check("EN ISO 20345:2022", "2026-04-07", "verified");
  const bare = check("EN ISO 20345:2022", "2026-04-08", "conditional");
  assert.match(bare.reason, /Without the amendment it ended on 2026-04-08/);
  const now = check("EN ISO 20345:2022/A1:2024", "2026-12-28", "verified");
  assert.equal(now.listedUntil, null);
  check("EN ISO 20345:2022/A1:2024", "2024-10-07", "contradicted");
});

test("extensions and retroactive corrections decide the end date", () => {
  for (const s of ["EN 166:2001", "EN 379:2003+A1:2009", "EN 1731:2006"]) {
    check(s, "2025-11-10", "verified");
    check(s, "2025-11-11", "conditional");
    check(s, "2025-11-12", "contradicted");
  }
  check("EN 174:2001", "2024-11-11", "conditional");
  check("EN 174:2001", "2024-11-12", "contradicted");
  assert.equal(check("EN 12941:1998/A1:2003", "2026-12-28", "conditional").listedUntil, "2027-10-08");
  const deferred = check("EN 343:2019", "2026-10-01", "verified");
  assert.equal(deferred.listedUntil, "2028-03-04");
  assert.ok(deferred.evidence.some(e => e.celex === "32026D2505"));
  check("EN 397:2012+A1:2012", "2027-12-15", "verified");
  check("EN 397:2012+A1:2012", "2027-12-16", "conditional");
  check("EN 397:2012+A1:2012", "2027-12-17", "contradicted");
});

test("notices are complete and reported", () => {
  const anchor = check("EN 795:2012", "2026-12-28", "verified");
  assert.equal(anchor.restricted, true);
  assert.match(anchor.evidence.flatMap(e => e.restrictions ?? [])[0], /type A.*type C.*type D.*not considered to be PPE/);
  assert.equal(check("EN 397:2025", "2026-12-28", "verified").restricted, true);
  for (const r of records) assert.ok(r.restrictions.every(t => t === t.trim() && t.length > 40), r.reference);
});

test("every citation follows its own dates", () => {
  for (const r of records) {
    const whole = cite(r);
    assert.equal(ask(whole, r.from).result, "verified", whole);
    assert.equal(ask(whole, r.from).restricted, r.restrictions.length > 0, whole);
    if (r.until) {
      assert.equal(ask(whole, before(r.until)).result, "verified", whole);
      // A later corrigendum opens a new entry, but the edition itself stays listed.
      const goesOn = records.some(o => o !== r && [cite(o), o.reference].includes(whole) && o.publishedWith.filter(a => !r.publishedWith.includes(a)).every(a => a.includes("/AC")) && o.from <= r.until && (!o.until || o.until > r.until));
      if (!goesOn) assert.notEqual(ask(whole, r.until).result, "verified", whole);
    }
    if (r.from === START) assert.equal(ask(whole, before(START)).result, "not_covered");
  }
});

test("a rewritten entry is not reported as an ended edition", () => {
  const x = check("EN ISO 12402-2:2020", "2026-01-01", "verified");
  assert.ok(x.evidence.some(e => e.finding === "This entry was replaced on 2026-06-16. The edition stays listed."));
  const machine = check("EN 15997:2011", "2023-08-02", "verified", "machinery");
  assert.doesNotMatch(machine.reason, /also names/);
  assert.match(check("EN 50365:2023", "2024-10-08", "verified").reason, /From 2025-05-16 the entry also names AC:2024-09/);
});

test("publishedWith can be repeated in its short form", () => {
  check("EN ISO 20345:2022 with A1:2024", "2026-12-28", "verified");
  check("EN ISO/IEC 80079-38:2016 with A1:2018", "2026-12-28", "verified", "machinery");
  check("EN ISO 20345:2022 with A9:2024", "2026-12-28", "insufficient_evidence");
  check("DIN EN 397:2025 with A1:2024", "2026-12-28", "insufficient_evidence");
});

test("the law is found from the number, or requested", () => {
  assert.equal(check("EN ISO 20345:2011", "2024-01-01", "verified").indexedLaw, "ppe");
  assert.equal(check("EN 474-1:2022", "2026-12-28", "verified").indexedLaw, "machinery");
  check("EN 474-1:2022", "2026-12-28", "not_covered", "ppe");
  check("EN 71-1:2014", "2026-12-28", "not_covered");
  check("DIN EN 397:2025", "2026-12-28", "insufficient_evidence");
  check("DIN EN 397:2025", "2026-12-28", "insufficient_evidence", "ppe");
  const numbers = key => new Set(LAWS[key].records.map(r => parseReference(r.reference).family));
  const shared = [...numbers("ppe")].filter(f => numbers("machinery").has(f));
  for (const f of shared) assert.deepEqual(check(f, "2026-12-28", "conditional").missing, ["law"]);
  const alias = verifyRule({ rule: "machinery-standard", standard: "EN 474-1:2022", asOf: "2026-12-28" });
  assert.deepEqual({ ...alias, rule: 0 }, { ...ask("EN 474-1:2022", "2026-12-28", "machinery"), rule: 0 });
  assert.throws(() => ask("EN 397:2025", "2026-12-28", "toys"));
  assert.throws(() => verifyRule({ rule: "machinery-standard", standard: "EN 474-1:2022", asOf: "2026-12-28", law: "ppe" }));
});
