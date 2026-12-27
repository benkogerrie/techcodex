#!/usr/bin/env node
/**
 * Build slim Worker indexes for Module 10 from source.json.
 * Does not import source.json into the Worker — only term/keyword indexes.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = JSON.parse(
  readFileSync(join(ROOT, "src/data/data-act/source.json"), "utf8"),
);

function slug(term) {
  return term
    .toLowerCase()
    .replace(/['’‘]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const EXTRA_ALIASES = {
  5: ["IoT", "IoT product", "connected products"],
  6: ["related services"],
  8: ["cloud", "cloud service", "cloud computing"],
  10: ["DGA data intermediation"],
  25: ["SME", "small enterprises"],
  26: ["micro-enterprise", "micro enterprise"],
  31: ["virtual assistant"],
  33: ["on premises ICT", "on-premise"],
  34: ["cloud switching", "portability", "switch"],
  35: ["egress", "egress charges"],
  36: ["switching fee", "switching fees"],
  39: ["smart contracts"],
  41: ["open interoperability specifications"],
  42: ["common specification"],
  43: ["harmonized standard", "harmonised standards"],
};

function aliasesFor(def) {
  const aliases = new Set();
  const s = slug(def.term);
  aliases.add(`art-2-${def.number}`);
  aliases.add(s);
  if (def.term.endsWith("s")) aliases.add(def.term.slice(0, -1));
  for (const extra of EXTRA_ALIASES[def.number] ?? []) aliases.add(extra);
  return [...aliases];
}

const definitions = SOURCE.article_2_definitions.definitions.map((d) => ({
  number: String(d.number),
  label: `(${d.number})`,
  term: d.term,
  aliases: aliasesFor(d),
}));

const art13 = SOURCE.verbatim_articles.art_13;
function extractLetterPoints(text, startMarker, endMarker) {
  const start = text.indexOf(startMarker);
  const end = endMarker ? text.indexOf(endMarker, start + startMarker.length) : text.length;
  const slice = text.slice(start, end === -1 ? undefined : end);
  const matches = [...slice.matchAll(/\(([a-g])\)\n([^\n]+(?:\n(?!\([a-g]\)|\d\.)[^\n]+)*)/g)];
  return matches.map((m) => ({
    point: m[1],
    text: m[2].replace(/\n/g, " ").trim(),
  }));
}

const blacklist = extractLetterPoints(
  art13,
  "if its object or effect is to:\n(a)",
  "\n5. A contractual term shall be presumed",
);
const greylist = extractLetterPoints(
  art13,
  "shall be presumed to be unfair for the purposes of paragraph 3 if its object or effect is to:\n(a)",
  "\n6. A contractual term shall be considered",
);

if (blacklist.length !== 3) {
  throw new Error(`Art. 13(4) blacklist expected 3, got ${blacklist.length}`);
}
if (greylist.length !== 7) {
  throw new Error(`Art. 13(5) greylist expected 7, got ${greylist.length}`);
}

const chapters = SOURCE.chapters.map((c) => ({
  chapter: c.chapter,
  title: c.title,
  articles: c.articles,
}));

const articlesIndex = SOURCE.articles_index.map((a) => ({
  article: a.article,
  chapter: a.chapter,
  title: a.title,
}));

const obligationPoints = (key) =>
  SOURCE.core_obligations[key].points.map((p) => ({
    ref: p.ref,
    point: p.point,
  }));

const slim = {
  timeline: SOURCE.timeline.map((t) => ({
    date: t.date,
    provision: t.provision,
    event: t.event,
    kind: t.kind,
  })),
  relative_deadlines: SOURCE.relative_deadlines.map((d) => ({
    provision: d.provision,
    rule: d.rule,
  })),
  definitions: definitions.map(({ number, label, term, aliases }) => ({
    number,
    label,
    term,
    aliases,
  })),
  chapters,
  articles_index: articlesIndex,
  chapter_II: obligationPoints("chapter_II"),
  chapter_III: obligationPoints("chapter_III"),
  chapter_IV: obligationPoints("chapter_IV"),
  chapter_V: obligationPoints("chapter_V"),
  chapter_VI: obligationPoints("chapter_VI"),
  chapter_VII: obligationPoints("chapter_VII"),
  chapter_VIII: obligationPoints("chapter_VIII"),
  chapter_IX: obligationPoints("chapter_IX"),
  art_13_blacklist: blacklist,
  art_13_greylist: greylist,
  related_acts: SOURCE.metadata.acts_based_on_or_completing.map((a) => ({
    celex: a.celex,
    kind: a.kind,
    date: a.date,
    title: a.title,
  })),
  english_corrigendum: {
    celex: "32023R2854R(01)",
    effect:
      'Art. 48: point number in the added Annex I point to Directive (EU) 2020/1828: for "68." read "(69)".',
  },
};

const dir = join(ROOT, "src/data/data-act");
writeFileSync(join(dir, "definitions-index.json"), `${JSON.stringify(definitions, null, 2)}\n`);
writeFileSync(join(dir, "slim-index.json"), `${JSON.stringify(slim, null, 2)}\n`);
console.log(
  `Wrote ${definitions.length} definitions, timeline ${slim.timeline.length}, relative ${slim.relative_deadlines.length}, blacklist ${blacklist.length}, greylist ${greylist.length}`,
);
