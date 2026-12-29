// The readings of the official EU lists and their public view for the site.
import certified from "../../data/progress/eudi-certified-wallets.json";
import candidates from "../../data/progress/eudi-candidate-wallets.json";
import assessors from "../../data/progress/eudi-wallet-assessors.json";
import bodies from "../../data/progress/cra-notified-bodies.json";
import authorities from "../../data/progress/cra-notifying-authorities.json";
import changes from "../../data/progress/history.json";
import { CLAIMED, SCOPE, SINCE } from "./country-progress.js";
import { countryName, EU27 } from "./countries.js";
import { SITE } from "../data/site";

export type Version = { version: string; status: string; provider: string | null; functions: number; claimed: string[]; certified: string[]; note: string | null };
export type Entry = { key: string; country: string; name: string; type?: string; versions?: Version[] };
export type Reading = { id: string; title: string; checkedAt: string; official: string; meaning: string; entries: Entry[]; lastError?: { at: string; message: string } };
export type Change = { at: string; list: string; country: string; name: string; change: string };
export const readings = [certified, candidates, assessors, bodies, authorities] as unknown as Reading[];
export const history = changes as unknown as Change[];
export const day = (v: string) => v.slice(0, 10);
export const detail = (e: Entry) => [e.type, ...(e.versions ?? []).map(v => `version ${v.version}: ${v.claimed.length} of ${v.functions} functions claimed, ${v.certified.length} certified`)].filter(Boolean).join(". ");

export function progressList() {
  const url = SITE.url + "/progress";
  return {
    title: "EU digital wallets and Cyber Resilience Act bodies per country",
    description: "Which of the 27 EU countries appear on five official lists: certified and candidate digital identity wallets, bodies that may certify them, and authorities and notified bodies under the Cyber Resilience Act.",
    howToRead: [
      "\"No entry found\" means that the official list held no entry for that country when it was read. It does not mean that nothing exists there.",
      SCOPE, CLAIMED,
      "Compare the date of each reading with today. A reading older than 48 hours needs a check at the official list. get_country_progress does this for you.",
    ],
    observedSince: SINCE,
    check: { tool: "get_country_progress", mcp: SITE.url + "/mcp", arguments: { country: "CZ" } },
    html: url, md: url + ".md", json: url + ".json", disclaimer: SITE.disclaimer,
    maxAgeHours: 48,
    lists: readings.map(r => ({ id: r.id, title: r.title, checkedAt: r.checkedAt, official: r.official, ...(r.lastError && { lastError: r.lastError }) })),
    countries: [...EU27].sort((a, b) => countryName(a) < countryName(b) ? -1 : 1).map(code => ({ country: code, name: countryName(code),
      lists: readings.map(r => ({ id: r.id, entries: r.entries.filter(e => e.country === code) })) })),
    changes: [...history].reverse(),
  };
}
export type ProgressList = ReturnType<typeof progressList>;
const cell = (v: string) => v.replace(/\s+/g, " ").replace(/[\\|<>[\]*_`]/g, "\\$&");
export function progressMarkdown(d: ProgressList): string {
  return [
    `# ${d.title}`, "", d.description, "", ...d.howToRead.map(t => `- ${t}`), "",
    `Ask for the state now with the MCP tool \`${d.check.tool}\` at ${d.check.mcp}, arguments \`${JSON.stringify(d.check.arguments)}\`.`, "",
    `[JSON](${d.json}) · [HTML](${d.html})`, "", "## Lists", "",
    ...d.lists.map(l => `- [${l.title}](${l.official}), read ${l.checkedAt}${l.lastError ? `. A later attempt failed on ${l.lastError.at}` : ""}`), "",
    "## Countries", "",
    ...d.countries.flatMap(c => [`### ${c.name} (${c.country})`, "", ...c.lists.map((l, i) => `- ${d.lists[i].title}: ` +
      (l.entries.length ? l.entries.map(e => cell(e.name) + (detail(e) ? ` (${cell(detail(e))})` : "")).join("; ") : "no entry found")), ""]),
    "## Changes", "", ...(d.changes.length ? d.changes.map(h => `- ${day(h.at)} ${countryName(h.country)}: ${cell(h.name)} ${h.change} (${h.list})`) : [`No change observed since ${d.observedSince}.`]), "",
    d.disclaimer, "",
  ].join("\n");
}
