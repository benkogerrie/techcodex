// Eighty questions with the records that answer them, written by a separate model that
// did not see the search. The ranking was tuned on this set, so its score is a floor
// against regressions, not a measure of quality. See #34 for the closed set.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { build } from "esbuild";

mkdirSync(".cache", { recursive: true });
await build({ entryPoints: ["src/lib/mcp/search.ts"], bundle: true, format: "esm", platform: "neutral", target: "es2022", outfile: ".cache/search-test.mjs", logLevel: "silent" });
const { searchKeys } = await import(new URL("../../.cache/search-test.mjs", import.meta.url));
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
