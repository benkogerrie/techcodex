import test from "node:test";
import assert from "node:assert/strict";
import { markdown, overview, perCountry, publicView, states } from "../../src/lib/country-progress.js";
import { countryCode } from "../../src/lib/countries.js";

const now = Date.parse("2026-12-29T12:00:00Z"), checkedAt = "2026-12-29T07:33:00Z", later = { at: "2026-12-29T09:00:00Z", message: "x" };
const v = (version, status, certified = []) => ({ version, status, provider: "P", functions: 23, claimed: ["a", "b"], certified, note: "Done" });
const e = (country, versions, name = "Wallet " + country) => ({ key: country + " 1", country, name, ...(versions && { versions }) });
const reading = (id, entries, extra) => ({ id, title: "List " + id, checkedAt, official: "https://x/" + id, entries, ...extra });
const readings = [reading("a", [e("ES"), e("HR")]), reading("b", [])];
const fact = (id, extra) => ({ id, covers: id, result: "published", snapshotAt: checkedAt, checkedAt, maxAgeHours: 48, official: "https://x", ...extra });
const facts = [fact("a"), fact("b")];
const ask = (code, f = facts, at = now, history = [], r = readings) => perCountry(states(r, f, at), history, code);
const view = (r, history = []) => ({ title: "T", description: "D", check: { tool: "t", mcp: "m", arguments: {} }, disclaimer: "L", json: "j", html: "h", ...publicView(r, history) });

