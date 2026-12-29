// Order of search results: BM25 over whole words. A rare word counts for more than a
// common one, repeats count for less each time, and a long text gets no advantage.
import { FUNCTION_STEMS as STOP_STEMS, stem, words } from "./search-match.js";
import { LAWS, SAME } from "./search-terms.js";

const K = 1.2, B = 0.6, FIELD = { title: 3, body: 1 };
const LAW_ELSEWHERE = 0.35, SYNONYM = 0.6, PREFIX = 0.5, DATED = 1.5, TITLE_FIT = 0.3, NAMED = 120, SPREAD = 0.6;
const same = new Map(Object.entries(SAME).map(([k, v]) => [stem(k), [...new Set(words(v).map(stem))].filter(s => !STOP_STEMS.has(s))]));
// These name a law and a subject. They keep their weight.
const CONTENT = new Set(["svhc", "battery", "machinery", "packaging", "system", "model", "tool"].map(stem));
const usable = s => s.length > 1 || /\d/.test(s);

/** docs: { title, body, module, weight? } in a fixed order. */
export function buildRanker(docs) {
  const postings = new Map(), titles = docs.map(d => [...new Set(words(d.title).map(stem))].filter(s => usable(s) && !STOP_STEMS.has(s))), length = new Float64Array(docs.length);
  docs.forEach((d, i) => {
    const seen = new Map();
    for (const [field, weight] of Object.entries(FIELD))
      for (const w of words(d[field])) {
        const s = stem(w);
        if (STOP_STEMS.has(s) || !usable(s)) continue;
        length[i] += field === "body" ? 1 : 0;
        seen.set(s, (seen.get(s) ?? 0) + weight);
      }
    for (const [s, tf] of seen) (postings.get(s) ?? postings.set(s, []).get(s)).push(i, tf);
  });
  const average = length.reduce((a, b) => a + b, 0) / docs.length;
  const vocabulary = [...postings.keys()];
  const idf = s => { const n = (postings.get(s)?.length ?? 0) / 2; return Math.log(1 + (docs.length - n + 0.5) / (n + 0.5)); };

  /** Alternatives for one word of the question, each with a weight. */
  const variants = (s, raw) => {
    const out = new Map([[s, 1]]);
    for (const a of same.get(s) ?? []) if (!out.has(a)) out.set(a, SYNONYM);
    // An unknown word can be the start of a longer one. Known words are taken as they are.
    if (raw.length >= 5 && !/\d/.test(raw) && !postings.has(s)) for (const v of vocabulary) if (v.startsWith(raw) && !out.has(v)) out.set(v, PREFIX);
    return out;
  };

  return function scores(query) {
    const lower = query.toLowerCase(), total = new Float64Array(docs.length), found = new Uint8Array(docs.length);
    const terms = new Map(words(query).map(w => [stem(w), w]).filter(([s]) => usable(s) && !STOP_STEMS.has(s)));
    const named = LAWS.map(([re, slug]) => [re.exec(lower)?.[0], slug]).filter(([text]) => text);
    const laws = named.map(([, slug]) => slug);
    // The law is a filter. Its name must not also lift every text that repeats the name.
    const names = new Set(named.flatMap(([text]) => words(text).map(stem)));
    const lawOnly = [...terms.keys()].every(t => names.has(t));
    if (!lawOnly) for (const n of names) if (!CONTENT.has(n)) terms.delete(n);
    let best = 0;
    for (const [t, raw] of terms) {
      const perDoc = new Map();
      const known = Math.max(...[...variants(t, raw)].map(([v, w]) => {
        const list = postings.get(v);
        if (!list) return 0;
        const weight = w * idf(v);
        for (let p = 0; p < list.length; p += 2) {
          const i = list[p], tf = list[p + 1], sat = tf * (K + 1) / (tf + K * (1 - B + B * length[i] / average));
          if (weight * sat > (perDoc.get(i) ?? 0)) perDoc.set(i, weight * sat);
        }
        return weight;
      }));
      best += known * (K + 1);
      for (const [i, s] of perDoc) { total[i] += s; found[i]++; }
    }
    const dated = /\b(when|deadline|deadlines|date|dates|timeline|wanneer|vanaf|termijn)\b/.test(lower);
    // "article 14" or "annex III" names a place in a law. Go there first.
    const article = /\b(?:article|art|artikel)\.?\s*(\d+[a-z]?)\b/.exec(lower)?.[1];
    const annex = /\b(?:annex|bijlage)[\s-]+([ivxl]+)\b/.exec(lower)?.[1];
    return total.map((s, i) => {
      if (!s) return 0;
      const d = docs[i];
      let v = s / best * 200 * (d.weight ?? 1) * (1 - SPREAD + SPREAD * found[i] / terms.size);
      if (laws.length && !laws.includes(d.module)) v *= LAW_ELSEWHERE;
      if (dated && d.dated) v *= DATED;
      const title = titles[i];
      if (title.length) v += v * TITLE_FIT * title.filter(t => terms.has(t)).length / title.length;
      if (lawOnly && d.whole && laws.includes(d.module)) v += NAMED;
      if ((article && d.place === `article-${article}`) || (annex && d.place === `annex-${annex}`)) v += laws.length && !laws.includes(d.module) ? 0 : NAMED;
      else if (article && new RegExp(`^(ppwr |rohs )?art(icle|\\.) ${article}\\b`).test(d.cites ?? "") && !(laws.length && !laws.includes(d.module))) v += NAMED / 2;
      return v;
    });
  };
}
