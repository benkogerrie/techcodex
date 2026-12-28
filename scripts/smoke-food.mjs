// Exercise the deployed paths and the real MCP protocol. No user data.
import assert from "node:assert/strict";
import { topics, limits, lookup } from "../src/lib/food/index.js";
import { compactArticle } from "../src/lib/mcp/compact.js";

const site = process.argv[2] || "http://127.0.0.1:4321";
let calls = 0;
async function request(path, options) {
  const res = await fetch(new URL(path, site), { signal: AbortSignal.timeout(30000), ...options });
  assert.equal(res.status, 200, path);
  return res;
}
async function call(name, args, invalid = false) {
  const id = ++calls;
  const res = await request("/mcp", {
    method:"POST", headers:{ "Content-Type":"application/json" },
    body:JSON.stringify({ jsonrpc:"2.0", id, method:"tools/call", params:{ name, arguments:args } }),
  });
  const doc = await res.json();
  assert.equal(doc.id, id);
  if (invalid) {
    assert.equal(doc.error?.code, -32602);
    return;
  }
  assert.ok(!doc.error && !doc.result.isError, name + " " + JSON.stringify(doc).slice(0,200));
  const result = doc.result.structuredContent;
  assert.deepEqual(result, JSON.parse(doc.result.content[0].text));
  return result;
}
const index = await (await request("/food.json")).json();
assert.deepEqual(index.topics, JSON.parse(JSON.stringify(topics)));
assert.equal(index.limits, limits);
assert.equal(Object.keys(index.editions).length, 60);
const catalog = await (await request("/catalog.json")).json();
assert.equal(catalog.modules.find(m => m.slug === "eu-food-law")?.sections.length, topics.length);
assert.ok(catalog.mcp.tools.includes("lookup_food_law"));
assert.ok((await (await request("/food")).text()).includes('id="stock"'));
assert.ok((await (await request("/food.md")).text()).includes("32011R1169R(26)"));
for (const [q, id] of [
  ["honey labelling origin before 14 June 2026", "honey"],
  ["levensmiddelen allergenen 1169/2011","allergen-declaration"],
  ["1169/2011 art. 25(2)", "after-opening"],
  ["1169/2011 Article 14", "distance-selling"],
  ["glutenvrij","gluten-claims"],
  ["zonder toegevoegd zout", "no-added-salt"], ["food recall","withdrawal-recall"],
  ["food traceability","food-traceability"], ["herkomst primair ingrediënt","primary-ingredient-origin"],
  ["1169/2011 art. 24","date-marking"], ["suikervrij","sugar-free"],
  ["zonder toegevoegde suikers","no-added-sugars"], ["high protein","protein-claims"],
]) {
  const hit = (await call("search_codex", { query:q, limit:1 })).hits[0];
  assert.equal(hit?.lookup?.topic, id, q);
}
for (const { id } of topics) {
  const value = await call("lookup_food_law", {topic:id});
  const { freshness, warning, ...card } = value;
  assert.deepEqual(freshness.map(s => s.source),["food-editions","food-publications"]);
  assert.deepEqual(card, JSON.parse(JSON.stringify(lookup({topic:id}))));
}
const checks = await call("get_data_freshness",{module:"eu-food-law"});
assert.equal(checks.count,2);
assert.equal(checks.overall,"current",JSON.stringify(checks.sources));
for (const [topic, facts, expected] of [
  ["sugar-free",{sugars_g:0.5},"condition_met"],
  ["low-sugars",{sugars_g:2.501},"condition_not_met"],
  ["no-added-sugars",{added_sugars:false},"unresolved"],
  ["no-added-sugars",{sweetening_food:true},"condition_not_met"],
  ["no-added-salt",{added_salt:false,salted_ingredient:false,sodium_g:0.12},"condition_met"],
  ["protein-claims",{level:"high",protein_energy_percent:19.99},"condition_not_met"],
  ["fibre-claims",{level:"source",fibre_g_100kcal:1.5},"condition_met"],
]) {
  const x = await call("lookup_food_law",{topic,claim:{basis:"liquid",...facts}});
  assert.equal(x.claim_check.outcome,expected);
}
await call("lookup_food_law",{topic:"protein-claims",claim:{protein_g:25}},true);
const section = await call("get_section", {module:"eu-food-law",section:"after-opening"});
assert.equal(section.dataset.later_corrections[0],"32011R1169R(26)");
for (const [labelled_on, placed_on, expected] of [
  ["2026-06-13","2026-06-14","transition_supported"],
  ["2026-06-14","2026-06-14","transition_unavailable"],
  ["2026-06-14",undefined,"unresolved"],
]) {
  const data = await call("lookup_food_law",{topic:"jam",as_of:"2026-06-14",labelled_on,placed_on,prior_compliant:true,stock_remaining:true});
  assert.equal(data.stock_check.outcome,expected);
}
for (const [origin_shares,outcome] of [
  [[14,13,12,11,10,10,10,10,10],"threshold_not_met"],
  [[35,25,20,10,10],"dutch_tie_exclusion"],
  [[35,25,20,15,5],"dutch_option"],
]) {
  const data = await call("lookup_food_law",{topic:"honey",as_of:"2026-06-14",market:"NL",origin_shares});
  assert.equal(data.new_rule_only.outcome,outcome);
  assert.equal(data.stock_check.outcome,"unresolved");
}
await call("lookup_food_law",{topic:"honey",as_of:"2026-02-29"},true);
await call("lookup_food_law",{topic:"unlisted"},true);
for (const [module,article] of [["eu-ai-act-2024-1689","113"],["eu-cra-2024-2847","13"],["eu-data-act-2023-2854","29"]]) {
  const full = await call("get_article",{module,article});
  assert.deepEqual(await call("get_article",{module,article,compact:true}),compactArticle(full));
}
console.log(site, "OK", calls, "MCP calls, 25 topics, 60 language editions and linked sources");