test("listed and absent countries get different answers", () => {
  const es = ask("ES"), cz = ask("CZ");
  assert.deepEqual(es.lists.map(l => l.outcome), ["listed", "no_entry_found"]);
  assert.deepEqual(es.lists[0].entries, [{ name: "Wallet ES" }]);
  assert.equal(cz.lists[0].outcome, "no_entry_found");
  assert.match(cz.lists[0].meaning, /does not show that nothing exists/);
});
test("an old, failed or unknown reading never becomes an answer", () => {
  const cases = [[facts, now + 60 * 3600000], [[fact("a", { lastError: later }), fact("b")], now], [null, now], [[], now],
    [[fact("a", { checkedAt: "2026-12-29T11:00:00Z" }), fact("b")], now]];
  for (const [f, at] of cases) for (const code of ["ES", "CZ"]) {
    const [l] = ask(code, f, at).lists;
    assert.equal(l.outcome, "not_verified");
    assert.equal(l.entries, undefined);
    assert.equal(l.lastKnown.length, code === "ES" ? 1 : 0);
  }
});
test("a suspended, withdrawn or unknown status never counts as a certified wallet", () => {
  const cert = ["a", "b"], r = [reading("a", [e("IT", [v("1", "suspended", cert)]), e("PT", [v("1", "brand-new-word", cert)]), e("DE", [v("1", "withdrawn", cert), v("2", "active", cert)])])];
  const f = [fact("a")], outcome = c => ask(c, f, now, [], r).lists[0].outcome;
  assert.deepEqual(["IT", "PT", "DE", "FR"].map(outcome), ["listed_other_status", "listed_other_status", "listed", "no_entry_found"]);
  const all = overview(states(r, f, now));
  assert.equal(all.lists[0].countriesListed, 1);
  assert.equal(all.countries.find(c => c.country === "IT").a, "listed_other_status");
  const d = view(r), text = markdown(d);
  assert.equal(d.lists[0].countriesListed, 1);
  assert.match(text, /LISTED, STATUS SUSPENDED: Wallet IT \(version 1 \(suspended\)/);
  assert.match(text, /LISTED, STATUS BRAND-NEW-WORD: Wallet PT/);
  assert.doesNotMatch(text + JSON.stringify(d), /not active/i);
  assert.match(text, /version 1 \(withdrawn\).*version 2 \(active\)/);
});
test("the overview holds 27 countries, counts only current readings and names others", () => {
  const all = overview(states(readings, facts, now));
  assert.equal(all.countries.length, 27);
  assert.deepEqual(all.lists.map(l => l.countriesListed), [2, 0]);
  const old = overview(states(readings, facts, now + 60 * 3600000));
  assert.deepEqual(old.lists.map(l => l.countriesListed), [null, null]);
  assert.ok(old.countries.every(c => c.a === "not_verified" && c.b === "not_verified"));
  const r = [reading("a", [e("NO"), e("ES")])];
  assert.deepEqual(overview(states(r, [fact("a")], now)).lists[0].alsoListsOutsideEU, ["NO"]);
  assert.match(markdown(view(r)), /Also lists Norway, outside the EU/);
});
test("the overview names its entries, and only from current readings", () => {
  const all = overview(states(readings, [fact("a"), fact("b", { lastError: later })], now));
  assert.deepEqual(all.entries, { a: { total: 2, shown: [{ country: "ES", name: "Wallet ES" }, { country: "HR", name: "Wallet HR" }] } });
  assert.match(all.more, /country/);
  const many = [reading("a", Array.from({ length: 70 }, (_, i) => e("ES", undefined, "W" + i)))], big = overview(states(many, [fact("a")], now)).entries.a;
  assert.deepEqual([big.total, big.shown.length], [70, 60]);
});
test("the overview shows the statuses of a wallet next to its name", () => {
  const r = [reading("a", [e("ES", [v("1", "active")], "Good"), e("ES", [v("1", "withdrawn"), v("2", "withdrawn")], "Gone"), e("HR", [v("1", "suspended"), v("2", "active")])])];
  assert.deepEqual(overview(states(r, [fact("a")], now)).entries.a.shown.map(x => [x.name, x.statuses]),
    [["Good", ["active"]], ["Gone", ["withdrawn"]], ["Wallet HR", ["suspended", "active"]]]);
});
test("a failure known at build time reaches every country in the static files", () => {
  const d = view([reading("a", [e("ES")], { lastError: later }), reading("b", [], { lastError: { at: "2026-12-28T00:00:00Z", message: "old" } })]), text = markdown(d);
  assert.equal(d.lists[0].countriesListed, null);
  for (const c of d.countries) { assert.equal(c.lists[0].lastAttemptFailed, true); assert.equal(c.lists[0].entries, undefined); assert.ok(c.lists[1].entries); }
  assert.equal(text.match(/List a: NOT VERIFIED, last attempt failed/g).length, 27);
  assert.doesNotMatch(text, /List b: NOT/);
});
test("changes are compact, complete in number and say what changed", () => {
  const big = { claimed: Array(23).fill("function-name"), certified: [] };
  const h = Array.from({ length: 25 }, (_, i) => ({ at: `2026-12-29T00:00:${String(i).padStart(2, "0")}Z`, list: "a", change: "changed", country: "ES", name: "W", fields: ["versions"],
    before: { versions: [{ ...v("1", "active"), ...big }] }, after: { versions: [{ ...v("2", "suspended"), ...big, certified: big.claimed }] } }));
  const es = ask("ES", facts, now, [...h, { at: "x", list: "a", change: "added", country: "HR", name: "H" }]);
  assert.deepEqual([es.changesTotal, es.changes.length, es.changes[0].at], [25, 20, h[24].at]);
  assert.deepEqual(es.changes[0].after.versions, [{ version: "2", status: "suspended", functions: 23, claimed: 23, certified: 23 }]);
  assert.ok(JSON.stringify(es).length < 20000);
  assert.match(es.changesMeaning, /not to today/);
  const added = { at: checkedAt, list: "a", change: "added", country: "HR", name: "H <b>&", after: e("HR", [v("1", "active")]) };
  const text = markdown(view(readings, [h[0], added]));
  assert.match(text, /Spain: W changed, added version 2 \(suspended\): 23 of 23 functions claimed, 23 certified\. removed version 1 \(active\): 23 of 23 functions claimed, 0 certified/);
  assert.match(text, /Croatia: H \\<b\\>&amp; listed, version 1/);
});
test("every change names a real difference and reaches both countries", () => {
  const at = (before, after, fields = ["versions"]) => ({ at: checkedAt, list: "a", change: "changed", country: "FI", name: "W", fields, before, after });
  const a = v("1", "active", ["x"]), says = b => ask("FI", facts, now, [at({ versions: [a] }, { versions: [{ ...a, ...b }] })]).changes[0].differences;
  assert.deepEqual(says({ note: "New" }), ["version 1: note rewritten"]);
  assert.deepEqual(says({ certified: ["y"] }), ["version 1: certified functions added: y; certified functions removed: x"]);
  assert.deepEqual(says({ status: "suspended", provider: "Q" }), ["version 1: status from active to suspended; provider from P to Q"]);
  assert.deepEqual(says({ functions: 24 }), ["version 1: other details changed"]);
  const move = { ...at({ country: "IE" }, { country: "FR" }, ["country"]), country: "FR" };
  for (const c of ["IE", "FR"]) assert.deepEqual(ask(c, facts, now, [move]).changes.map(h => h.differences), [["country from IE to FR"]]);
  const gone = { at: checkedAt, list: "a", change: "removed", country: "FI", name: "W", before: e("FI", [a]) };
  assert.match(markdown(view(readings, [move, gone])), /Finland: W no longer listed, last seen as version 1[\s\S]*France: W changed, country from IE to FR/);
});
test("only real countries have a code", () => {
  for (const bad of ["constructor", "__proto__", "Atlantis", ""]) assert.throws(() => countryCode(bad), /Unknown country/);
});
