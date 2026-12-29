// Order of search results: BM25 over whole words. A rare word counts for more than a
// common one, repeats count for less each time, and a long text gets no advantage.
import { FUNCTION_STEMS as STOP_STEMS, equals, stem, words } from "./search-match.js";
import { LAWS, RELATED, SUBJECTS } from "./search-terms.js";

const K = 1.2, B = 0.6, FIELD = { title: 3, body: 1 };
const LAW_ELSEWHERE = 0.35, SUBJECT_ELSEWHERE = 0.8, SYNONYM = 0.6, PREFIX = 0.5, DATED = 1.5, DEFINES = 1.3, TITLE_FIT = 0.3, NAMED = 120, WHOLE = 300, SPREAD = 0.6;
const usable = s => s.length > 1 || /\d/.test(s);
const related = new Map(Object.entries(RELATED).map(([k, v]) => [stem(k), [...new Set(words(v).map(stem))].filter(s => usable(s) && !STOP_STEMS.has(s))]));
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii"];

/** Articles and annexes that the question names, such as "articles 13 and 14" or "annex 2". */
export function places(query) {
  const lower = query.toLowerCase(), out = new Set();
  for (const [, list] of lower.matchAll(/\b(?:articles?|arts?|artikel(?:en)?)\.?\s*(\d+[a-z]?\b(?:\s*(?:,|and|en|&|or)\s*\d+[a-z]?\b)*)/g))
    for (const n of list.match(/\d+[a-z]?/g)) out.add(`article ${n}`);
  for (const [, n] of lower.matchAll(/\b(?:annex|bijlage)[\s-]+([ivx]+|\d{1,2})\b/g)) {
    const roman = /\d/.test(n) ? ROMAN[n - 1] : n;
    if (ROMAN.includes(roman)) out.add(`annex ${roman}`);
  }
  return out;
}

const plainNumber = query => query.replace(/\b[03](\d{4})[RL]0*(\d+)(-\d{8})?\b/gi, "$1/$2");
/** Laws that the question names, also by CELEX number. */
export function lawsIn(asked) {
  const query = plainNumber(asked);
  const found = LAWS.map(l => ({ ...l, text: l.name.exec(query)?.[0] })).filter(l => l.text);
  return found.some(l => !l.unless) ? found.filter(l => !l.unless) : found;
}

/** docs: { title, body, module, part, place, cites, whole, dated, weight } in a fixed order. */
export function buildRanker(docs) {
  const postings = new Map(), length = new Float64Array(docs.length);
  const content = text => words(text).map(stem).filter(s => usable(s) && !STOP_STEMS.has(s));
  const titles = docs.map(d => [...new Set(content(d.title))]);
  docs.forEach((d, i) => {
    const seen = new Map();
    for (const [field, weight] of Object.entries(FIELD))
      for (const s of content(d[field])) {
        length[i] += field === "body" ? 1 : 0;
        seen.set(s, (seen.get(s) ?? 0) + weight);
      }
    for (const [s, tf] of seen) (postings.get(s) ?? postings.set(s, []).get(s)).push(i, tf);
  });
  const average = length.reduce((a, b) => a + b, 0) / docs.length;
  const vocabulary = [...postings.keys()];
  const idf = s => { const n = (postings.get(s)?.length ?? 0) / 2; return Math.log(1 + (docs.length - n + 0.5) / (n + 0.5)); };

  /** Alternatives for one word: lists of words that count together, each with a weight. */
  const variants = (s, raw) => {
    const out = [[[s], 1]];
    for (const phrase of equals(s)) out.push([phrase, SYNONYM]);
    for (const a of related.get(s) ?? []) out.push([[a], SYNONYM]);
    // An unknown word can be the start of a longer one. Known words are taken as they are.
    if (raw.length >= 5 && !/\d/.test(raw) && !postings.has(s)) for (const v of vocabulary) if (v.startsWith(raw)) out.push([[v], PREFIX]);
    return out.filter(([phrase]) => phrase.every(w => postings.has(w)));
  };
  /** Points per record for one word, and the most that the word can give. */
  const points = options => {
    const best = new Map();
    let most = 0;
    for (const [phrase, w] of options) {
      const sum = new Map();
      for (const v of phrase) {
        const list = postings.get(v), weight = w * idf(v) / phrase.length;
        for (let p = 0; p < list.length; p += 2) {
          const i = list[p], tf = list[p + 1];
          sum.set(i, (sum.get(i) ?? 0) + weight * tf * (K + 1) / (tf + K * (1 - B + B * length[i] / average)));
        }
      }
      for (const [i, v] of sum) if (v > (best.get(i) ?? 0)) best.set(i, v);
      most = Math.max(most, phrase.reduce((a, v) => a + w * idf(v), 0) / phrase.length);
    }
    return { best, most };
  };

  return function scores(asked) {
    const query = lawsIn(asked).length ? plainNumber(asked) : asked;
    const total = new Float64Array(docs.length), found = new Uint16Array(docs.length);
    const named = lawsIn(query), wanted = places(query);
    const terms = new Map(words(query).map(w => [stem(w), w]).filter(([s]) => usable(s) && !STOP_STEMS.has(s)));
    // The law is a filter. Its name must not also lift every text that repeats the name.
    // It stays when no other word is known: then the law itself is the best answer.
    const names = new Set(named.flatMap(l => content(l.text)));
    const other = new Map([...terms].filter(([t]) => !names.has(t)).map(([t, raw]) => [t, variants(t, raw)]).filter(([, v]) => v.length));
    const lawOnly = named.length > 0 && !other.size;
    const used = lawOnly || !named.length ? new Map([...terms].map(([t, raw]) => [t, variants(t, raw)])) : other;
    let best = 0;
    for (const options of used.values()) {
      const p = points(options);
      best += p.most * (K + 1);
      for (const [i, s] of p.best) { total[i] += s; found[i]++; }
    }
    const here = d => !named.length || named.some(l => l.module === d.module && (!l.part || !d.part || l.part === d.part));
    const dated = /\b(when|deadlines?|dates?|timeline|wanneer|vanaf|termijn|ingangsdatum)\b/i.test(query);
    const subjects = named.length ? [] : SUBJECTS.filter(([re]) => re.test(query)).map(([, module]) => module);
    const defines = /\b(what (is|are|does)|definitions?|meaning|means?|define|betekent|betekenis|definitie|wat (is|zijn))\b/i.test(query);
    const cites = [...wanted].map(p => new RegExp(`^(ppwr |rohs )?${p.replace("article ", "art(icle|\\.) ")}\\b`));
    return total.map((s, i) => {
      const d = docs[i], inLaw = here(d);
      const place = !inLaw ? 0 : wanted.has(d.place) ? NAMED : cites.some(re => re.test(d.cites ?? "")) ? NAMED / 2 : 0;
      const whole = lawOnly && d.whole && inLaw ? WHOLE : 0;
      if (!s) return named.length ? place + whole : 0;
      let v = s / best * 200 * (d.weight ?? 1) * (1 - SPREAD + SPREAD * found[i] / used.size);
      if (!inLaw) v *= LAW_ELSEWHERE;
      else if (subjects.length && !subjects.includes(d.module)) v *= SUBJECT_ELSEWHERE;
      if (dated && d.dated) v *= DATED;
      if (defines && d.defines) v *= DEFINES;
      if (titles[i].length) v += v * TITLE_FIT * titles[i].filter(t => terms.has(t)).length / titles[i].length;
      return v + place + whole;
    });
  };
}
