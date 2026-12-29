import test from "node:test";
import assert from "node:assert/strict";
import { overview, perCountry, states } from "../../src/lib/country-progress.js";

const now = Date.parse("2026-12-29T12:00:00Z"), checkedAt = "2026-12-29T07:33:00Z";
const reading = (id, countries) => ({ id, title: id, checkedAt, official: "https://x", entries: countries.map(c => ({ key: c + " 1", country: c, name: "Wallet " + c })) });
const readings = [reading("a", ["ES", "HR"]), reading("b", [])];
const fact = (id, extra) => ({ id, covers: id, result: "published", snapshotAt: checkedAt, checkedAt, maxAgeHours: 48, official: "https://x", ...extra });
const facts = [fact("a"), fact("b")];
const ask = (code, f = facts, at = now, history = []) => perCountry(states(readings, f, at), history, code);

test("listed and absent countries get different answers", () => {
  const es = ask("ES"), cz = ask("CZ");
  assert.deepEqual(es.lists.map(l => l.outcome), ["listed", "no_entry_found"]);
  assert.deepEqual(es.lists[0].entries, [{ name: "Wallet ES" }]);
  assert.equal(cz.lists[0].outcome, "no_entry_found");
  assert.match(cz.lists[0].meaning, /does not show that nothing exists/);
});
test("an old, failed or unknown reading never becomes an answer", () => {
  const cases = [[facts, now + 60 * 3600000], [[fact("a", { lastError: { at: "2026-12-29T09:00:00Z", message: "x" } }), fact("b")], now], [null, now], [[], now],
    [[fact("a", { checkedAt: "2026-12-29T11:00:00Z" }), fact("b")], now]];
  for (const [f, at] of cases) for (const code of ["ES", "CZ"]) {
    const [l] = ask(code, f, at).lists;
    assert.equal(l.outcome, "not_verified");
    assert.equal(l.entries, undefined);
    assert.equal(l.lastKnown.length, code === "ES" ? 1 : 0);
  }
});
test("the overview holds 27 countries and counts only current readings", () => {
  const all = overview(states(readings, facts, now));
  assert.equal(all.countries.length, 27);
  assert.deepEqual(all.lists.map(l => l.countriesListed), [2, 0]);
  assert.equal(all.countries.find(c => c.country === "HR").a, "listed");
  const old = overview(states(readings, facts, now + 60 * 3600000));
  assert.deepEqual(old.lists.map(l => l.countriesListed), [null, null]);
  assert.ok(old.countries.every(c => c.a === "not_verified" && c.b === "not_verified"));
});
test("changes are those of the country, newest first", () => {
  const history = [["ES", 1], ["HR", 2], ["ES", 3]].map(([country, at]) => ({ country, at }));
  assert.deepEqual(ask("ES", facts, now, history).changes.map(h => h.at), [3, 1]);
});
