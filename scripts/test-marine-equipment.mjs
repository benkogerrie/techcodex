import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verifyRule } from "../src/lib/verification/rules.js";
import { COVERAGE_FROM, FORMER, SECTIONS, findItems, items, sectionOf, successors } from "../src/lib/verification/marine-equipment.js";

const ask = (item, asOf, row) => verifyRule({ rule: "marine-equipment", item, asOf, ...(row ? { row } : {}) });
const check = (item, asOf, expected, row) => {
  const x = ask(item, asOf, row);
  assert.equal(x.result, expected, [item, row, asOf, x.reason].join(" "));
  assert.ok(x.claim && x.scope && x.reason && x.evidence.length);
  return x;
};
const shift = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);

test("the list is complete and consistent", () => {
  assert.equal(items.length, 240);
  assert.equal(items.reduce((n, i) => n + i.rows.length, 0), 416);
  assert.equal(new Set(items.map(i => i.code)).size, items.length);
  const conventions = JSON.parse(readFileSync("src/data/marine/conventions.json", "utf8"));
  for (const i of items) {
    assert.ok(i.name && SECTIONS[sectionOf(i.code)] && !FORMER[i.code], i.code);
    assert.equal(conventions[i.code].length, i.rows.length, i.code);
    for (const r of i.rows) {
      assert.ok(!r.last === !r.meaning && (!r.first || !r.last || r.first < r.last) && (!r.first || r.first <= COVERAGE_FROM || i.code === "MED/4.23"), i.code);
      if (r.refer) assert.ok(items.some(x => x.code === r.refer), r.refer);
    }
  }
});

test("lifejackets: the older row ended after 10 October 2026", () => {
  assert.equal(check("lifejackets", "2026-10-10", "verified", 1).rows[0].lastPlacingOnBoard, "2026-10-10");
  const x = check("MED/1.4", "2026-10-11", "contradicted", 1);
  assert.match(x.rows[0].placingOnBoard, /stowing/);
  assert.match(check("lifejacket", "2026-10-11", "verified", 2).rows[0].testingStandards, /MSC\.481\(102\)/);
  assert.deepEqual(check("MED/1.4", "2026-10-11", "conditional").missing, ["row"]);
  check("MED/1.4", "2026-10-10", "verified");
  check("MED/1.4", "2026-08-30", "not_covered");
});

test("every printed end date is the last day", () => {
  let n = 0;
  for (const i of items) for (const r of i.rows) {
    if (!r.last || (i.code === "MED/1.20a" && r.n === 3)) continue;
    n++;
    if (r.last >= COVERAGE_FROM) check(i.code, r.last, r.last > "2028-01-01" && /until 1 January 2028/.test(r.note ?? i.note) ? "conditional" : "verified", r.n);
    const next = shift(r.last, 1) >= COVERAGE_FROM ? shift(r.last, 1) : COVERAGE_FROM;
    const spare = /spare parts of existing/.test(r.note ?? i.note);
    const delivered = r.meaning === "iii" && next <= shift(r.last, 900);
    check(i.code, next, spare || delivered ? "conditional" : "contradicted", r.n);
  }
  assert.ok(n > 170, String(n));
});

test("numbers: variants, moved and removed items", () => {
  assert.deepEqual(check("1.17", "2026-12-28", "conditional").candidates.map(c => c.code), ["MED/1.17a", "MED/1.17b", "MED/1.17c"]);
  // MED/4.5 moved to 4.34, which moved to 4.64.
  assert.deepEqual(check("MED/4.5", "2026-12-28", "conditional").candidates.map(c => c.code), ["MED/4.64"]);
  for (const code of ["4.38", "4.26", "4.45"]) assert.deepEqual(check(code, "2026-12-28", "conditional").candidates.map(c => c.code), ["MED/4.64"]);
  // 4.17 moved to 1.40, 1.40 to 4.48, and 4.48 was left blank.
  assert.deepEqual(successors("MED/4.17"), []);
  for (const code of ["MED/4.17", "MED/3.3b", "MED/3.42a"]) check(code, "2026-12-28", "insufficient_evidence");
  check("MED/9/3.8", "2026-12-28", "not_covered");
  check("MED/1.4", "2026-12-28", "insufficient_evidence", 3);
});

