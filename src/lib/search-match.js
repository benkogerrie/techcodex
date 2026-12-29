// A result can rank first and still not cover the question. This says which words of
// the question a result really contains.
import { EQUAL } from "./search-terms.js";

const FUNCTION = ("a an and any are as at be been by can could did do does for from had has have how i if in into is it its may me must my need no not of on or our shall should so some than that the their them then there these they this those to under up us use was we were what when where which who whom whose why will with would you your " +
  "about after all also before between both during each every per de het een en van voor in op is zijn wat welke wanneer hoe moet mag").split(" ");
// Words of every law. They do not show the subject, but they do help the ranking.
const STOP = new Set([...FUNCTION, ...("eu european union law rule regulation directive act article art annex section paragraph requirement apply applicable application applicability date start allow mean definition verordening richtlijn geldt").split(" ")]);

export const stem = w => {
  if (/\d/.test(w)) return w.replace(",", ".");
  if (w.length > 4 && /(ies|ied)$/.test(w)) return w.slice(0, -3) + "y";
  if (w.length > 4 && /(ss|x|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && /[^sui]s$/.test(w)) w = w.slice(0, -1);
  if (w.length > 5 && /ing$/.test(w)) w = w.slice(0, -3);
  else if (w.length > 4 && /ed$/.test(w)) w = w.slice(0, -2);
  return w.length > 4 ? w.replace(/e$/, "") : w;
};
const STOP_STEMS = new Set([...STOP].map(stem));
export const FUNCTION_STEMS = new Set(FUNCTION.map(stem));
export const words = text => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().match(/\d+[.,]\d+|[\p{L}\p{N}]+/gu) ?? [];

/** Main words of a question, as typed, with the form used for comparison. */
export function mainTerms(query) {
  const out = new Map();
  for (const w of words(query)) {
    const s = stem(w);
    if (w.length < 2 || STOP.has(w) || STOP_STEMS.has(s) || out.has(s)) continue;
    out.set(s, w);
  }
  return out;
}

const equal = new Map(Object.entries(EQUAL).map(([k, v]) => [stem(k), v.split("|").map(p => words(p).map(stem).filter(s => s.length > 1 && !FUNCTION_STEMS.has(s)))]));
/** Words or phrases with the same meaning. Each stands for the word. */
export const equals = s => equal.get(s) ?? [];

const plain = text => words(text).map(stem);
/** The words of a text, and the text itself for phrases: "light means of transport" must stand together. */
export const wordSet = text => {
  const list = plain(text), set = new Set(list);
  set.text = ` ${list.filter(s => s.length > 1 && !FUNCTION_STEMS.has(s)).join(" ")} `;
  return set;
};
const holds = (set, phrase) => phrase.length === 1 ? set.has(phrase[0]) : set.text.includes(` ${phrase.join(" ")} `);
/** Cheap test on plain lower-case text: false means that some main word is certainly absent. */
export const mayContainAll = (terms, text) => [...terms.keys()].every(s => equals(s).length || text.includes(s.slice(0, 4)) || /[.]/.test(s));
export const missing = (terms, set) => [...terms].filter(([s]) => !set.has(s) && !equals(s).some(p => holds(set, p))).map(([, w]) => w);

const LIMITS = "TechCodex covers a selection of EU law. No match is not a finding that no rule exists. Check the official source.";
/** Summary for the whole answer. `hits` carry missingTerms. `lower` are complete results below the limit. */
export function summarise(terms, hits, lower = [], laws = []) {
  const total = terms.size;
  const law = laws.length ? { namedLaws: laws } : {};
  const covered = laws.length ? "TechCodex does cover the law that you name (namedLaws), but not every part of it. " : "";
  if (!total) return { level: "not_assessed", ...law, note: "The question has no distinctive word, so the results could not be compared with it. Add the law, the product or the subject. " + LIMITS };
  if (!hits.length) return { level: "none", ...law, note: `No result. ${covered || "The subject may be outside TechCodex. "}${LIMITS}` };
  const best = hits.reduce((a, b) => b.missingTerms.length < a.missingTerms.length ? b : a);
  const lacks = best.missingTerms, mainWords = [...terms.values()];
  if (!lacks.length) return { level: "all_words", mainWords, ...law,
    note: "At least one result contains all main words. missingTerms on a result lists the words that it lacks. This is a match on words only. The text can merely mention the subject, or name a law that TechCodex does not cover. Read it before you use it." };
  const weak = lacks.length / total >= 0.5;
  return { level: weak ? "few_words" : "some_words", mainWords, ...law, bestResult: best.title, missingFromBestResult: lacks,
    ...(lower.length && { lowerResultsWithAllWords: lower.slice(0, 3).map(h => ({ title: h.title, snippet: h.snippet, module: h.module.slug, html: h.html })) }),
    note: `No result shown contains all main words. The best one lacks: ${lacks.join(", ")}. ` +
      covered +
      (weak ? "The results may be about something else, whatever their score. A result in other words can still be right. Use one only if its text is about your subject. Otherwise say that TechCodex did not answer the question. "
        : "Read it before you use it. The subject may be outside TechCodex. ") +
      (lower.length ? "Results further down contain all words, see lowerResultsWithAllWords. " : "") + LIMITS };
}
