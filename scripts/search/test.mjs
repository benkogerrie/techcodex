// Eighty questions with the records that answer them, written by a separate model that
// did not see the search. The ranking was tuned on this set, so its score is a floor
// against regressions, not a measure of quality. See #34 for the closed set.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { build } from "esbuild";
import { lawsIn } from "../../src/lib/search-rank.js";
import { mainTerms, missing, stem, wordSet } from "../../src/lib/search-match.js";
import { EQUAL, RELATED } from "../../src/lib/search-terms.js";

mkdirSync(".cache", { recursive: true });
await build({ entryPoints: ["src/lib/mcp/search.ts"], bundle: true, format: "esm", platform: "neutral", target: "es2022", outfile: ".cache/search-test.mjs", logLevel: "silent" });
const { searchKeys, searchWithMatch } = await import(new URL("../../.cache/search-test.mjs", import.meta.url));
const questions = JSON.parse(readFileSync(new URL("questions.json", import.meta.url)));

test("the right record is usually among the first three", () => {
  const missed = questions.filter(({ q, best }) => !searchKeys(q, 3).some(k => best.includes(k))).map(x => x.q);
  assert.ok(questions.length - missed.length >= 62, `${questions.length - missed.length} of ${questions.length}. Missed: ${missed.join(" / ")}`);
});

test("named places, laws and user words lead to the provision", () => {
  for (const [q, key, within] of [
    ["AI Act article 50", "eu-ai-act-2024-1689|articles|article|article-50", 1],
    ["chatbot disclosure obligation", "eu-ai-act-2024-1689|articles|article|article-50", 1],
    ["NIS2 maximum fine essential entity", "eu-nis2-directive-2022-2555|", 1],
    ["emotion recognition workplace", "eu-ai-act-2024-1689|article-5|", 3],
    ["annex-i", "eu-cra-2024-2847|annex-i|section|annex-i", 3],
    ["Data Act", "eu-data-act-2023-2854||module|", 1],
    ["boete NIS2", "eu-nis2-directive-2022-2555|", 1],
  ]) assert.ok(searchKeys(q, within).some(k => k.startsWith(key)), `${q}: ${searchKeys(q, within)}`);
});

const first = (q, n = 5) => searchKeys(q, n);
test("a sentence about AI keeps its subject when it also names the AI Act", () => {
  assert.ok(first("is it legal to use AI for social scoring under the AI Act", 3).every(k => k.includes("article-5")));
  assert.ok(first("can my employer use AI to read emotions under the AI Act", 2).some(k => k.includes("|article-5|")));
  assert.match(first("Can I use AI on data from my connected car under the Data Act", 1)[0], /^eu-data-act/);
});

test("a named law with an unknown word still leads to that law", () => {
  for (const [q, law] of [["NIS2 whistleblower", "eu-nis2"], ["wie valt onder NIS2", "eu-nis2"], ["wanneer geldt de AI-verordening", "eu-ai-act"], ["PPWR", "eu-rohs"], ["AI", "eu-ai-act"], ["32024R2847", "eu-cra"]])
    assert.ok(first(q, 1)[0]?.startsWith(law), `${q}: ${first(q, 1)}`);
});

test("ordinary words are not taken for a law", () => {
  assert.match(first("industry code of practice GPAI", 1)[0], /56/);
  assert.match(first("business code of conduct", 1)[0], /article-95$/);
  assert.deepEqual(lawsIn("how can customers reach the manufacturer").map(l => l.module), []);
  assert.deepEqual(lawsIn("REACH restrictions").map(l => l.module), ["eu-reach-svhc-oel"]);
  assert.ok(!first("traffic jam assist").some(k => k.startsWith("eu-food")));
});

test("annexes and articles are found in the law that is named", () => {
  assert.match(first("Annex II RoHS", 1)[0], /\|rohs-annex-ii\|section\|/);
  assert.ok(!first("Annex II RoHS").some(k => k.includes("annex-iii")));
  assert.ok(first("annex II PPWR").every(k => k.includes("|ppwr-")));
  assert.match(first("annex 1 machinery", 1)[0], /^eu-machinery.*annex-i$/);
  const both = first("articles 13 and 14 CRA", 6);
  assert.ok(both.every(k => /(article-|art_)1[34]$/.test(k)) && ["13", "14"].every(n => both.some(k => k.endsWith(n))), both.join());
});

test("no word in the lists replaces another by accident", () => {
  for (const list of [EQUAL, RELATED]) {
    const seen = new Map();
    for (const k of Object.keys(list)) {
      const s = stem(k);
      assert.ok(!seen.has(s) || list[seen.get(s)] === list[k], `${k} and ${seen.get(s)}`);
      seen.set(s, k);
    }
  }
});

test("a named law stays in sight, also when the words belong to another field", () => {
  for (const [q, law] of [["moet een webshop voldoen aan de Cyber Resilience Act", "eu-cra"], ["NIS2 allergens", "eu-nis2"], ["RoHS food", "eu-rohs"], ["penalties RoHS", "eu-rohs"], ["CRA restaurant", "eu-cra"]])
    assert.ok(first(q, 1)[0]?.startsWith(law), `${q}: ${first(q, 1)}`);
  assert.ok(first("hoofdelijke aansprakelijkheid bestuurders NIS2", 3).some(k => k.startsWith("eu-nis2")));
  const { match } = searchWithMatch("NIS2 allergens");
  assert.equal(match.level, "few_words");
  assert.deepEqual(match.namedLaws, ["eu-nis2-directive-2022-2555"]);
  assert.match(match.note, /does cover the law that you name/);
});

test("an article that is not held is not reported as found", () => {
  const { match } = searchWithMatch("article 7 RoHS");
  assert.notEqual(match.level, "all_words");
  assert.ok(match.missingFromBestResult.includes("article 7"));
  // A section can hold several articles. Those must not be called missing.
  for (const q of ["AI Act article 50", "NIS2 article 2", "RoHS article 5", "Data Act article 1", "ESPR annex II", "PPWR article 45"])
    assert.equal(searchWithMatch(q).match.level, "all_words", q);
});

test("a translation or abbreviation counts as found, a related term does not", () => {
  assert.equal(searchWithMatch("SBOM").match.level, "all_words");
  assert.equal(searchWithMatch("batterijpaspoort").match.level, "all_words");
  assert.equal(searchWithMatch("boete NIS2").match.level, "all_words");
  assert.deepEqual(searchWithMatch("NIS2 zorgplicht").match.missingFromBestResult, ["zorgplicht"]);
  assert.notEqual(searchWithMatch("penalties RoHS").match.level, "all_words");
  assert.deepEqual(missing(mainTerms("ebike"), wordSet("means to transport light goods")), ["ebike"]);
  assert.deepEqual(missing(mainTerms("ebike"), wordSet("light means of transport battery")), []);
});

test("the law that governs a subject has a light preference", () => {
  assert.match(first("high-risk AI systems", 1)[0], /^eu-ai-act/);
  assert.match(first("restricted substances in batteries", 1)[0], /^eu-battery/);
});
