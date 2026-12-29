import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { brief, evaluate } from "../src/lib/freshness.js";
import { newerActs } from "./newer-acts.mjs";
import { ACTS, PENDING, NOTE, articleAmendment, pendingAmendments, pendingFlag, pendingMarkdown, withText } from "../src/lib/pending-amendments.js";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("every act has its publication, its dates and a law in TechCodex", () => {
  for (const [celex, a] of Object.entries(ACTS)) {
    assert.match(celex, /^32026[RL]\d{4}$/);
    assert.ok(a.oj.includes(celex.slice(1, 5) + "/" + celex.slice(6)));
    // The twentieth day following publication.
    assert.equal(new Date(Date.parse(a.published) + 20 * 86400000).toISOString().slice(0, 10), a.entryIntoForce);
    assert.ok(PENDING.some(p => p.celex === celex));
  }
  for (const p of PENDING) for (const x of p.changes) {
    assert.ok(x.provision && x.effect && x.point);
    assert.match(x.appliesFrom, /^20\d\d-\d\d-\d\d$/);
    assert.ok(x.appliesFrom >= ACTS[p.celex].entryIntoForce);
  }
});
test("the values that change soon are named with old and new", () => {
  const battery = pendingAmendments("eu-battery-regulation-2023-1542"), limit = battery.acts[0].changes[0];
  assert.deepEqual([limit.provision, limit.appliesFrom], ["Article 47, first paragraph", "2027-01-18"]);
  assert.match(limit.effect, /from EUR 40 million to EUR 200 million/);
  const espr = pendingAmendments("eu-espr-2024-1781").acts[0].changes[0];
  assert.match(espr.effect, /31 December 2026 becomes 31 December 2028/);
  assert.match(espr.effect, /no rule in its Articles 6 to 8 for 1 to 17 January 2027.*does not mean that all older ecodesign rules lapse/);
  assert.equal(battery.note, NOTE);
  assert.match(NOTE, /no longer the full law.*Official Journal prevails/);
});
test("only machinery articles that change carry the amendment", () => {
  const slug = "eu-machinery-regulation-2023-1230", all = JSON.parse(read("src/data/machinery/articles.json")).articles.map(a => a.article_number);
  assert.deepEqual(all.filter(n => articleAmendment(slug, n)), ["3", "10", "11", "12", "13", "14", "15", "16", "20", "21", "22", "25"]);
  assert.equal(articleAmendment(slug, "20").amending_act_entry_into_force, "2027-01-18");
  assert.match(articleAmendment(slug, "20").status, /Applies from 2027-01-20/);
  assert.match(articleAmendment(slug, "10").amending_act_application, /2029-07-13.*placed on the market.*before 13 July 2029/);
  assert.match(articleAmendment(slug, "10").replacement_text_verbatim, /internet address or machine-readable code/);
  assert.equal(articleAmendment(slug, "10").inserted_text_verbatim, undefined);
  assert.match(articleAmendment(slug, "25").inserted_text_verbatim, /^6\. /);
  assert.equal(articleAmendment("eu-cra-2024-2847", "10"), null);
});
test("a law without a known act says nothing, and the text form holds every change", () => {
  assert.equal(pendingAmendments("eu-cra-2024-2847"), null);
  assert.equal(pendingMarkdown("eu-cra-2024-2847"), "");
  for (const { module, changes } of PENDING) for (const x of changes) assert.ok(pendingMarkdown(module).includes(`| ${x.provision} | ${x.appliesFrom} | ${x.effect} |`));
});
test("the source comparison expects exactly the acts that were read", () => {
  const check = read("scripts/check-sources.mjs"), pins = JSON.parse(read("scripts/pins/m9-sparql.json")).amended_by_32011L0065;
  for (const celex of ["32026R2810", "32026R2835", "32026R2773"]) assert.ok(check.includes(`"${celex}"`));
  assert.equal(pins.expected_rows.length, pins.expected_row_count);
  assert.ok(pins.expected_rows.some(r => r[0] === "32026L2867"));
});

