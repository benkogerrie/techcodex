import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { markExtracts, NOTE_CUT, NOTE_FULL } from "../src/lib/extracts.js";

const law = name => JSON.parse(readFileSync(new URL(`../src/data/${name}/articles.json`, import.meta.url))).articles;
const point = (a, n) => a.key_points.find(p => p.paragraph === n);
const make = (text, points) => markExtracts({ verbatim_text: "Article 1\nTitle\n" + text, key_points: points, last: 1 });

test("a complete paragraph is complete, a shortened one says so", () => {
  const a = make("1.\nA body shall apply.\n2.\nIt shall not advise.\nThis applies to consultancy.\n3.\nEnd.", [["1", "A body shall apply."], ["2", "It shall not advise."], ["3", "End."]].map(([paragraph, text]) => ({ paragraph, text })));
  assert.deepEqual(a.key_points.map(p => p.truncated), [false, true, false]);
  assert.equal(point(a, "2").text, "It shall not advise. …");
  assert.equal(a.key_points_note, NOTE_CUT);
  assert.deepEqual(Object.keys(a), ["verbatim_text", "key_points_note", "key_points", "last"]);
  assert.equal(make("1.\nEnd.", [{ paragraph: "1", text: "End." }]).key_points_note, NOTE_FULL);
});
test("text without numbers and labels that cannot be found stay on the safe side", () => {
  assert.equal(make("All of it.\nMore.", [{ paragraph: null, text: "All of it. More." }]).key_points[0].truncated, false);
  assert.equal(make("All of it.\nMore.", [{ paragraph: null, text: "All of it. …" }]).key_points[0].text, "All of it. …");
  assert.equal(make("1.\nEnd.", [{ paragraph: "7", text: "End." }]).key_points[0].truncated, true);
  // An unnumbered point next to numbered ones cannot be placed.
  assert.equal(make("1.\nEnd.", [{ paragraph: null, text: "1. End." }, { paragraph: "1", text: "End." }]).key_points[0].truncated, true);
  const none = { verbatim_text: "x" };
  assert.equal(markExtracts(none), none);
});
test("in every published law a point counts as complete only if nothing follows it", () => {
  const flat = s => s.replace(/\s+/g, " ").trim();
  for (const name of ["cra", "ai-act"]) {
    const articles = law(name), before = JSON.stringify(articles), marked = articles.map(markExtracts);
    assert.equal(JSON.stringify(articles), before);
    let cut = 0, full = 0;
    for (const a of marked) {
      const text = flat(a.verbatim_text);
      for (const [i, p] of (a.key_points ?? []).entries()) {
        const next = a.key_points[i + 1]?.paragraph;
        if (p.truncated) { cut++; assert.ok(p.text.endsWith("…")); continue; }
        full++;
        // Independent of the implementation: the complete point must run up to the next label or the end.
        const tail = p.paragraph == null ? flat(p.text) : `${p.paragraph}. ${flat(p.text)}`;
        assert.ok(next == null ? text.endsWith(tail) : text.includes(`${tail} ${next}. `), `${name} ${a.article_number}(${p.paragraph})`);
      }
    }
    console.log(name, "complete", full, "shortened", cut);
    assert.ok(cut > 100 && full > 100);
  }
  const ban = markExtracts(law("cra").find(a => a.article_number === "39"));
  assert.equal(point(ban, "4").truncated, true);
  assert.equal(point(ban, "2").truncated, false);
  assert.match(ban.verbatim_text, /consultancy services/);
});
