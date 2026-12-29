// Guards the agreements in AGENTS.md, "What must stay". Several agents work in
// this repository. If this test fails, restore what was lost. Do not adjust the
// test to make a change pass: that needs the maintainer's consent, noted in #34.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { SOURCES } from "./freshness/registry.mjs";
const read = p => readFileSync(p, "utf8");

test("agreements stay readable for every agent", () => {
  const text = read("AGENTS.md");
  for (const part of ["## Working with other agents", "**Before you start**", "**Releasing**", "**What must stay**", "test-agreements.mjs"]) assert.ok(text.includes(part), part);
  assert.match(read("CLAUDE.md"), /@AGENTS\.md/);
});
test("the maintainer stays unnamed", () => {
  for (const file of ["AGENTS.md", "README.md", "LICENSE", "src/data/site.ts", "src/data/license.ts"])
    assert.doesNotMatch(read(file), /robbie|h[oö]ll\b|linkedin/i, file);
});
test("existing tools keep their names", () => {
  const code = readdirSync("src/lib/mcp").map(f => read("src/lib/mcp/" + f)).join("\n");
  for (const name of ["get_data_freshness", "search_eu_accreditations", "verify_claim", "verify_batch", "verify_accreditation_scope",
    "get_verification_coverage", "get_accreditation_status", "get_accreditation_changes", "get_accreditation_scope", "search_accredited_activities",
    "find_accredited_companies", "compare_accreditation_scopes", "list_modules", "get_module", "get_section", "get_article", "get_definition",
    "search_codex", "lookup_classification", "lookup_substance", "lookup_inspection_requirements", "lookup_food_law"])
    assert.match(code, new RegExp("[\"']" + name + "[\"']"), name);
});
test("answers carry freshness and sources are not dropped", () => {
  assert.match(read("src/lib/mcp/handler.ts"), /withFreshness\(/);
  const ids = new Set(SOURCES.map(s => s.id));
  for (const id of ["nl-rva", "de-dakks", ..."se hr be lv cz dk fi lt sk pl hu fr es it ie".split(" ").map(c => c + "-register"),
    "machinery", "reach-oel", "reach-candidate-list", "nace", "ai-act", "cra", "battery", "nis2", "espr", "rohs-ppwr", "data-act",
    "standards-machinery", "standards-ppe", "nando", "nl-bbl-bal", "ea-directory", "workplace-inspections"]) assert.ok(ids.has(id), id);
});
test("scheduled jobs exist and are not pinned to test input", () => {
  for (const file of ["rva-daily.yml", "dakks-daily.yml", "eu-scopes.yml", "source-check.yml", "freshness-watch.yml"]) {
    assert.ok(existsSync(".github/workflows/" + file), file);
    assert.match(read(".github/workflows/" + file), /^ +- cron: /m, file);
  }
  // A test value once reached main in #45.
  assert.match(read(".github/workflows/source-check.yml"), /COUNTRIES: \$\{\{ inputs\.countries \}\}/);
  const script = JSON.parse(read("package.json")).scripts;
  for (const name of ["test-freshness.mjs", "test-agreements.mjs"]) assert.ok(script["test:verification"].includes(name), name);
  assert.ok(script.prebuild.includes("test:verification"));
});
