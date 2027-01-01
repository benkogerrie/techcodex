import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EU27 } from "../src/lib/countries.js";
import { ASSETS, duties, EU, findAsset, levelOf, LEVELS, matrix, NATIONAL, publicView, readRegime, REGIMES, VEHICLE_ASSETS } from "../src/lib/inspection-duties/index.js";

test("every record names an asset, an interval text and a source", () => {
  assert.equal(new Set([...EU, ...NATIONAL].map(d => d.id)).size, EU.length + NATIONAL.length);
  for (const d of [...EU, ...NATIONAL]) {
    assert.ok(d.assets.length && d.assets.every(a => ASSETS[a]), d.id);
    assert.ok(d.when && d.applies && d.who && d.name, d.id);
  }
  for (const d of NATIONAL) assert.ok(EU27.includes(d.country) && d.url.startsWith("https://") && ["law", "authority", "overview"].includes(d.evidence), d.id);
});
test("each EU law has a reviewed list of acts, so a new act is noticed", () => {
  const reviewed = JSON.parse(readFileSync("src/lib/inspection-duties/reviewed-acts.json", "utf8"));
  assert.deepEqual([...new Set(EU.map(d => d.celex))].sort(), Object.keys(reviewed).sort());
});
test("vehicle tests cover 27 countries and never fall below the EU minimum", () => {
  assert.deepEqual(Object.keys(REGIMES).sort(), [...EU27].sort());
  for (const [code, row] of Object.entries(REGIMES)) {
    assert.equal(row.length, VEHICLE_ASSETS.length, code);
    const [first, ...next] = row[0].split("-").map(Number);
    assert.ok(first <= 4 && next.every(n => n <= 2), code);
    assert.ok(row[2] === "1" && Number(row[3].split("-")[0]) <= 1, code);
  }
});
test("regimes read as plain text", () => {
  assert.equal(readRegime("4-2-2"), "First after 4 years, then every 2 years.");
  assert.equal(readRegime("3-2-1"), "First after 3 years, then after 2 years, then every year.");
  assert.equal(readRegime("1"), "First after 1 year, then every year.");
  assert.equal(readRegime("1-1-0.5"), "First after 1 year, then after 1 year, then every 6 months.");
});
test("levels: a gap stays a gap", () => {
  assert.equal(levelOf(duties("CZ", "crane")), "national");
  assert.equal(levelOf(duties("CZ", "lift")), "national_partial");
  // F-gas checks on some systems do not answer the question on fire protection.
  assert.equal(levelOf(duties("MT", "fire-protection")), "not_researched");
  assert.ok(duties("MT", "fire-protection").eu[0].partOnly);
  assert.equal(levelOf(duties("MT", "ventilation")), "not_researched");
  assert.equal(levelOf(duties("HU", "refrigeration")), "eu_direct");
  assert.equal(levelOf(duties("HU", "sprayer")), "eu_minimum");
  assert.equal(levelOf(duties("MT", "crane")), "duty_only");
  for (const [c, a] of [["IT", "forklift"], ["SI", "lift"]]) assert.equal(levelOf(duties(c, a)), "national_partial", c + a);
  assert.equal(levelOf(duties("HU", "truck")), "reported");
  // Fall protection is personal protective equipment, not work equipment under 2009/104/EC.
  assert.equal(levelOf(duties("HU", "fall-protection")), "not_researched");
  assert.equal(levelOf(duties("SE", "crane")), "duty_only");
  // A blank in the Commission table: the EU rule on motorcycles leaves the choice to the country.
  assert.equal(levelOf(duties("DK", "motorcycle")), "not_researched");
  assert.equal(levelOf(duties("DK", "light-trailer")), "not_researched");
  assert.match(LEVELS.not_researched, /does not mean/);
});
test("existing NL and DE rules join by asset", () => {
  const rule = { country: "NL", equipment: "air-receiver", title: "x", applies: "a", timing: "t", inspector: "i", check: "c", citation: "s", url: "https://x" };
  assert.equal(levelOf(duties("NL", "pressure-equipment", [rule])), "national");
  assert.equal(duties("DE", "pressure-equipment", [rule]).national.length, 0);
});
test("asset words: a match, a choice, or nothing, never a guess", () => {
  for (const [word, key] of [["apk", "passenger-car"], ["heftruck", "forklift"], ["Aufzug", "lift"], ["fire alarm", "fire-protection"], ["lift", "lift"], ["lifts", "lift"], ["passenger car", "passenger-car"]]) assert.equal(findAsset(word), key, word);
  assert.deepEqual(findAsset("trailer").candidates.sort(), ["light-trailer", "truck"]);
  for (const [word, key] of [["goods lift", "lift"], ["electrical installation", "electrical"], ["taxi", "passenger-car"]]) assert.equal(findAsset(word), key, word);
  assert.deepEqual(findAsset("boiler").candidates.sort(), ["heating-ac", "pressure-equipment"]);
  assert.deepEqual(findAsset("playground").candidates, []);
  assert.deepEqual(findAsset("").candidates, []);
  assert.deepEqual(findAsset("constructor").candidates, []);
});
test("an interval from an overview never passes for checked law", () => {
  for (const [c, a] of [["BE", "lift"], ["LT", "lift"], ["RO", "pressure-equipment"]]) assert.equal(levelOf(duties(c, a)), "national_unchecked", c + a);
  assert.match(LEVELS.national_unchecked, /not compared/);
  for (const d of NATIONAL.filter(d => d.evidence === "overview")) assert.equal(duties(d.country, d.assets[0]).national.find(n => n.id === d.id).level, "national_unchecked", d.id);
});
test("part rules and side duties carry a mark", () => {
  const rule = (country, equipment) => ({ country, equipment, applies: "a", timing: "t", inspector: "i", check: "c", citation: "s", url: "https://x" });
  for (const [c, e] of [["NL", "lift"], ["DE", "lift"], ["DE", "fire-protection"], ["DE", "crane"], ["NL", "crane"]]) assert.equal(levelOf(duties(c, e, [rule(c, e)])), "national_partial", c + e);
  for (const c of ["FR", "ES"]) assert.equal(levelOf(duties(c, "lift")), "national_partial", c);
  assert.deepEqual(publicView([]).eu.find(e => e.id === "eu-tachograph").partOnlyFor, ["truck", "bus", "passenger-car"]);
  assert.deepEqual(findAsset("tank").candidates, ["adr-pressure", "pressure-equipment"]);
});
test("public view holds all countries and assets", () => {
  const d = publicView([]);
  assert.equal(d.countries.length, 27);
  assert.equal(Object.values(d.counts).reduce((a, b) => a + b), 27 * Object.keys(ASSETS).length);
  assert.equal(matrix([]).length, 27);
});
test("a directive reaches only the countries it is addressed to", () => {
  const none = "DK EE IE GR ES CY LV MT PT SI FI".split(" ");
  for (const code of EU27) assert.equal(levelOf(duties(code, "inland-vessel")), none.includes(code) ? "not_researched" : "eu_minimum", code);
  assert.doesNotMatch(JSON.stringify(duties("ES", "inland-vessel")), /10 years/);
});

