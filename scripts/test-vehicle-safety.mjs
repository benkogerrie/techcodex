import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyRule } from "../src/lib/verification/rules.js";
import { CATEGORIES, DATES, cellOn, findRequirements, requirements } from "../src/lib/verification/vehicle-safety.js";

const ask = (requirement, category, asOf, stage) => verifyRule({ rule: "vehicle-safety", requirement, category, asOf, ...(stage ? { stage } : {}) });
const check = (requirement, category, asOf, expected, stage) => {
  const x = ask(requirement, category, asOf, stage);
  assert.equal(x.result, expected, [requirement, category, asOf, stage, x.reason].join(" "));
  assert.ok(x.claim && x.scope && x.reason && x.evidence.length);
  return x;
};
const before = day => new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);

test("the table is complete", () => {
  const rows = {};
  for (const r of requirements) (rows[r.code[0]] ??= []).push(Number(r.code.slice(1)));
  assert.deepEqual(Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v.length])), { A: 27, B: 13, C: 16, D: 18, E: 11, F: 16 });
  for (const v of Object.values(rows)) assert.deepEqual(v, v.map((_, i) => i + 1));
  for (const r of requirements) for (const s of r.states) for (const p of s.parts)
    for (const c of Object.keys(p.cells)) assert.ok(c in CATEGORIES);
});

test("event data recorder: cars and trucks have different dates", () => {
  check("event data recorder", "M1", "2024-07-06", "contradicted", "registration");
  check("event data recorder", "M1", "2024-07-07", "verified", "registration");
  check("EDR", "N3", "2026-07-07", "contradicted", "registration");
  check("black box", "N3", "2026-01-06", "contradicted", "type-approval");
  check("E5", "N3", "2026-01-07", "verified", "type-approval");
  assert.deepEqual(check("E5", "N3", "2026-01-07", "conditional").missing, ["stage"]);
  check("E5", "N3", "2029-01-07", "verified");
  check("E5", "N3", "2026-01-06", "contradicted");
  assert.match(ask("E5", "N3", "2026-01-07").evidence[1].celex, /32024R2220/);
});

test("the unit codes of both recorder lines stay separate", () => {
  const x = check("E5", "STU", "2026-12-28", "conditional", "registration");
  assert.deepEqual(x.branches.map(b => b.code), ["B", "D"]);
  assert.equal(check("E5", "STU", "2025-12-28", "verified", "registration").branches.length, 1);
});

test("every unconditional dated cell changes on its printed dates", () => {
  let cells = 0;
  for (const r of requirements) for (const category of Object.keys(CATEGORIES)) {
    const { branches } = cellOn(r, category, "2026-12-28");
    if (branches.length !== 1 || !DATES[branches[0].code]) continue;
    cells++;
    const { typeApproval, registration } = DATES[branches[0].code];
    // Rows can be added or filled after the printed date.
    const listed = day => { const b = cellOn(r, category, day).branches; return b.length === 1 && b[0].code === branches[0].code; };
    for (const [stage, day] of [["type-approval", typeApproval], ["registration", registration]]) {
      if (!day) { check(r.code, category, "2026-12-28", "insufficient_evidence", stage); continue; }
      if (listed(day)) check(r.code, category, day, "verified", stage);
      if (before(day) >= "2022-07-06" && (listed(before(day)) || !cellOn(r, category, before(day)).branches.length)) check(r.code, category, before(day), "contradicted", stage);
    }
  }
  assert.ok(cells > 300, String(cells));
});

test("printed conditions split the answer", () => {
  const steering = check("C3", "M1", "2025-06-01", "conditional", "registration");
  assert.deepEqual(steering.branches.map(b => b.registrationFrom), ["2024-07-07", "2026-07-07"]);
  check("C3", "M1", "2026-07-07", "verified", "registration");
  check("C3", "M1", "2024-07-06", "contradicted", "registration");
  assert.deepEqual(check("A20", "M1", "2026-12-28", "conditional").branches.map(b => b.code), ["A", "B", null]);
  assert.deepEqual(check("A20", "N1", "2026-12-28", "conditional").branches.map(b => b.code), ["A", null]);
  check("A25", "N1", "2024-07-06", "conditional", "registration");
  check("A25", "N1", "2024-07-07", "verified", "registration");
  check("C8", "N3", "2026-12-28", "conditional");
  check("E4", "M1", "2026-12-28", "conditional");
  const fitted = check("F12", "M1", "2026-12-28", "conditional");
  assert.match(fitted.evidence[0].notes.join(), /if fitted/);
});

