// Public views of the reviewed lists of harmonised standards. One row per
// citation and unbroken listing period, for readers without MCP.
import { LAWS, REVIEWED, continuation } from "./verification/harmonised-standards.js";
import { SITE } from "../data/site";

type Citation = { celex: string; citation: string };
type Entry = { reference: string; publishedWith: string[]; restrictions: string[]; from: string; until: string | null; endedBy?: string };

const INFO = {
  ppe: {
    title: "Harmonised standards for personal protective equipment",
    subject: "helmets, safety footwear, gloves, eye, hearing, respiratory and fall protection and other personal protective equipment",
    end: "Entries without an end date had none published when the acts were reviewed.",
  },
  machinery: {
    title: "Harmonised standards for machinery under Directive 2006/42/EC",
    subject: "machinery, safety components and lifting equipment",
    end: "The whole list ends on 20 January 2027, when Regulation (EU) 2023/1230 applies. The list under that Regulation is not included.",
  },
  atex: {
    title: "Harmonised standards for equipment in explosive atmospheres (ATEX)",
    subject: "electrical and non-electrical equipment, protective systems and test methods for potentially explosive atmospheres",
    end: "Entries without an end date had none published when the acts were reviewed.",
  },
  pressure: {
    title: "Harmonised standards for pressure equipment",
    subject: "pressure vessels, boilers, piping, valves, safety devices, materials and welding",
    end: "Entries without an end date had none published when the acts were reviewed.",
  },
} as const;
export type StandardsLaw = keyof typeof INFO;
export const STANDARDS_LAWS = Object.keys(LAWS) as StandardsLaw[];
// listed: in force on the review date. replaced: the edition stays listed under a
// later entry. ended: the edition as named is no longer listed.
export const STATUS_TITLES = {
  listed: "Listed on " + REVIEWED,
  replaced: "Earlier entries of editions that are still listed",
  ended: "No longer listed on " + REVIEWED,
} as const;
type Status = keyof typeof STATUS_TITLES;
const eurlex = (celex: string) => "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + celex;

export function standardsList(key: StandardsLaw) {
  const list = LAWS[key];
  const info = INFO[key];
  const active = (r: Entry) => r.from <= REVIEWED && (!r.until || r.until > REVIEWED);
  const entries = (list.records as Entry[]).map(r => {
    let last: Entry = r;
    for (let next; !active(last) && (next = continuation(list, last) as Entry | undefined);) last = next;
    const status: Status = active(r) ? "listed" : active(last) ? "replaced" : "ended";
    const place = (list.place as (r: Entry, day: string) => Citation)(r, r.until && r.until <= REVIEWED ? r.from : REVIEWED);
    return {
      reference: r.reference, publishedWith: r.publishedWith, from: r.from, until: r.until,
      status, continuesFrom: continuation(list, r) ? r.until : null,
      restrictions: r.restrictions, source: { citation: place.citation, celex: place.celex, url: eurlex(place.celex) },
      endSource: r.until && r.endedBy ? { celex: r.endedBy, url: eurlex(r.endedBy) } : null,
    };
  });
  return {
    law: list.law, key, title: info.title, reviewedAt: REVIEWED, coverageFrom: list.from,
    description: `References of standards cited in the Official Journal under ${list.law}, for ${info.subject}. Each entry shows the dates on which the citation applied.`,
    howToRead: [
      "from is the first day of an entry. until is exclusive: the last day is the day before. The date links to the act that sets it.",
      ...(key === "machinery" ? [] : ["Entries from Annexes II and III print a date of withdrawal. The act can be read as including that date itself, so do not rely on that single day."]),
      "status listed: in force on the review date. replaced: this entry was rewritten, for example with a new notice, and the edition is still listed under a later entry. ended: no longer listed. continuesFrom is the day the later entry starts.",
      `A listing from ${list.from} starts on the first day covered here. Earlier lists may already have cited it.`,
      info.end,
      "An edition listed with an amendment is a different entry from the same edition alone. The edition alone can end while the edition with the amendment goes on.",
      "A notice can limit the presumption of conformity, correct a reference or add a condition. Its text is quoted from the act.",
      "An edition that does not appear is not proof of absence. A listing does not show that a product conforms.",
    ],
    check: { tool: "verify_claim", mcp: SITE.url + "/mcp", arguments: { rule: "harmonised-standard", law: key, standard: entries.at(-1)!.reference, asOf: REVIEWED } },
    html: `${SITE.url}/standards/${key}`, md: `${SITE.url}/standards/${key}.md`, json: `${SITE.url}/standards/${key}.json`,
    officialSource: list.source.url, disclaimer: SITE.disclaimer, count: entries.length, entries,
  };
}
export type StandardsList = ReturnType<typeof standardsList>;

export const grouped = (d: StandardsList) => (Object.keys(STATUS_TITLES) as Status[])
  .map(status => ({ title: STATUS_TITLES[status], rows: d.entries.filter(e => e.status === status) })).filter(g => g.rows.length);

export function standardsMarkdown(d: StandardsList): string {
  const row = (e: StandardsList["entries"][number]) => {
    const name = [e.reference, ...e.publishedWith].join(" with ");
    return `| ${name} | ${e.from} | ${e.until ? (e.endSource ? `[${e.until}](${e.endSource.url})` : e.until) : "none published"} | ${e.restrictions.join(" ").replaceAll("|", "\\|") || "—"} | [${e.source.citation}](${e.source.url}) |`;
  };
  const table = (rows: StandardsList["entries"]) =>
    ["| Reference | Listed from | Until (exclusive) | Official restriction or notice | Source |", "| --- | --- | --- | --- | --- |", ...rows.map(row)];
  return [
    `# ${d.title}`, "", d.description, "", `Law: ${d.law}. Reviewed: ${d.reviewedAt}. Coverage from ${d.coverageFrom}.`, "",
    ...d.howToRead.map(t => `- ${t}`), "",
    `Check one edition on a date with the MCP tool \`${d.check.tool}\` at ${d.check.mcp}, arguments \`${JSON.stringify(d.check.arguments)}\`.`, "",
    `Official source: ${d.officialSource}`, "", `[JSON](${d.json}) · [HTML](${d.html})`, "",
    ...grouped(d).flatMap(g => [`## ${g.title} (${g.rows.length})`, "", ...table(g.rows), ""]), d.disclaimer, "",
  ].join("\n");
}