// Read in the Official Journal and compared by a second agent. Change a line here only
// after reading the act again.
const A = "2027-01-18", D = "2029-07-13", N = "2029-01-19", T = "2029-07-19";
const EXPECTED = {
  "32026R2810 Regulation (EU) 2023/1230": [D, D, D, D, D, D, D, D, "2027-01-20", D, D, D, D],
  "32026R2835 Regulation (EU) 2023/1542": [A, A],
  "32026R2810 Regulation (EU) 2023/1542": [D, A, D, D, D, D, D],
  "32026R2810 Regulation (EU) 2024/1781": [A, D, D, D],
  "32026L2867 Directive 2011/65/EU (RoHS)": [T, N, T, T, N],
  "32026R2773 Regulation (EC) No 1907/2006 (REACH)": ["2028-01-19"],
};
const TEXTS = "5c374437ccb6e3e9b35d108a659c67bd29fe228d24d7c54bdf3df0974cd1a941";
test("dates and quoted texts stay as they were read in the Official Journal", () => {
  for (const [key, dates] of Object.entries(EXPECTED)) {
    const p = PENDING.find(p => `${p.celex} ${p.law}` === key);
    assert.deepEqual(p.changes.map(x => x.appliesFrom), dates, key);
  }
  assert.deepEqual(PENDING.filter(p => p.by === "see the act").map(p => [p.celex, p.changes[0].appliesFrom]),
    [["32026R2754", "2027-01-06"], ["32026R2593", "2027-12-16"], ["32026R2530", "2026-12-07"], ["32026R2501", "2026-12-03"], ["32026R2382", "2026-11-23"]]);
  const text = JSON.stringify([ACTS, PENDING.map(p => [p.celex, p.law, p.by, p.unchanged, p.changes.map(x => [x.provision, x.effect, x.point, x.replacement, x.insertion])])]);
  assert.equal(createHash("sha256").update(text).digest("hex"), TEXTS);
});
test("the flag travels with search hits, definitions and the freshness answer, also when the status is current", () => {
  const now = Date.parse("2027-02-01T12:00:00Z");
  const state = id => evaluate({ id, covers: id, result: "unchanged", snapshotAt: "2027-02-01", checkedAt: "2027-02-01T08:00:00Z", maxAgeHours: 72 }, now);
  const battery = brief(state("battery"));
  assert.equal(battery.status, "current");
  assert.deepEqual(battery.pendingAmendments.acts, [{ celex: "32026R2835", firstAppliesFrom: "2027-01-18" }, { celex: "32026R2810", firstAppliesFrom: "2027-01-18" }]);
  for (const id of ["machinery", "espr", "rohs-ppwr", "reach-oel"]) assert.ok(pendingFlag(id)?.acts.length, id);
  assert.equal(brief(state("cra")).pendingAmendments, undefined);
  assert.equal(pendingAmendments("eu-battery-regulation-2023-1542").acts[0].changes[0].text.includes("EUR 200 million"), true);
});
test("the REACH alarm covers the next year and every act after the consolidated text", () => {
  const known = ["32026R2773"], check = read("scripts/check-sources.mjs");
  // The starting point must lie before every act that was reviewed after it.
  const last = check.match(/lastConsolidatedAct: "(\w+)"/)[1], reviewed = check.match(/knownAmendmentsAfterConsolidation: (\[.*?\])/)[1];
  assert.deepEqual(newerActs(JSON.parse(reviewed), last, []), JSON.parse(reviewed));
  assert.deepEqual(newerActs(["32026R1168", "32026R1500", "32026R2773", "32027R0100", "32027L0003", "32013R0126"], "32026R1168", known), ["32026R1500", "32027R0100", "32027L0003"]);
});
test("an amendment recorded with the article keeps its facts and gains the new wording", () => {
  const slug = "eu-machinery-regulation-2023-1230";
  for (const a of JSON.parse(read("src/data/machinery/articles.json")).articles) {
    const own = a.unconsolidated_amendment, both = withText(slug, a.article_number, own), text = articleAmendment(slug, a.article_number);
    assert.equal(!!both, !!text, a.article_number);
    if (!text) continue;
    if (own) for (const key of ["status", "amending_act_entry_into_force", "amending_act_application", "amending_provision"]) assert.equal(both[key], own[key]);
    assert.ok(both.replacement_text_verbatim ?? both.inserted_text_verbatim, a.article_number);
    // Two agents read the dates apart from each other.
    if (own) assert.ok(own.amending_act_application.startsWith(a.article_number === "20" ? "2027-01-18" : text.status.match(/\d{4}-\d\d-\d\d(?=\.$)/)[0]), a.article_number);
  }
  assert.throws(() => withText(slug, "10", { amending_act_celex: "32027R0001" }), /Two amending acts/);
  assert.equal(withText("eu-cra-2024-2847", "13", own13).amending_act_celex, "32025R0327");
});
const own13 = JSON.parse(read("src/data/cra/articles.json")).articles.find(a => a.article_number === "13").unconsolidated_amendment;
