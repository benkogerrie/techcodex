// Public view of the marine equipment items and rows, for readers without MCP.
import { ACT, COVERAGE_FROM, DOUBTS, FORMER, SECTION_NOTES, PLACING, REVIEWED, SECTIONS, conditionOf, items, nameOf, noteOf, sectionOf, statusOn, successors } from "./verification/marine-equipment.js";
import conventions from "../data/marine/conventions.json";
import { SITE } from "../data/site";

type Row = { n: number; name?: string; note?: string; first?: string | null; last?: string | null; meaning?: "i" | "ii" | "iii" | null; modules?: string; tests: string; remark?: string; refer?: string };
type Item = { code: string; name: string; note: string; rows: Row[] };
const rules = conventions as Record<string, string[][]>;

export function marineList() {
  const entries = (items as Item[]).map(i => ({
    code: i.code, name: i.name, section: sectionOf(i.code), discrepancy: (DOUBTS as Record<string, { note: string }>)[i.code]?.note ?? null,
    rows: i.rows.map((r, k) => ({
      row: r.n, name: nameOf(i, r) as string, note: noteOf(i, r) as string, conditions: sectionOf(i.code) === "9" ? [] : conditionOf(i, r, REVIEWED, statusOn(r, REVIEWED, i.code)).map(c => c.text as string), status: sectionOf(i.code) === "9" ? "not certified under MED" : statusOn(r, REVIEWED, i.code),
      firstPlacingOnMarket: r.first ?? null, lastPlacingOnBoard: r.last ?? null, placingOnBoard: r.meaning ? PLACING[r.meaning] : null,
      modules: r.modules ?? null, testingStandards: r.tests, newCertificates: r.refer ?? null, remark: r.remark ?? null, requirements: rules[i.code][k],
    })),
  }));
  return {
    title: "EU marine equipment: testing standards and transition dates", law: "Directive 2014/90/EU, Implementing Regulation (EU) 2026/1434",
    description: "Which testing standards apply to lifejackets, fire doors, radar and other equipment for EU ships, and until when equipment certified to an older version may be placed on board.",
    reviewedAt: REVIEWED, coverageFrom: COVERAGE_FROM,
    howToRead: [
      "A row is one set of approval rules, testing standards and notes, numbered as in this act. Rows can share the same standards. The dates belong to the row, so an item can have an ended row and an open row.",
      "Last placing on board includes the day itself. Its meaning differs per row: installation, installation or stowing, or delivery to the shipyard within 30 months before installation.",
      "A row without a last date has no printed end. Where no dates are printed at all, the testing standards did not change.",
      "Where two sets of testing standards are separated by \"Or\", either set is enough. Otherwise all listed references apply.",
      "Section 9 lists equipment that is not subject to MED certification.",
      `Status is shown for ${REVIEWED}. The act does not show whether a certificate is valid or whether a ship must carry the equipment.`,
    ],
    sections: SECTIONS, sectionNotes: SECTION_NOTES as Record<string, string[]>, placingOnBoard: PLACING,
    check: { tool: "verify_claim", mcp: SITE.url + "/mcp", arguments: { rule: "marine-equipment", item: "MED/1.4", row: 1, asOf: REVIEWED } },
    html: `${SITE.url}/marine/equipment`, md: `${SITE.url}/marine/equipment.md`, json: `${SITE.url}/marine/equipment.json`,
    officialSource: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + ACT, disclaimer: SITE.disclaimer,
    count: entries.length, entries,
    formerItems: Object.entries(FORMER as Record<string, { text: string }>).map(([code, f]) => ({ code, text: f.text, now: successors(code) as string[] })),
  };
}
export type MarineList = ReturnType<typeof marineList>;
export type MarineRow = MarineList["entries"][number]["rows"][number];
export const grouped = (d: MarineList) => Object.entries(d.sections).map(([n, title]) => ({ n, title, items: d.entries.filter(e => e.section === n) }));
export const dates = (r: MarineRow) => r.newCertificates ? `new certificates: see ${r.newCertificates}`
  : r.status === "not certified under MED" ? "no dates printed"
  : [r.firstPlacingOnMarket && `on the market from ${r.firstPlacingOnMarket}`, r.lastPlacingOnBoard ? `on board until ${r.lastPlacingOnBoard}` : "no end date"].filter(Boolean).join(", ");

export function marineMarkdown(d: MarineList): string {
  return [
    `# ${d.title}`, "", d.description, "", `Law: ${d.law}. Reviewed: ${d.reviewedAt}. Coverage from ${d.coverageFrom}.`, "",
    ...d.howToRead.map(t => `- ${t}`), "",
    `Check one item on a date with the MCP tool \`${d.check.tool}\` at ${d.check.mcp}, arguments \`${JSON.stringify(d.check.arguments)}\`.`, "",
    `Official source: ${d.officialSource}`, "", `[JSON](${d.json}) · [HTML](${d.html})`, "",
    ...grouped(d).flatMap(g => [`## ${g.n}. ${g.title}`, "", ...(d.sectionNotes[g.n] ?? []).flatMap(t => [t, ""]), ...g.items.flatMap(i => [
      `### ${i.code} ${i.name}`, "", ...(i.discrepancy ? [`Doubtful date: ${i.discrepancy}`, ""] : []),
      ...i.rows.flatMap(r => [`- Row ${r.row} (${r.status}): ${dates(r)}`,
        ...(r.name !== i.name ? [`  - Printed name: ${r.name}`] : []), ...(r.note ? [`  - ${r.note}`] : []), ...r.conditions.map(t => `  - Condition: ${t}`),
        ...(r.placingOnBoard ? [`  - Placing on board means ${r.placingOnBoard}`] : []),
        `  - Testing standards: ${r.testingStandards || "none printed"}`, ...(r.modules && !r.newCertificates ? [`  - Modules: ${r.modules}`] : []),
        ...r.requirements.map(t => `  - ${t}`), ...(r.remark ? [`  - ${r.remark}`] : [])]), ""])]),
    "## Former item numbers", "", ...d.formerItems.map(f => `- ${f.code}: ${f.text}${f.now.length ? ` Now: ${f.now.join(", ")}.` : ""}`), "", d.disclaimer, "",
  ].join("\n");
}
