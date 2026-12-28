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
const before = day => new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
const cite = r => [r.reference, ...r.publishedWith].join(" with ");

test("the lists match the annexes", () => {
  const on = (law, day) => LAWS[law].records.filter(r => r.from <= day && (!r.until || r.until > day)).length;
  assert.equal(on("atex", "2022-09-29"), 91 + 9);
  assert.equal(on("pressure", "2025-02-01"), 195 + 7 + 3);
  // 195 rows, 25 replaced or added in 2026 and none removed yet. The ten transitional rows have ended.
  assert.equal(on("pressure", "2026-12-29"), 195 + 15 + 20);
  assert.equal(on("pressure", "2028-04-02"), 195 + 15 + 20 - 7 - 18);
  for (const law of ["atex", "pressure"]) for (const r of LAWS[law].records) {
    assert.ok(parseReference(r.reference)?.edition, r.reference);
    assert.ok(r.publishedWith.every(a => parseReference(a)?.amendment), r.reference);
    assert.ok(r.from >= LAWS[law].from && (!r.until || r.until > r.from));
  }
});

test("explosive atmospheres: a national withdrawal is not the end of the citation", () => {
  assert.equal(check("EN 60079-28:2015", "2026-12-29", "verified").listedUntil, "2028-03-04");
  check("EN 60079-28:2015", "2028-03-03", "verified");
  assert.match(check("EN 60079-28:2015", "2028-03-04", "contradicted").reason, /Removed from the list on 2028-03-04/);
  check("EN IEC 60079-28:2026", "2026-09-03", "contradicted");
  assert.equal(check("EN IEC 60079-28:2026", "2026-09-04", "verified").listedUntil, null);
  // Old and new prefix are one number, so the other edition is named.
  assert.ok(ask("EN 60079-28:2015", "2026-12-29").listedEditions.includes("EN IEC 60079-28:2026"));
  check("EN 60079-28:2026", "2026-12-29", "verified");
});

test("an amendment can be required", () => {
  check("EN IEC 60079-15:2019", "2026-12-29", "conditional");
  check("EN IEC 60079-15:2019/A11:2026", "2026-12-29", "verified");
  check("EN 60079-29-1:2016", "2024-09-16", "verified");
  check("EN 60079-29-1:2016", "2024-09-17", "conditional");
  check("EN 60079-7:2015 with EN IEC 60079-7:2015/A1:2018", "2026-12-29", "verified");
  check("EN ISO 15493:2003 with EN ISO 15493:2003/A1:2017", "2028-04-01", "verified");
  check("EN ISO 15493:2003 with EN ISO 15493:2003/A1:2017", "2028-04-02", "conditional");
});

test("the corrigendum decides how EN 14373 is cited", () => {
  check("EN 14373:2021+A1:2025", "2025-09-12", "verified");
  assert.match(check("EN 14373:2021/A1:2025", "2026-12-29", "insufficient_evidence").reason, /corrigendum/);
  check("EN 14373:2021", "2027-03-11", "verified");
  check("EN 14373:2021", "2027-03-12", "contradicted");
});

test("pressure equipment: transitional rows and deferred deletions", () => {
  check("EN 13445-2:2021", "2026-07-30", "verified");
  check("EN 13445-2:2021", "2026-07-31", "contradicted");
  check("EN 13445-5:2021", "2027-07-12", "verified");
  check("EN 13445-5:2021", "2027-07-13", "contradicted");
  assert.equal(check("EN 13445-3:2021", "2026-12-29", "verified").listedUntil, null);
  check("EN 13445-3:2021+A1:2025", "2026-12-29", "insufficient_evidence");
  assert.equal(check("EN 12953-6:2024", "2026-12-29", "verified").restricted, true);
  check("EN 13445-3:2021", "2025-01-31", "not_covered");
});

test("every end date is exclusive", () => {
  let n = 0;
  for (const law of ["atex", "pressure"]) for (const r of LAWS[law].records) {
    if (!r.until) continue;
    n++;
    check(cite(r), before(r.until), "verified", law);
    const next = ask(cite(r), r.until, law);
    // The edition can go on with a further amendment.
    assert.ok(["contradicted", "conditional"].includes(next.result), cite(r) + " " + next.reason);
  }
  assert.equal(n, 55);
});

test("a number under several laws shows each answer", () => {
  const numbers = law => new Set(LAWS[law].records.map(r => parseReference(r.reference).family));
  const shared = [...numbers("atex")].filter(f => numbers("machinery").has(f));
  assert.ok(shared.length > 5);
  const x = check("EN 1127-1:2019", "2026-12-29", "conditional");
  assert.deepEqual(x.byLaw.map(l => l.law).sort(), ["atex", "machinery"]);
  assert.ok(ask("EN 1127-1", "2026-12-29").byLaw.every(l => l.listedEditions.length));
  assert.ok(ask("EN 13852-3:2021", "2026-12-29").byLaw.find(l => l.law === "atex").evidence.some(e => e.restrictions));
  for (const l of x.byLaw) assert.equal(l.result, ask("EN 1127-1:2019", "2026-12-29", l.law).result);
  assert.equal(verifyRule({ rule: "machinery-standard", standard: "EN 1127-1:2019", asOf: "2026-12-29" }).byLaw, undefined);
});

test("only IEC numbers from 60000 share the EN and EN IEC prefix", () => {
  assert.equal(parseReference("EN IEC 60079-0:2018").family, parseReference("EN 60079-0:2012").family);
  assert.notEqual(parseReference("EN ISO 13849-1:2015").family, parseReference("EN 13849-1:2015").family);
  for (const [law, { records }] of Object.entries(LAWS)) {
    const seen = new Map();
    for (const r of records) {
      const p = parseReference(r.reference), key = p.family + ":" + p.edition;
      const prefix = /^EN (?:IEC )?/.exec(r.reference)[0];
      assert.equal(seen.get(key) ?? prefix, prefix, law + " " + r.reference);
      seen.set(key, prefix);
    }
  }
});
