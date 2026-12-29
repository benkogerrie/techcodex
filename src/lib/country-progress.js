// Answers and public texts per country from the official EU lists. Pure functions:
// the caller supplies the readings, the facts on freshness and the time.
import { brief, evaluate } from "./freshness.js";
import { countryName, EU27 } from "./countries.js";

export const SINCE = "2026-12-28"; // first reading
export const OUTCOMES = {
  listed: "The country has at least one entry on this official list. For wallets, at least one version has the status active.",
  listed_other_status: "The country is on this list, but no wallet version has the status active. Read the status of each version in the official list. TechCodex draws no conclusion from it.",
  no_entry_found: "The list was read and holds no entry for this country. This does not show that nothing exists there.",
  not_verified: "The last reading is too old or the last attempt failed. Open the official list. Entries from the last good reading are under lastKnown. An empty lastKnown proves nothing.",
};
export const SCOPE = "Covers five official EU lists only. It does not show national apps outside these lists, national law, launch plans or how much a service is used.";
export const CLAIMED = "Functions marked as claimed are stated by the country itself. Only certified functions rest on an assessment.";
export const PUBLISHER = "Names and notes are text from the country or the publisher. TechCodex did not verify them.";
export const CHANGES = "Changes run from the first reading to the last good reading of each list (checkedAt), not to today.";
const SHOWN = 20, NAMES = 60;

const byName = [...EU27].sort((a, b) => countryName(a) < countryName(b) ? -1 : 1);
const entry = ({ key, country, ...rest }) => rest;
const isActive = e => !e.versions || e.versions.some(v => v.status === "active");
/** What a reading says about a country, before asking whether the reading is current. */
const found = entries => !entries.length ? "no_entry_found" : entries.some(isActive) ? "listed" : "listed_other_status";
const others = r => [...new Set(r.entries.map(e => e.country))].filter(c => !EU27.includes(c)).sort();
export const failed = r => !!r.lastError && !(Date.parse(r.lastError.at) < Date.parse(r.checkedAt));

const short = v => ({ version: v.version, status: v.status, functions: v.functions, claimed: v.claimed.length, certified: v.certified.length });
const compact = ({ key, ...part }) => part.versions ? { ...part, versions: part.versions.map(short) } : part;
const moved = (word, a = [], b = []) => [[b.filter(x => !a.includes(x)), "added"], [a.filter(x => !b.includes(x)), "removed"]]
  .filter(([names]) => names.length).map(([names, verb]) => `${word} functions ${verb}: ${names.join(", ")}`);
/** Name every difference, also where the counts stay equal. */
function differences(before = {}, after = {}, fields = []) {
  const plain = fields.filter(f => f !== "versions").map(f => `${f} from ${before[f] ?? "none"} to ${after[f] ?? "none"}`);
  if (!fields.includes("versions")) return plain;
  const old = new Map((before.versions ?? []).map(v => [v.version, v])), now = new Map((after.versions ?? []).map(v => [v.version, v]));
  return [...plain, ...[...now.values()].flatMap(v => {
    const o = old.get(v.version);
    if (!o) return [`added ${version(v)}`];
    const found = [...["status", "provider"].filter(f => o[f] !== v[f]).map(f => `${f} from ${o[f] ?? "none"} to ${v[f] ?? "none"}`),
      ...moved("claimed", o.claimed, v.claimed), ...moved("certified", o.certified, v.certified), ...(o.note !== v.note ? ["note rewritten"] : [])];
    return found.length ? [`version ${v.version}: ${found.join("; ")}`] : JSON.stringify(o) === JSON.stringify(v) ? [] : [`version ${v.version}: other details changed`];
  }), ...[...old.values()].filter(o => !now.has(o.version)).map(o => `removed ${version(o)}`)];
}
export const change = ({ before, after, ...h }) => ({ ...h, ...(before && { before: compact(before) }), ...(after && { after: compact(after) }),
  ...(h.change === "changed" && { differences: differences(before, after, h.fields) }) });

export function states(readings, facts, now = Date.now()) {
  return readings.map(r => {
    const fact = facts?.find(f => f.id === r.id);
    // The page data and the facts come from one build. Anything else is no evidence.
    const checked = fact && fact.checkedAt === r.checkedAt ? evaluate(fact, now) : null;
    return { reading: r, current: checked?.status === "current", freshness: checked ? brief(checked) : { source: r.id, status: "unverified" } };
  });
}
export function perCountry(all, history, code) {
  // An entry that moved to another country concerns both.
  const mine = history.filter(h => [h.country, h.before?.country].includes(code));
  return { country: code, name: countryName(code),
    lists: all.map(({ reading: r, current, freshness }) => {
      const entries = r.entries.filter(e => e.country === code), outcome = current ? found(entries) : "not_verified";
      return { id: r.id, title: r.title, outcome, meaning: OUTCOMES[outcome], checkedAt: r.checkedAt, status: freshness.status, official: r.official,
        [current ? "entries" : "lastKnown"]: entries.map(entry) };
    }),
    firstReading: SINCE, changesMeaning: CHANGES, changesTotal: mine.length, changes: mine.slice(-SHOWN).reverse().map(change) };
}
export function overview(all) {
  return {
    lists: all.map(({ reading: r, current, freshness }) => ({ id: r.id, title: r.title, checkedAt: r.checkedAt, status: freshness.status, official: r.official,
      // A count is a statement about now, so it needs a current reading.
      countriesListed: current ? EU27.filter(c => found(r.entries.filter(e => e.country === c)) === "listed").length : null,
      alsoListsOutsideEU: current ? others(r) : null })),
    // Names in the same answer. Otherwise "listed" reads as the end of the search.
    entries: Object.fromEntries(all.filter(s => s.current).map(({ reading: r }) => [r.id, { total: r.entries.length,
      shown: r.entries.slice(0, NAMES).map(e => ({ country: e.country, name: e.name, ...(e.versions && { statuses: [...new Set(e.versions.map(v => v.status))] }) })) }])),
    more: "A name shows only that the entry is on that list. Statuses are the words of the list, and only active means in force. Call again with country for the status of each version, the last known entries of a list that is not verified, and the changes.",
    countries: byName.map(code => ({ country: code, name: countryName(code),
      ...Object.fromEntries(all.map(({ reading: r, current }) => [r.id, current ? found(r.entries.filter(e => e.country === code)) : "not_verified"])) })),
  };
}

