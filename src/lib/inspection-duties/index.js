// Which inspection duties are recorded for a country, and where the record is thin.
// Pure functions. The caller supplies the NL and DE rules of the existing module.
import { countryName, EU27 } from "../countries.js";
import { AREAS, ASSETS, EU, NATIONAL, REGIMES, REGIME_NOTES, READ, REPORT, REVIEWED, VEHICLE_ASSETS } from "./data.js";
export { AREAS, ASSETS, EU, NATIONAL, REGIMES, REPORT, REVIEWED, VEHICLE_ASSETS };

export const LEVELS = {
  national: "A national rule is recorded here, with the source that was read. Read its scope: it can leave the interval to risk.",
  national_partial: "A national rule is recorded, but it covers only part of the asset or gives only a range.",
  national_unchecked: "The interval comes from a professional overview that usually names the law. The act itself was not compared. Verify before relying on it.",
  reported: "The interval comes from a Commission report of 2025. National law decides and was not read.",
  eu_direct: "An EU regulation applies directly to the equipment it names. National law can add duties.",
  eu_minimum: "An EU directive sets a minimum or a limit. The duty of the owner follows from national law, which can be stricter and was not read.",
  duty_only: "An inspection duty exists, but the interval is national and is not recorded here.",
  not_researched: "No inspection rule for the asset as a whole is recorded. This does not mean that no duty exists.",
};
export const EVIDENCE = { law: "Text of the national act was read, sometimes on a site that republishes it", authority: "Explanation by a public authority or public institute", mixed: "National act or official guidance, as named", overview: "Professional overview that names the law. Act not compared", report: "Commission report" };
export const SCOPE = `Not complete. ${EU.length} EU duties from ${new Set(EU.map(d => d.celex)).size} laws and the vehicle tests from a Commission table are recorded. National intervals for lifts, electrical, pressure and work equipment are recorded only where shown. A missing entry never means that there is no duty.`;
export const READING = "National rules carry out the EU duties or add to them. Where both give an interval, follow national law, which may be stricter. An EU duty marked partOnly covers only some of these items, such as the tachograph in a truck. It does not answer the question for the whole asset.";
export const EXCLUDED = ["duties under a permit, insurance, lease or manual", "regional and municipal rules", "chimney checks, playgrounds, cooling towers, storage tanks, measuring instruments, railways and fairground rides", "periodic checks of people, companies or management systems"];
const eurlex = celex => "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + celex;
const byName = [...EU27].sort((a, b) => countryName(a) < countryName(b) ? -1 : 1);
export const countries = byName.map(code => ({ code, name: countryName(code) }));

