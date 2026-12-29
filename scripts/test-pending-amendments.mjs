import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACTS, PENDING, NOTE, articleAmendment, pendingAmendments, pendingMarkdown } from "../src/lib/pending-amendments.js";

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
    assert.match(x.appliesFrom, /^20\d\d-\d\d-\d\d$/);
    assert.ok(x.appliesFrom >= ACTS[p.celex].entryIntoForce && x.provision && x.effect && x.point);
  }
});
test("the values that change soon are named with old and new", () => {
  const battery = pendingAmendments("eu-battery-regulation-2023-1542"), limit = battery.acts[0].changes[0];
  assert.deepEqual([limit.provision, limit.appliesFrom], ["Article 47, first paragraph", "2027-01-18"]);
  assert.match(limit.effect, /from EUR 40 million to EUR 200 million/);
  const espr = pendingAmendments("eu-espr-2024-1781").acts[0].changes[0];
  assert.match(espr.effect, /31 December 2026 becomes 31 December 2028/);
  assert.match(espr.effect, /no rule for the days in between/);
  assert.equal(battery.note, NOTE);
  assert.match(NOTE, /no longer the full law.*Official Journal prevails/);
});
test("only machinery articles that change carry the amendment", () => {
  const slug = "eu-machinery-regulation-2023-1230", all = JSON.parse(read("src/data/machinery/articles.json")).articles.map(a => a.article_number);
  assert.deepEqual(all.filter(n => articleAmendment(slug, n)), ["3", "10", "11", "12", "13", "14", "15", "16", "20", "21", "22", "25"]);
  assert.equal(articleAmendment(slug, "20").amending_act_entry_into_force, "2027-01-18");
  assert.match(articleAmendment(slug, "20").status, /Applies from 2027-01-18/);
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
