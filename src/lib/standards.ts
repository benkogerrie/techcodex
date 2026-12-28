// Public views of the reviewed lists of harmonised standards. One row per
// citation and unbroken listing period, for readers without MCP.
import { LAWS, REVIEWED } from "./verification/harmonised-standards.js";
import { SITE } from "../data/site";

type Citation = { celex: string; citation: string };
type Entry = { reference: string; publishedWith: string[]; restrictions: string[]; from: string; until: string | null };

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
} as const;
export type StandardsLaw = keyof typeof INFO;
export const STANDARDS_LAWS = Object.keys(LAWS) as StandardsLaw[];
const eurlex = (celex: string) => "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + celex;

export function standardsList(key: StandardsLaw) {
  const list = LAWS[key];
  const info = INFO[key];
  const entries = (list.records as Entry[]).map(r => {
    const place = (list.place as (r: Entry, day: string) => Citation)(r, r.until && r.until <= REVIEWED ? r.from : REVIEWED);
    return {
      reference: r.reference, publishedWith: r.publishedWith, from: r.from, until: r.until,
      listedOnReviewDate: r.from <= REVIEWED && (!r.until || r.until > REVIEWED),
      restrictions: r.restrictions, source: { citation: place.citation, celex: place.celex, url: eurlex(place.celex) },
    };
  });
  return {
    law: list.law, key, title: info.title, reviewedAt: REVIEWED, coverageFrom: list.from,
    description: `References of standards cited in the Official Journal under ${list.law}, for ${info.subject}. Each entry shows the dates on which the citation applied.`,
    howToRead: [
      "from is the first day of the listing. until is exclusive: the last day is the day before.",
      `A listing from ${list.from} starts on the first day covered here. Earlier lists may already have cited it.`,
      info.end,
      "An edition listed with an amendment is a different entry from the same edition alone.",
      "A restriction or notice limits or explains the presumption of conformity. Its text is quoted from the act.",
      "An edition that does not appear is not proof of absence. A listing does not show that a product conforms.",
    ],
    check: { tool: "verify_claim", mcp: SITE.url + "/mcp", arguments: { rule: "harmonised-standard", law: key, standard: entries.at(-1)!.reference, asOf: REVIEWED } },
    html: `${SITE.url}/standards/${key}`, md: `${SITE.url}/standards/${key}.md`, json: `${SITE.url}/standards/${key}.json`,
    officialSource: list.source.url, disclaimer: SITE.disclaimer, count: entries.length, entries,
  };
}
export type StandardsList = ReturnType<typeof standardsList>;

export function standardsMarkdown(d: StandardsList): string {
  const row = (e: StandardsList["entries"][number]) => {
    const name = [e.reference, ...e.publishedWith].join(" with ");
    return `| ${name} | ${e.from} | ${e.until ?? "none published"} | ${e.restrictions.join(" ").replaceAll("|", "\\|") || "—"} | [${e.source.citation}](${e.source.url}) |`;
  };
  const table = (rows: StandardsList["entries"]) =>
    ["| Reference | Listed from | Until (exclusive) | Official restriction or notice | Source |", "| --- | --- | --- | --- | --- |", ...rows.map(row)];
  const now = d.entries.filter(e => e.listedOnReviewDate);
  const past = d.entries.filter(e => !e.listedOnReviewDate);
  return [
    `# ${d.title}`, "", d.description, "", `Law: ${d.law}. Reviewed: ${d.reviewedAt}. Coverage from ${d.coverageFrom}.`, "",
    ...d.howToRead.map(t => `- ${t}`), "",
    `Check one edition on a date with the MCP tool \`${d.check.tool}\` at ${d.check.mcp}, arguments \`${JSON.stringify(d.check.arguments)}\`.`, "",
    `Official source: ${d.officialSource}`, "", `[JSON](${d.json}) · [HTML](${d.html})`, "",
    `## Listed on ${d.reviewedAt} (${now.length})`, "", ...table(now), "",
    `## No longer listed on ${d.reviewedAt} (${past.length})`, "", ...table(past), "", d.disclaimer, "",
  ].join("\n");
}