export const readRegime = text => {
  const [first, ...rest] = text.replace(/ \(.*/, "").split("-").map(Number), span = n => n === 0.5 ? "6 months" : n === 1 ? "1 year" : n + " years";
  const extra = text.match(/\((.*)\)/)?.[1].replace("0.5-0.5", "every 6 months");
  const every = n => n === 1 ? "every year" : "every " + span(n);
  const steps = rest.length ? rest : [first];
  const same = steps.every(n => n === steps[0]);
  const next = same ? `then ${every(steps[0])}` : `then after ${steps.slice(0, -1).map(span).join(", ")}, then ${every(steps.at(-1))}`;
  return `First after ${span(first)}, ${next}${extra ? `, ${extra}` : ""}.`;
};
const vehicle = (code, asset) => {
  const regime = REGIMES[code][VEHICLE_ASSETS.indexOf(asset)];
  if (regime === undefined) return [];
  const source = { name: REPORT.name, url: REPORT.url };
  if (!regime) return [{ level: "not_researched", title: "No value in the Commission table", when: "The Commission table gives no value for this country. Check national law.", source, evidence: "report" }];
  const note = [asset === "passenger-car" && "One figure for all light vehicles. Taxis and ambulances have a yearly test under EU law, and vans can differ.", REGIME_NOTES[code + " " + asset]].filter(Boolean).join(" ");
  return [{ level: "reported", title: "Roadworthiness test", regime, when: readRegime(regime), source, evidence: "report", ...(note && { note }) }];
};
const euEntry = d => ({ id: d.id, level: d.optional ? "not_researched" : d.noInterval ? "duty_only" : d.form === "regulation" ? "eu_direct" : "eu_minimum", inspectedBy: d.authority ? "authority" : "arranged by owner or operator",
  applies: d.applies, when: d.when, who: d.who, ...(d.note && { note: d.note }), ...(d.except && { notAddressedTo: d.except }), source: { name: d.name, url: eurlex(READ[d.celex] ?? d.celex) },
  ...(d.form === "directive" && { nationalLaw: `https://eur-lex.europa.eu/legal-content/EN/NIM/?uri=CELEX:${d.celex}` }) });
const natEntry = d => ({ id: d.id, level: d.noInterval ? "duty_only" : d.evidence === "overview" ? "national_unchecked" : d.partial ? "national_partial" : "national", applies: d.applies, when: d.when, who: d.who, ...(d.note && { note: d.note }), source: { name: d.name, url: d.url }, ...(d.partial && { partOfAsset: true }), ...(d.also && { alsoRead: d.also }), evidence: d.evidence, ...(d.read && { readOn: d.read }) });
/** The existing rules for NL and DE, in the same shape. */
export const EXISTING = { "air-receiver": "pressure-equipment" };
/** Cells where the existing rule covers only some of the asset, such as lifts without escalators. */
const PART = new Set(["NL electrical", "DE electrical", "NL lift", "DE lift", "DE fire-protection", "NL crane", "DE crane"]);
const modEntry = r => ({ id: `${r.country}-${r.equipment}`.toLowerCase(), level: PART.has(r.country + " " + r.equipment) ? "national_partial" : "national", applies: r.applies, when: r.timing, who: r.inspector, note: r.check, source: { name: r.citation, url: r.url }, evidence: "mixed",
  details: { tool: "lookup_inspection_requirements", arguments: { country: r.country, equipment: r.equipment } } });

export function duties(code, asset, workplace = []) {
  const national = [...NATIONAL.filter(d => d.country === code && d.assets.includes(asset)).map(natEntry),
    ...workplace.filter(r => r.country === code && (EXISTING[r.equipment] ?? r.equipment) === asset).map(modEntry)];
  // An empty cell in the Commission table adds nothing once a national rule is recorded.
  national.push(...vehicle(code, asset).filter(v => v.level !== "not_researched" || !national.length));
  return { national, eu: EU.filter(d => d.assets.includes(asset)).map(d => d.except?.includes(code) ? { id: d.id, level: "not_researched", when: "This Directive is not addressed to this country. National law was not read.", source: euEntry(d).source } : { ...euEntry(d), ...(d.sideOf?.includes(asset) && { partOnly: true }) }) };
}
const order = Object.keys(LEVELS);

export const euDuties = asset => EU.filter(d => d.assets.includes(asset)).map(euEntry);
export const levelOf = ({ national, eu }) => [...national, ...eu].filter(d => !d.partOnly).map(d => d.level).sort((a, b) => order.indexOf(a) - order.indexOf(b))[0] ?? "not_researched";
export const matrix = workplace => countries.map(c => ({ ...c, levels: Object.fromEntries(Object.keys(ASSETS).map(a => [a, levelOf(duties(c.code, a, workplace))])) }));
export const tally = workplace => { const n = Object.fromEntries(order.map(l => [l, 0])); for (const c of matrix(workplace)) for (const l of Object.values(c.levels)) n[l]++; return n; };

/** An asset key, found by key, title or a common word in Dutch, English, German or French.
 * An unclear word gives the possible keys instead of a guess. */
export function findAsset(value) {
  const v = String(value ?? "").trim().toLowerCase();
  if (Object.hasOwn(ASSETS, v)) return v;
  const single = v.replace(/(.{3})s$/, "$1");
  if (Object.hasOwn(ASSETS, single)) return single;
  const words = v.split(/[^\p{L}\p{N}-]+/u).filter(Boolean).map(w => w.replace(/(.{3})s$/, "$1"));
  const hits = Object.entries(ASSETS).filter(([key, a]) => [v, single].some(x => a.words.split(" ").includes(x) || key === x) || key.replace(/-/g, " ") === v);
  if (["tank", "ship", "schip"].includes(v)) return { candidates: v === "tank" ? ["adr-pressure", "pressure-equipment"] : ["passenger-ship", "inland-vessel"] };
  if (v === "gas" || v === "pump" || v === "air" || v === "station" || v === "vessel") return { candidates: { gas: ["gas-installation", "adr-pressure", "refrigeration"], pump: ["refrigeration", "petrol-vapour"], air: ["heating-ac", "pressure-equipment"], station: ["petrol-vapour"], vessel: ["pressure-equipment", "inland-vessel", "passenger-ship"] }[v] };
  if (/^gas (pipe|pipes|pipeline|pipelines|pipework|boiler|boilers)$/.test(v)) return v.includes("boiler") ? { candidates: ["gas-installation", "heating-ac"] } : "gas-installation";
  if (/^(garage|rolling|roller|sliding|industrial) (door|gate|shutter)s?$/.test(v)) return "powered-door";
  if (hits.length) return hits.length === 1 ? hits[0][0] : { candidates: hits.map(([key]) => key) };
  const loose = Object.entries(ASSETS).filter(([, a]) => words.length && words.every(w => a.words.split(" ").includes(w) || a.title.toLowerCase().split(/[^\p{L}\p{N}]+/u).some(t => t === w || t === w + "s")));
  return loose.length === 1 ? loose[0][0] : { candidates: loose.map(([key]) => key) };
}

const label = d => [d.when, d.applies && `Applies to: ${d.applies}`, d.who && `By: ${d.who}`, d.notAddressedTo && `Not addressed to ${d.notAddressedTo.map(countryName).join(", ")}.`, d.note].filter(Boolean);
/** Everything for the public page and files. EU duties stand once, countries refer to them. */
export function publicView(workplace) {
  const levels = matrix(workplace);
  return {
    reviewedAt: REVIEWED, scope: SCOPE, reading: READING, notCovered: EXCLUDED, levels: LEVELS, evidence: EVIDENCE, areas: AREAS, counts: tally(workplace),
    assets: Object.entries(ASSETS).map(([id, { words, ...a }]) => ({ id, ...a, eu: EU.filter(d => d.assets.includes(id)).map(d => d.id) })),
    eu: EU.map(d => ({ assets: d.assets, ...(d.sideOf && { partOnlyFor: d.sideOf }), form: d.form, ...euEntry(d) })),
    countries: levels.map(c => ({ ...c, national: Object.keys(ASSETS).flatMap(asset => duties(c.code, asset, workplace).national.map(d => ({ asset, ...d }))) })),
  };
}
export function markdown(d) {
  const title = id => d.assets.find(a => a.id === id).title;
  return [`# ${d.title}`, "", d.description, "", d.scope, "", `Reviewed: ${d.reviewedAt}. [JSON](${d.json}) · [HTML](${d.html}) · MCP tool \`${d.check.tool}\` at ${d.check.mcp}`, "",
    "Not covered: " + d.notCovered.join("; ") + ".", "", "## What each level means", "", ...Object.entries(d.levels).map(([k, t]) => `- ${k}: ${t}`), "",
    "## EU duties", "", ...d.eu.flatMap(e => [`### ${e.assets.map(title).join(", ")}`, "", ...label(e).map(t => `- ${t}`), `- Level: ${e.level}`, ...(e.partOnlyFor ? [`- Covers only some items of: ${e.partOnlyFor.map(title).join(", ")}`] : []), `- Source: [${e.source.name}](${e.source.url})`, ...(e.nationalLaw ? [`- [National laws reported to the EU](${e.nationalLaw})`] : []), ""]),
    "## Per country", "", d.reading, "", ...d.countries.flatMap(c => [`### ${c.name} (${c.code})`, "", ...c.national.map(n => `- ${title(n.asset)} (${n.level}): ${label(n).join(" ")} Source: [${n.source.name}](${n.source.url})`),
      `- Not researched: ${Object.entries(c.levels).filter(([, l]) => l === "not_researched").map(([a]) => title(a)).join(", ") || "none"}`, ""]), d.disclaimer, ""].join("\n");
}
