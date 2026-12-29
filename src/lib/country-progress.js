// Answer per country from the official EU lists. Pure functions: the caller
// supplies the readings, the facts on freshness and the time of the question.
import { brief, evaluate } from "./freshness.js";
import { countryName, EU27 } from "./countries.js";

export const SINCE = "2026-12-28"; // first reading
export const OUTCOMES = {
  listed: "The country has at least one entry on this official list.",
  no_entry_found: "The list was read and holds no entry for this country. This does not show that nothing exists there.",
  not_verified: "The last reading is too old or the last attempt failed. Open the official list. Earlier entries are under lastKnown.",
};
export const SCOPE = "Covers five official EU lists only. It does not show national apps outside these lists, national law, launch plans or how much a service is used.";
export const CLAIMED = "Functions marked as claimed are stated by the country itself. Only certified functions rest on an assessment.";

const entry = ({ key, country, ...rest }) => rest;
export function states(readings, facts, now = Date.now()) {
  return readings.map(r => {
    const fact = facts?.find(f => f.id === r.id);
    // The page data and the facts come from one build. Anything else is no evidence.
    const checked = fact && fact.checkedAt === r.checkedAt ? evaluate(fact, now) : null;
    return { reading: r, current: checked?.status === "current", freshness: checked ? brief(checked) : { source: r.id, status: "unverified" } };
  });
}
export function perCountry(all, history, code) {
  const lists = all.map(({ reading: r, current, freshness }) => {
    const found = r.entries.filter(e => e.country === code).map(entry);
    const outcome = !current ? "not_verified" : found.length ? "listed" : "no_entry_found";
    return { id: r.id, title: r.title, outcome, meaning: OUTCOMES[outcome], checkedAt: r.checkedAt, status: freshness.status, official: r.official,
      ...(current ? { entries: found } : { lastKnown: found }) };
  });
  return { country: code, name: countryName(code), lists, observedSince: SINCE,
    changes: history.filter(h => h.country === code).slice(-20).reverse() };
}
export function overview(all) {
  return {
    lists: all.map(({ reading: r, current, freshness }) => ({ id: r.id, title: r.title, checkedAt: r.checkedAt, status: freshness.status, official: r.official,
      // A count is a statement about now, so it needs a current reading.
      countriesListed: current ? EU27.filter(c => r.entries.some(e => e.country === c)).length : null })),
    countries: [...EU27].sort((a, b) => countryName(a) < countryName(b) ? -1 : 1).map(code => ({ country: code, name: countryName(code),
      ...Object.fromEntries(all.map(({ reading: r, current }) => [r.id, !current ? "not_verified" : r.entries.some(e => e.country === code) ? "listed" : "no_entry_found"])) })),
  };
}