test("reviewed limits and exemptions stay with the interval", () => {
  const text = id => { const d = NATIONAL.find(x => x.id === id); return [d.applies, d.when, d.note].join(" "); };
  assert.match(text("cz-gas"), /family houses is exempt/);
  assert.match(text("se-door"), /harmonised EU rules/);
  assert.match(text("ro-lift"), /1 year for lifts that serve public/);
  assert.match(text("sk-gas"), /every 3 years and test every 6 years/);
  assert.match(text("cz-fire"), /shorter interval/);
  assert.equal(levelOf(duties("HR", "lift")), "national_partial");
  assert.equal(levelOf(duties("CY", "lift")), "national_unchecked");
  assert.match(text("gr-lift"), /general public/);
  assert.match(text("hr-electrical"), /15 years for homes/);
  assert.match(text("hu-lift"), /every six months/);
  assert.match(text("at-fire"), /27 months/);
  assert.equal(levelOf(duties("AT", "gas-installation")), "national_unchecked");
  assert.equal(findAsset("garage door"), "powered-door");
  assert.deepEqual(findAsset("gas boiler").candidates, ["gas-installation", "heating-ac"]);
});

test("every country has a lift rule, apart from the two in the older module", () => {
  for (const { code } of EU27.map(c => typeof c === "string" ? { code: c } : c)) {
    if (["NL", "DE"].includes(code)) continue;
    assert.ok(duties(code, "lift").national.length, code);
  }
});

test("an expired or unread source is never given as current law", () => {
  const rec = id => NATIONAL.find(x => x.id === id);
  assert.match(rec("ee-fire").applies, /not recorded/);
  assert.equal(rec("pt-electrical").evidence, "overview");
  assert.equal(rec("be-electrical").evidence, "overview");
  assert.match(rec("gr-electrical").when, /10 years/);
  assert.match(rec("ie-electrical").when, /no fixed number/);
});

test("a technical rule or standard is not presented as the law", () => {
  const rec = id => NATIONAL.find(x => x.id === id);
  assert.match(rec("de-gas").when, /No fixed number in law was found/);
  assert.match(rec("it-gas").when, /No inspection interval/);
  assert.match(rec("fr-work-fire").when, /from a standard/);
  assert.match(rec("pt-fire").when, /6 years .* 3 years in category 4/);
});

test("a country without a periodic test says so and does not show an empty table cell", () => {
  const { national } = duties("IE", "motorcycle");
  assert.equal(national.length, 1);
  assert.match(national[0].when, /^No periodic test/);
});
