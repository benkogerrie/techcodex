import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { foodHits, lookup, topics, asMarkdown } from "../src/lib/food/index.js";
import { compactArticle } from "../src/lib/mcp/compact.js";

const pins = JSON.parse(readFileSync(new URL("../src/lib/food/editions.json", import.meta.url)));
test("all published language links match the reviewed edition register", () => {
  const keys = new Set(), md = asMarkdown();
  assert.equal(new Set(topics.map(t => t.id)).size, 25);
  for (const card of topics) {
    const value = lookup({topic:card.id});
    assert.ok(md.includes(value.html));
    for (const s of value.sources) {
      assert.ok(s.note && s.provision && s.kind);
      assert.equal(new Date(s.date).toISOString().slice(0,10), s.date);
      for (const [lang, url] of Object.entries(s.links ?? { NL:s.url })) {
        const key = lang + ":" + (s.celex ?? s.identifier);
        assert.match(pins[key].sha256, /^[0-9a-f]{64}$/);
        assert.ok(md.includes(url));
        if (s.celex) assert.equal(new URL(url).searchParams.get("uri"), "CELEX:" + s.celex);
        if (s.versions) assert.equal(pins[key].revision, s.versions[lang]);
        keys.add(key);
      }
    }
  }
  assert.equal(keys.size, 60);
  assert.deepEqual([...keys].sort(),Object.keys(pins).sort());
});
test("correction dates are independent of the reading text and apply to the correct language", () => {
  for (const [topic, number, date] of [["caffeine-drinks",25,"2026-05-04"],["after-opening",26,"2026-07-21"]]) {
    const t = lookup({topic});
    assert.deepEqual(t.later_corrections, ["32011R1169R(" + number + ")"]);
    const fix = t.sources.find(s => s.kind === "corrigendum");
    assert.equal(fix.date, date);
    assert.deepEqual(Object.keys(fix.links), ["NL"]);
    assert.equal(t.sources.find(s => s.kind === "consolidated").date, "2025-04-01");
  }
  assert.equal(lookup({topic:"formed-meat-fish"}).later_corrections,undefined);
});
test("provision, correction, edition, language and non-food controls", () => {
  function first(q) { return foodHits(q).sort((a,b) => b.score - a.score)[0]; }
  for (const [q, id] of [
    ["honey labelling origin before 14 June 2026","honey"],["levensmiddelen allergenen 1169/2011","allergen-declaration"],
    ["32011R1169 article 25","after-opening"],["1169/2011 Art. 25(2)","after-opening"],["levensmiddelen na opening","after-opening"],
    ["1169/2011 artikel 14","distance-selling"],["1169/2011 Annex VI","formed-meat-fish"],["32011R1169R(25)","caffeine-drinks"],
    ["2024/1438 art. 2","fruit-juice"],["2001/114","preserved-milk"],["2001/113","jam"],["glutenvrije claim","gluten-claims"],
    ["allergenen mosterdzaad","mustard-exception"],["honing rectificatie","honey-correction"],
  ]) assert.equal(first(q)?.section.id, id, q);
  assert.equal(first("02001L0110-20140623").consolidationId,"02001L0110-20140623");
  assert.equal(first("gluten-free").officialSource.celex,"32014R0828");
  assert.equal(first("1155/2013").officialSource.celex,"32013R1155");
  assert.match(first("2024/1438 Article 6").citation,/Articles 5–7/);
  for (const q of ["AI Act Article 25","Annex II","contains","traffic jam","webshop for industrial machinery","delivery"]) assert.equal(foodHits(q).length,0,q);
  assert.equal(foodHits("honey","eu-ai-act-2024-1689").length,0);
});
const base = { topic:"honey", as_of:"2026-06-14" };
test("720 stock combinations across the four directives, including unknown dates", () => {
  const dates = [undefined,"2026-06-13","2026-06-14","2026-06-15"];
  const flags = [undefined,true,false];
  const options = v => v === undefined ? [true,false] : [v];
  const prior = d => options(d && d === dates[1]);
  let count = 0;
  for (const t of topics.filter(t=>t.milestones))
    for (const l of dates) for (const p of dates) for (const c of flags) for (const r of flags) {
      const expected = new Set();
      for (const a of prior(l)) for (const b of prior(p)) for (const yes of options(c)) for (const remains of options(r))
        expected.add((a || b) && yes && remains);
      const args = JSON.parse(JSON.stringify({topic:t.id,as_of:"2026-07-01",labelled_on:l,placed_on:p,prior_compliant:c,stock_remaining:r}));
      const result = lookup(args).stock_check;
      assert.equal(result.outcome,expected.size>1 ? "unresolved" : expected.has(true) ? "transition_supported" : "transition_unavailable");
      assert.equal(result.missing.length > 0,expected.size>1);
      count++;
    }
  assert.equal(count,720);
  assert.equal(lookup({...base,as_of:"2026-06-13"}).stock_check.outcome,"before_application");
  assert.equal(lookup(base).stock_check.outcome,"unresolved");
  for (const as_of of ["2024-05-23","2027-01-01"]) assert.equal(lookup({...base,as_of}).stock_check.outcome,"outside_review");
});
test("Dutch four-share option is separate from the stock test", () => {
  const option = (origin_shares, market="NL") => lookup({...base,market,origin_shares}).new_rule_only.outcome;
  assert.equal(option([25,25,25,25]),"threshold_not_met");
  assert.equal(option([14,13,12,11,10,10,10,10,10]),"threshold_not_met");
  assert.equal(option([14,13,12,11.01,10,10,10,10,9.99]),"dutch_option");
  assert.equal(option([35,25,20,10,10]),"dutch_tie_exclusion");
  assert.equal(option([5,15,20,25,35]),"dutch_option");
  assert.equal(option([5,15,20,25,35],"other-EU"),"national_rule_unchecked");
  assert.equal(lookup({...base,origin_shares:[5,15,20,25,35]}).new_rule_only.outcome,"national_rule_unchecked");
});
test("invalid inputs and unsupported dates never yield positive findings", () => {
  for (const args of [{topic:"unknown"},{...base,as_of:"2026-02-29"},{...base,placed_on:"2026-06-15"},
    {topic:"jam",prior_compliant:true},{...base,stock_remaining:0},{...base,stock_remaining:"false"},
    {...base,extra:true},{...base,market:"NL"},{...base,origin_shares:[60,39]}, {...base,origin_shares:[60.001,39.999]},
    {...base,origin_shares:[0,100]}, {...base,topic:"after-opening"},{...base,topic:"jam",origin_shares:[50,50]}])
    assert.throws(()=>lookup(args),JSON.stringify(args));
});
test("compact is non-mutating and preserves distinct content and amendments", () => {
  const input = { canonical:"first", article:{ verbatim_text:"clean", verbatim_text_with_consolidation_markers:"marked",
    unconsolidated_amendment:{id:3}, canonical:"first", number:"2",article_number:"3", exemptions:"a",exemptions_or_carve_outs:"a" } };
  const out = compactArticle(input);
  assert.equal(out.article.verbatim_text,"clean");
  assert.equal(out.article.verbatim_text_with_consolidation_markers,undefined);
  assert.equal(out.article.number,"2");
  assert.equal(out.article.exemptions,undefined);
  assert.deepEqual(out.article.unconsolidated_amendment,{id:3});
  assert.equal(input.article.verbatim_text_with_consolidation_markers,"marked");
  assert.deepEqual(compactArticle(out),out);
});
test("precise provisions, new acts and 2017 Dutch denominator correction", () => {
  const find = q => foodHits(q).sort((a,b) => b.score - a.score)[0];
  for (const [q,id,provision] of [
    ["1924/2006 Article 9","low-sugars",/9/],["1924/2006 Article 10","health-claims",/10/],
    ["1169/2011 artikel 26(3)","primary-ingredient-origin",/^32011R1169 .*26/],
    ["1169/2011 Annex X","date-marking",/Annex X/],["1169/2011 Art. 35","nutrition-declaration",/35/],
    ["178/2002 art 19","withdrawal-recall",/19/],["2026/2597","fruit-juice",/32026R2597/],
    ["32012R1047R(02)","no-added-salt",/32012R1047R/],
  ]) {
    assert.equal(find(q)?.section.id,id,q);
    assert.match(find(q).citation,provision);
  }
  assert.deepEqual(lookup({topic:"no-added-salt"}).later_corrections,["32012R1047R(02)"]);
  assert.equal(find("best before").section.id,"date-marking");
  assert.equal(find("reduced sugar juice").section.id,"fruit-juice");
});
test("thresholds use the correct unit, energy share and recipe", () => {
  const check = (topic, facts) => lookup({topic,claim:{basis:"solid",...facts}}).claim_check.outcome;
  const yes="condition_met", no="condition_not_met", unsure="unresolved";
  for (const [topic,basis,limit] of [["sugar-free","solid",.5],["sugar-free","liquid",.5],["low-sugars","solid",5],["low-sugars","liquid",2.5]]) {
    assert.equal(check(topic,{basis,sugars_g:limit}),yes);
    assert.equal(check(topic,{basis,sugars_g:limit+.001}),no);
  }
  for (const level of ["source","high"]) {
    const min = level==="source"?12:20, g=level==="source"?3:6;
    assert.equal(check("protein-claims",{level,protein_energy_percent:min}),yes);
    assert.equal(check("protein-claims",{level,protein_energy_percent:min-.001}),no);
    assert.equal(check("fibre-claims",{level,fibre_g_100g:g}),yes);
    assert.equal(check("fibre-claims",{level,fibre_g_100kcal:g/2}),yes);
    assert.equal(check("fibre-claims",{level,fibre_g_100g:g-.01}),unsure);
    assert.equal(check("fibre-claims",{level,fibre_g_100g:g-.01,fibre_g_100kcal:g/2-.01}),no);
  }
  const salt={added_salt:false,salted_ingredient:false};
  for (const [key,value] of [["salt_g",.3],["sodium_g",.12]]) {
    assert.equal(check("no-added-salt",{...salt,[key]:value}),yes);
    assert.equal(check("no-added-salt",{...salt,[key]:value+.0001}),no);
    assert.equal(check("no-added-salt",{[key]:value}),unsure);
    assert.equal(check("no-added-salt",{[key]:value,salted_ingredient:true}),no);
  }
  assert.equal(check("no-added-sugars",{added_sugars:false,natural_sugars:true}),unsure);
  assert.equal(check("no-added-sugars",{added_sugars:false,sweetening_food:false,natural_sugars:true}),yes);
  assert.equal(check("no-added-sugars",{sweetening_food:true}),no);
  assert.equal(check("sugar-free",{basis:"alcohol_above_1_2",sugars_g:0}),"out_of_scope");
  for (const [topic,facts] of [["sugar-free",{sugars_g:"0"}],["no-added-sugars",{sugars_g:0}],
    ["no-added-salt",{salt_g:.1,sodium_g:.1}],["protein-claims",{protein_g:20}],["fibre-claims",{fibre_g_100kcal:51}],
    ["fibre-claims",{fibre_g_100g:0,fibre_g_100kcal:3}],["fibre-claims",{fibre_g_100g:90,fibre_g_100kcal:.01}],
    ["sugar-free",{sugars_g:-1}],["jam",{}],["health-claims",{}]]) assert.throws(()=>check(topic,facts));
});