test("two doubtful printed dates never decide", () => {
  assert.match(check("MED/4.23", "2026-12-28", "insufficient_evidence", 2).discrepancy, /2025-09-23/);
  check("MED/4.23", "2026-12-28", "conditional");
  check("MED/4.23", "2028-09-23", "verified", 2);
  check("MED/1.20a", "2027-09-04", "verified", 3);
  check("MED/1.20a", "2027-09-05", "insufficient_evidence", 3);
  check("MED/1.20a", "2027-09-05", "insufficient_evidence");
  check("MED/1.20a", "2027-09-05", "contradicted", 2);
});

test("a row that only refers to another item is no requirement", () => {
  assert.equal(check("MED/4.16", "2026-12-28", "conditional", 3).candidates[0].code, "MED/4.68");
  assert.match(check("MED/4.16", "2026-12-28", "verified").reason, /MED\/4\.68 for new certificates/);
});

test("partial names never decide", () => {
  for (const s of ["radar", "extinguishers", "for", "suits", "rescue boats", "gps"]) {
    const x = check(s, "2026-12-28", "conditional");
    assert.deepEqual(x.missing, ["item"]);
  }
  check("anchor", "2026-12-28", "not_covered");
  assert.ok(ask("track control system", "2026-12-28").relatedItems.some(i => i.code === "MED/9/4.20"));
  assert.equal(ask("lifebuoys", "2026-12-28").item.code, "MED/1.1");
  assert.deepEqual(ask("MED/5.1", "2026-12-28", 2).rows[0].sameTestingStandardsAs, [3]);
  assert.equal(findItems("MED-1.4").items[0].code, "MED/1.4");
  assert.equal(findItems("Fire Doors").items[0].code, "MED/3.16");
});

test("delivery to the shipyard before the end date still counts", () => {
  const x = check("MED/5.1", "2026-12-28", "conditional", 3);
  assert.deepEqual(x.missing, ["delivery date to the shipyard"]);
  assert.match(x.reason, /delivered to the shipyard by 2026-10-10/);
  check("MED/5.1", "2029-04-10", "conditional", 3);
  check("MED/5.1", "2029-04-11", "contradicted", 3);
});

test("spare parts for existing installations keep the earlier standards", () => {
  assert.ok(check("MED/3.28", "2026-12-28", "conditional", 1).missing.includes("spare part of an existing installation"));
  check("MED/3.28", "2026-12-28", "verified", 2);
});

test("a certification limit in the item note is not hidden", () => {
  check("MED/5.1", "2028-01-01", "verified", 5);
  assert.match(check("MED/5.1", "2028-01-02", "conditional", 5).missing[0], /certification limit/);
});

test("each row keeps its own name and note", () => {
  assert.match(check("MED/3.49a", "2026-12-28", "verified", 3).claim, /Revision 3/);
  assert.match(ask("MED/3.49a", "2026-12-28", 1).claim, /Revision 1/);
  assert.match(ask("MED/3.55b", "2026-12-28", 2).rows[0].note, /30°/);
  assert.deepEqual(ask("MED/3.55b", "2026-12-28", 2).rows[0].sameTestingStandardsAs, [1]);
  assert.match(ask("MED/5.1", "2026-12-28").sectionNotes[0], /862/);
});

test("arguments are checked", () => {
  const good = { rule: "marine-equipment", item: "MED/1.4", asOf: "2026-12-28" };
  for (const bad of [{ item: " " }, { item: undefined }, { row: 0 }, { row: 1.5 }, { row: "1" }, { row: 10 }, { category: "N3" }]) assert.throws(() => verifyRule({ ...good, ...bad }));
  assert.throws(() => verifyRule({ rule: "marine-equipment", asOf: "2026-12-28" }), /Missing item/);
  assert.throws(() => verifyRule({ rule: "machinery-application", asOf: "2026-12-28", row: 1 }), /does not belong/);
});
