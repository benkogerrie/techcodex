import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NOT_SUMMARISED, NOTHING_FOUND, passages, units, withExceptions } from "../src/lib/exceptions.js";

const law = name => JSON.parse(readFileSync(new URL(`../src/data/${name}/articles.json`, import.meta.url))).articles;
const get = (name, n) => withExceptions(law(name).find(a => a.article_number === n));
const has = (a, paragraph, part) => assert.ok(a.exception_passages.some(p => p.paragraph === paragraph && p.text.includes(part)), `${a.article_number}(${paragraph}) ${part}`);

test("both layouts give the paragraph and point of a sentence", () => {
  const own = "Article 1\nTitle\n1.\nRule. It shall not apply to:\n(a)\n  toys, unless large;\nClosing text without prejudice to B.\n2.\nEnd.";
  assert.deepEqual(passages(own, ["1", "2"]), [
    { paragraph: "1", point: null, text: "It shall not apply to:", list_follows: true },
    { paragraph: "1", point: "(a)", text: "toys, unless large;" },
    { paragraph: "1", point: null, text: "Closing text without prejudice to B." }]);
  const inline = "1. Rule. It shall not apply to:\n  (a) toys, unless large;\nClosing text without prejudice to B.\n2. End.";
  assert.deepEqual(passages(inline), passages(own, ["1", "2"]));
});
test("no article is ever said to have no exceptions", () => {
  let quoted = 0;
  for (const name of ["cra", "ai-act", "machinery"]) for (const raw of law(name)) {
    const before = JSON.stringify(raw), a = withExceptions(raw), flat = raw.verbatim_text.replace(/\s+/g, " ");
    assert.equal(JSON.stringify(raw), before);
    assert.doesNotMatch(a.exemptions_or_carve_outs, /None stated|^No exceptions/i);
    if (Object.hasOwn(raw, "exemptions")) assert.equal(a.exemptions, a.exemptions_or_carve_outs);
    if (a.exemptions_or_carve_outs === NOTHING_FOUND) assert.equal(a.exception_passages.length, 0);
    if (a.exemptions_or_carve_outs === NOT_SUMMARISED) assert.ok(a.exception_passages.length);
    for (const p of a.exception_passages) { quoted++; assert.ok(flat.includes(p.text), `${name} ${a.article_number}: ${p.text}`); }
    // Every word of the law is in some unit, so the search cannot skip text.
    const letters = s => s.replace(/[^a-z]/gi, ""), body = units(raw.verbatim_text, raw.paragraph_labels);
    const all = letters(body.map(u => u.text).join("")), labels = [...raw.verbatim_text.matchAll(/^\s*\(?\d*[a-z]{1,5}[).]/gm)].length * 5;
    assert.ok(all.length >= letters(raw.verbatim_text).length - letters(raw.article + (raw.title ?? "")).length - labels, `${name} ${a.article_number} lost text`);
  }
  assert.ok(quoted > 200);
});
test("the exceptions that were denied before are quoted", () => {
  has(get("cra", "39"), "4", "shall not preclude the use of assessed products");
  has(get("cra", "11"), null, "By way of derogation");
  has(get("cra", "12"), "3", "By way of derogation from paragraph 2");
  has(get("ai-act", "59"), "1", "shall not cover sensitive operational data");
  has(get("ai-act", "85"), null, "Without prejudice");
  assert.equal(get("cra", "39").exemptions_or_carve_outs, NOT_SUMMARISED);
  assert.equal(get("ai-act", "11").exemptions_or_carve_outs.startsWith("Paragraph 1 allows SMEs"), true);
});
test("written summaries stay as they are", () => {
  const raw = law("cra").find(a => a.article_number === "64");
  assert.equal(withExceptions(raw).exemptions_or_carve_outs, raw.exemptions_or_carve_outs);
});