/** Static view for the site. It cannot know the time of reading, so it carries
 *  dates and any failure known at build time. */
export function publicView(readings, history) {
  return {
    howToRead: [
      "\"No entry found\" means that the official list held no entry for that country when it was read. It does not mean that nothing exists there.",
      SCOPE, CLAIMED, PUBLISHER,
      "Compare the date of each reading with today. A reading older than 48 hours needs a check at the official list. get_country_progress does this for you.",
    ],
    maxAgeHours: 48,
    outcomes: { listed: OUTCOMES.listed, listed_other_status: OUTCOMES.listed_other_status, no_entry_found: OUTCOMES.no_entry_found },
    lists: readings.map(r => ({ id: r.id, title: r.title, checkedAt: r.checkedAt, official: r.official, lastAttemptFailed: failed(r), ...(failed(r) && { lastError: r.lastError }),
      countriesListed: failed(r) ? null : EU27.filter(c => found(r.entries.filter(e => e.country === c)) === "listed").length,
      alsoListsOutsideEU: others(r) })),
    countries: byName.map(code => ({ country: code, name: countryName(code), lists: readings.map(r => {
      const entries = r.entries.filter(e => e.country === code);
      return { id: r.id, readAt: r.checkedAt, outcomeAtReading: found(entries), ...(failed(r) ? { lastAttemptFailed: true, lastKnown: entries } : { entries }) };
    }) })),
    firstReading: SINCE, changesMeaning: CHANGES, changes: [...history].reverse().map(change),
  };
}
const version = v => `version ${v.version} (${v.status}): ${Array.isArray(v.claimed) ? v.claimed.length : v.claimed} of ${v.functions} functions claimed, ${Array.isArray(v.certified) ? v.certified.length : v.certified} certified`;
export const detail = e => [e.type, ...(e.versions ?? []).map(version)].filter(Boolean).join(". ");
const verbs = { added: "listed", removed: "no longer listed", changed: "changed" };
export function changeText(h) {
  const part = p => (p?.versions ?? []).map(version).join("; ");
  const what = h.change === "changed" ? h.differences.join(". ") : (h.change === "removed" && part(h.before) ? "last seen as " : "") + part(h.after ?? h.before);
  return `${countryName(h.country)}: ${h.name} ${verbs[h.change] ?? h.change}${what ? `, ${what}` : ""}`;
}
export const outside = l => l.alsoListsOutsideEU.length ? `Also lists ${l.alsoListsOutsideEU.map(countryName).join(", ")}, outside the EU.` : "";
/** Neutral: an unfamiliar status is repeated, not interpreted. */
export const label = (outcome, entries) => outcome === "listed" ? "Listed" : outcome === "no_entry_found" ? "No entry"
  : "Listed, status " + [...new Set(entries.flatMap(e => (e.versions ?? []).map(v => v.status ?? "unknown")))].join(" and ");
const safe = v => String(v).replace(/\s+/g, " ").replace(/&/g, "&amp;").replace(/[\\|<>[\]*_`]/g, "\\$&");
export function markdown(d) {
  return [
    `# ${d.title}`, "", d.description, "", ...d.howToRead.map(t => `- ${t}`), "",
    `Ask for the state now with the MCP tool \`${d.check.tool}\` at ${d.check.mcp}, arguments \`${JSON.stringify(d.check.arguments)}\`.`, "",
    `[JSON](${d.json}) · [HTML](${d.html})`, "", "## Lists", "",
    ...d.lists.map(l => `- [${l.title}](${l.official}), read ${l.checkedAt}. ${l.lastAttemptFailed ? `NOT VERIFIED: a later attempt failed on ${l.lastError.at}. ` : ""}${outside(l)}`.trimEnd()), "",
    "## Countries", "",
    ...d.countries.flatMap(c => [`### ${c.name} (${c.country})`, "", ...c.lists.map((l, i) => {
      const entries = l.entries ?? l.lastKnown;
      const state = (l.outcomeAtReading === "no_entry_found" ? "no entry found" : l.outcomeAtReading === "listed" ? "" : safe(label(l.outcomeAtReading, entries)).toUpperCase() + ": ") + entries.map(e => safe(e.name) + (detail(e) ? ` (${safe(detail(e))})` : "")).join("; ");
      return `- ${d.lists[i].title}: ${l.lastAttemptFailed ? `NOT VERIFIED, last attempt failed. Last known on ${l.readAt.slice(0, 10)}: ` : ""}${state}`;
    }), ""]),
    "## Changes", "", d.changesMeaning, "", ...(d.changes.length ? d.changes.map(h => `- ${h.at.slice(0, 10)} ${safe(changeText(h))} (${h.list})`) : [`No change found between ${d.firstReading} and these readings.`]), "",
    d.disclaimer, "",
  ].join("\n");
}
