// Public view of the vehicle safety requirements, with every printed code written
// out as dates, for readers without MCP.
import { CATEGORIES, COVERAGE_FROM, LATEST, REVIEWED, cellOn, requirements, stateOn } from "./verification/vehicle-safety.js";
import { SITE } from "../data/site";

type Branch = { when: string | null; code: string | null; typeApprovalFrom: string | null; registrationFrom: string | null; applies: string };
type Part = { acts: string; provision: string; cells: Record<string, string> };
type State = { from: string; act: string; celex: string; parts: Part[] };
type Requirement = { code: string; name: string; states: State[] };
const eurlex = (celex: string) => "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + celex;
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as (keyof typeof CATEGORIES)[];
const isVehicle = (c: string) => c !== "STU" && c !== "component";

function describe(b: Branch, vehicle: boolean) {
  const dates = b.applies === "no" ? "not required by this row"
    : b.applies === "see row C3" ? "required by note 6 to row C3"
    : b.applies !== "from date" ? (b.code === "IF" ? "required, no date printed" : "acts apply to the unit or component, no date printed")
    : (b.typeApprovalFrom ? `new types from ${b.typeApprovalFrom}, ` : "") + `${vehicle ? "all new vehicles" : "all placed on the market"} from ${b.registrationFrom}`;
  return b.when ? `${b.when}: ${dates}` : dates;
}

export function vehicleSafetyList() {
  const entries = (requirements as Requirement[]).map(r => {
    const state = stateOn(r, REVIEWED) as State;
    const cells = CATEGORY_KEYS.flatMap(category => {
      const { branches, notes, parts = [] } = cellOn(r, category, REVIEWED) as { branches: Branch[]; notes: string[]; parts?: Part[] };
      return branches.length ? [{ category, printed: parts.map(p => p.cells[category]).join(" and ") || null, branches, notes,
        text: branches.map(b => describe(b, isVehicle(category))).join("; ") }] : [];
    });
    return {
      code: r.code, name: r.name, regulatoryActs: state.parts.map(p => p.acts).filter(Boolean),
      provisions: state.parts.map(p => p.provision).filter(Boolean), rowSince: state.from,
      changedBy: r.states.slice(r.states[0].from === COVERAGE_FROM ? 1 : 0).map(s => ({ date: s.from, celex: s.act, url: eurlex(s.act) })),
      categories: cells,
    };
  });
  return {
    title: "EU safety requirements for new vehicles by date", law: "Regulation (EU) 2019/2144, Annex II",
    description: "Which safety systems and features are compulsory on new cars, vans, trucks, buses and trailers in the EU, from which date for new types and from which date for every new vehicle.",
    reviewedAt: REVIEWED, coverageFrom: COVERAGE_FROM,
    howToRead: [
      "new types: approval of a new vehicle type is refused from this date without the requirement. all new vehicles: registration of a new vehicle is prohibited from this date without it. Vehicles already registered are not affected.",
      `Dates from ${COVERAGE_FROM} are the start of this Regulation. Many of these requirements already applied under earlier acts.`,
      "A category that a row does not name has no entry in this table. That says nothing about other acts or voluntary fitting.",
      "Conditions such as mass, steering or equipment come from the notes and the third column of the table, the IF marks in Regulation (EU) 2018/858, or limits in the listed acts for rows A21, A26, A27, C4, C7, D10 and F10.",
      "Emissions, eCall, two-wheelers and tractors are outside this table. Small series, individual approval, special purpose and end-of-series vehicles have special rules in Regulation (EU) 2018/858.",
      "Each listed act has its own scope and exemptions, which can exclude vehicles of a named category. Only the limits shown here were checked. A row can regulate equipment without requiring it on every vehicle.",
      "The applicable series of amendments to each UN Regulation is not listed here.",
    ],
    categories: CATEGORIES,
    check: { tool: "verify_claim", mcp: SITE.url + "/mcp", arguments: { rule: "vehicle-safety", requirement: "E5", category: "N3", stage: "registration", asOf: REVIEWED } },
    html: `${SITE.url}/vehicles/safety`, md: `${SITE.url}/vehicles/safety.md`, json: `${SITE.url}/vehicles/safety.json`,
    officialSource: eurlex(LATEST), disclaimer: SITE.disclaimer, count: entries.length, entries,
  };
}
export type VehicleList = ReturnType<typeof vehicleSafetyList>;
type Entry = VehicleList["entries"][number];

/** Categories with the same text share a line. */
export function lines(e: Entry) {
  const groups = new Map<string, string[]>();
  for (const c of e.categories) groups.set(c.text, [...(groups.get(c.text) ?? []), c.category]);
  return [...groups].map(([text, categories]) => ({ text, categories: categories.join(", ") }));
}
export const remarks = (e: Entry) => [...new Set([...e.provisions, ...e.categories.flatMap(c => c.notes)])];
export const GROUPS = {
  A: "Restraint systems, crash testing, fuel system integrity and high voltage electrical safety", B: "Vulnerable road users, vision and visibility",
  C: "Vehicle chassis, braking, tyres and steering", D: "On-board instruments, electrical system, lighting and protection against unauthorised use and cyberattacks",
  E: "Driver and system behaviour", F: "General vehicle construction and features",
} as const;
export const grouped = (d: VehicleList) => Object.entries(GROUPS).map(([letter, title]) => ({ title, rows: d.entries.filter(e => e.code[0] === letter) }));

export function vehicleSafetyMarkdown(d: VehicleList): string {
  return [
    `# ${d.title}`, "", d.description, "", `Law: ${d.law}. Reviewed: ${d.reviewedAt}. Coverage from ${d.coverageFrom}.`, "",
    ...d.howToRead.map(t => `- ${t}`), "", "Categories:", "", ...Object.entries(d.categories).map(([k, v]) => `- ${k}: ${v}`), "",
    `Check one requirement on a date with the MCP tool \`${d.check.tool}\` at ${d.check.mcp}, arguments \`${JSON.stringify(d.check.arguments)}\`.`, "",
    `Official source: ${d.officialSource}`, "", `[JSON](${d.json}) · [HTML](${d.html})`, "",
    ...grouped(d).flatMap(g => [`## ${g.title}`, "", ...g.rows.flatMap(e => [
      `### ${e.code} ${e.name}`, "", ...lines(e).map(l => `- ${l.categories}: ${l.text}`),
      ...(e.regulatoryActs.length ? [`- Acts: ${e.regulatoryActs.join("; ")}`] : []),
      ...remarks(e).map(t => `- Official text: ${t}`),
      ...(e.changedBy.length ? [`- Row changed: ${e.changedBy.map(c => `[${c.date}](${c.url})`).join(", ")}`] : []), ""])]),
    d.disclaimer, "",
  ].join("\n");
}