test("earlier wording of a row is used for earlier dates", () => {
  check("A8", "N1", "2022-09-04", "contradicted");
  check("A8", "N1", "2022-09-05", "conditional");
  check("A27", "M1", "2022-09-04", "conditional", "type-approval");
  check("A27", "N1", "2022-09-05", "verified", "type-approval");
  assert.equal(ask("A8", "N1", "2026-12-28").branches[0].registrationFrom, "2022-09-05");
  assert.match(ask("E6", "M1", "2025-08-31").evidence[0].notes[0], /in case of automated vehicles/);
  assert.match(ask("E6", "M1", "2025-09-01").evidence[0].notes[0], /fully automated/);
  assert.match(check("E10", "M1", "2025-08-31", "contradicted").reason, /added to Annex II on 2025-09-01/);
  check("E10", "M1", "2025-09-01", "conditional");
  check("E5", "M1", "2022-07-05", "not_covered");
});

test("names and gaps", () => {
  assert.deepEqual(check("AEB", "M1", "2026-12-28", "conditional").candidates.map(c => c.code), ["B4", "C9"]);
  assert.equal(ask("AEB", "N3", "2026-12-28").requirement.code, "C8");
  assert.equal(ask("tyre pressure monitoring", "N3", "2026-12-28").requirement.code, "C14");
  assert.deepEqual(findRequirements("reversing detection").rows.map(r => r.code), ["B7"]);
  for (const s of ["eCall", "Euro 7", "?", "A99"]) check(s, "M1", "2026-12-28", "not_covered");
  check("B7", "O4", "2026-12-28", "contradicted");
  check("C10", "M1", "2026-12-28", "conditional");
  check("C12", "M1", "2026-12-28", "insufficient_evidence");
});

test("rows that depend on equipment are not required of every vehicle", () => {
  for (const [code, category] of [["A14", "O1"], ["A15", "M1"], ["A16", "M1"], ["A17", "M1"], ["A18", "N3"], ["A19", "M1"], ["F13", "N3"]]) {
    const x = check(code, category, "2026-12-28", "conditional", "registration");
    assert.equal(x.branches[1].applies, "no");
    assert.ok(x.evidence.some(e => e.celex.startsWith("02018R0858")));
  }
  check("A17", "component", "2026-12-28", "verified", "registration");
});

test("limits in the listed acts split the category", () => {
  for (const [code, category] of [["C4", "O1"], ["D10", "O2"], ["D10", "M1"], ["F10", "N1"], ["F10", "O4"], ["C7", "O1"], ["C7", "N3"]])
    check(code, category, "2026-12-28", "conditional", "registration");
  for (const [code, category] of [["C4", "O2"], ["C4", "M1"], ["C7", "M1"], ["D10", "component"]])
    check(code, category, "2026-12-28", "verified", "registration");
});

test("the scope of the crash test regulations splits the category", () => {
  for (const [code, category] of [["A21", "M1"], ["A26", "M1"], ["A26", "N1"], ["A27", "M1"]]) {
    const x = check(code, category, "2026-12-28", "conditional", "registration");
    assert.ok(x.evidence.some(e => e.citation.startsWith("Scope of UN")));
  }
  for (const c of ["O1", "O3", "N3"]) check("ESC", c, "2026-12-28", "conditional", "registration");
  check("ESC", "N1", "2026-12-28", "verified", "registration");
  check("A21", "N1", "2026-12-28", "verified", "registration");
});

test("related products and partial names never decide", () => {
  for (const s of ["alcolock", "alcohol interlock", "reversing camera"]) assert.match(check(s, "M1", "2026-12-28", "conditional").reason, /Article 3/);
  for (const [s, c] of [["airbag", "STU"], ["vehicle", "component"], ["impact", "N2"], ["for", "O1"], ["protection", "O1"], ["speed", "M1"]])
    assert.deepEqual(check(s, c, "2026-12-28", "conditional").missing, ["requirement"]);
});

test("lane departure warning in cars follows note 6 to row C3", () => {
  const x = check("LDWS", "M1", "2024-07-07", "conditional");
  assert.match(x.reason, /note 6 to row C3/);
  check("C2", "M1", "2026-07-06", "conditional", "registration");
  check("C2", "M1", "2026-07-07", "contradicted", "registration");
  check("C2", "O1", "2026-12-28", "contradicted");
});

test("older child seats could be sold until 1 September 2024", () => {
  check("A9", "component", "2024-09-01", "conditional", "registration");
  check("A9", "component", "2024-09-02", "verified", "registration");
  check("A9", "component", "2024-07-06", "contradicted", "registration");
});

test("arguments are checked", () => {
  const good = { rule: "vehicle-safety", requirement: "E5", category: "N3", asOf: "2026-12-28" };
  for (const bad of [{ category: "L3e" }, { category: undefined }, { stage: "sale" }, { law: "ppe" }, { requirement: " " }, { requirement: "x".repeat(121) }, { asOf: "2026-02-30" }])
    assert.throws(() => verifyRule({ ...good, ...bad }));
  assert.throws(() => verifyRule({ rule: "vehicle-safety", category: "N3", asOf: "2026-12-28" }), /Missing requirement/);
  assert.throws(() => verifyRule({ rule: "machinery-application", asOf: "2026-12-28", category: "N3" }), /does not belong/);
});
