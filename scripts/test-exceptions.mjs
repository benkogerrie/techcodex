import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NOTE, NOT_SUMMARISED, NOTHING_FOUND, passages, units, withExceptions, written } from "../src/lib/exceptions.js";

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
    const before = JSON.stringify(raw), a = withExceptions(raw), flat = raw.verbatim_text.replace(/\s+/g, " ").replace(/ ([,;.)])/g, "$1").replace(/\( /g, "(");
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
test("a nested point carries its parent", () => {
  const at = (name, n, part) => get(name, n).exception_passages.filter(p => p.text.includes(part)).map(p => [p.paragraph, p.point]);
  assert.deepEqual(at("ai-act", "7", "with the exclusion of claims for damages"), [["2", "(k)(i)"]]);
  assert.deepEqual(at("ai-act", "7", "easily corrigible"), [["2", "(i)"]]);
  assert.deepEqual(at("ai-act", "75", "insofar as those AI systems"), [["1", "(a)(iii)"]]);
  assert.deepEqual(at("machinery", "2", "ordinary office machinery"), [["2", "(p)(iv)"]]);
  assert.deepEqual(at("machinery", "3", "only if mounted on a means of transport"), [[null, "(1)(c)"]]);
  // A sentence with italic words in it stays whole.
  assert.ok(get("ai-act", "26").exception_passages.some(p => p.paragraph === "10" && p.text.startsWith("Without prejudice") && p.text.includes("authorisation, ex ante, or without undue delay")));
});
test("the words of a limit are found", () => {
  const cases = [["ai-act", "2", "2", "only Article 6(1)"], ["ai-act", "2", "4", "applies neither"], ["ai-act", "2", "13", "may be limited"], ["ai-act", "5", "3", "commenced without an authorisation"],
    ["ai-act", "6", "1a", "shall not qualify"], ["ai-act", "43", "2", "does not provide for"], ["ai-act", "46", "2", "without the authorisation"], ["ai-act", "99", "6", "is lower"], ["ai-act", "4a", "1", "exceptionally"],
    ["ai-act", "62", "2", "reducing those fees"], ["ai-act", "75a", "3", "no obligation"], ["cra", "13", "8", "less than five years"], ["cra", "27", "9", "eliminates"], ["cra", "16", "2", "may be delayed"], ["cra", "17", "4", "increased liability"],
    ["cra", "33", "5", "simplified"], ["cra", "30", "2", "lower than 5 mm"], ["machinery", "10", "7", "However"], ["machinery", "52", "2", "remain valid"], ["machinery", "25c", "4", "valid only"]];
  for (const [name, n, paragraph, part] of cases) has(get(name, n), paragraph, part);
  const found = s => passages(`1. ${s}`).length === 1;
  for (const s of ["It exempts B.", "All, except B.", "This excludes B.", "Notwithstanding A, B applies.", "All bodies other than B.", "It applies only where B.", "No fines apply.", "It is deemed to comply.", "It applies insofar as B."]) assert.ok(found(s), s);
  assert.ok(!found("Manufacturers shall draw up documentation in exceptional quality."));
});
test("the standing texts never deny exceptions", () => {
  for (const s of [NOTE, NOT_SUMMARISED, NOTHING_FOUND]) assert.match(s, /Read (exception_passages and )?verbatim_text\.$/);
  assert.match(NOTE, /may be incomplete.*An empty list means only that the search found nothing\./);
  assert.match(NOT_SUMMARISED, /does not mean that there are none/);
  assert.match(NOTHING_FOUND, /does not prove that there are none/);
  assert.equal(written("None stated in the article."), "");
  assert.equal(written("None stated in the article; paragraph 1 allows B."), "Paragraph 1 allows B.");
});
test("a new paragraph starts without a point and without the previous sentence", () => {
  const place = t => passages(t).map(p => [p.paragraph, p.point, p.text]);
  assert.deepEqual(place("1. A:\n  (a) x\n2. Unless B."), [["2", null, "Unless B."]]);
  assert.deepEqual(place("1. A\n2. unless B."), [["2", null, "unless B."]]);
  assert.deepEqual(place("1. A.\n7. Unless B.\n2. Unless C."), [["1", null, "7. Unless B."], ["2", null, "Unless C."]]);
  assert.deepEqual(place("1. A:\n(14)\n  x;\n(14a)\n  y unless z."), [["1", "(14a)", "y unless z."]]);
  assert.match(NOTE, /TechCodex never concludes that an article has no exceptions\./);
  has(get("cra", "18"), "2", "shall not form part");
  has(get("ai-act", "9"), "3", "concern only");
  has(get("ai-act", "18"), "3", "as part of the documentation");
  has(get("ai-act", "50"), "4", "are limited to");
  has(get("ai-act", "25"), "2", "no longer be considered");
});
