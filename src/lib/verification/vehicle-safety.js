// Does Annex II to Regulation (EU) 2019/2144 make a safety requirement compulsory for
// new vehicles of a category on that day? A code in a cell can depend on a note or on
// the third column. Each condition becomes a branch, and only equal branches decide.
import { DATES, EARLIER_NOTES, NOTES, requirements } from "./vehicle-safety-data.js";

export const REVIEWED = "2026-12-28";
export const COVERAGE_FROM = "2022-07-06";
export const LATEST = "02019R2144-20260802";
export { DATES, NOTES, requirements };
export const STAGES = {
  "type-approval": "approval of a new type",
  registration: "registration of every new vehicle, or placing units and components on the market",
};
export const CATEGORIES = {
  M1: "passenger vehicle, at most 8 seats besides the driver", M2: "bus, more than 8 seats besides the driver, up to 5 t",
  M3: "bus, more than 8 seats besides the driver, over 5 t", N1: "goods vehicle up to 3.5 t", N2: "goods vehicle over 3.5 t up to 12 t",
  N3: "goods vehicle over 12 t", O1: "trailer up to 0.75 t", O2: "trailer over 0.75 t up to 3.5 t", O3: "trailer over 3.5 t up to 10 t",
  O4: "trailer over 10 t", STU: "separate technical unit", component: "component",
};
// Common names and abbreviations that the table does not print.
const ALIASES = {
  isa: ["D8"], "intelligent speed assist": ["D8"], ddaw: ["E2"], "drowsiness warning": ["E2"], addw: ["E3"], "distraction warning": ["E3"],
  edr: ["E5"], "black box": ["E5"], aeb: ["B4", "C8", "C9"], aebs: ["B4", "C8", "C9"], "advanced emergency braking": ["B4", "C8", "C9"],
  "autonomous emergency braking": ["B4", "C8", "C9"], "automatic emergency braking": ["B4", "C8", "C9"], "emergency braking": ["B4", "C8", "C9"],
  tpms: ["C13", "C14"], "tyre pressure monitoring": ["C13", "C14"], "tire pressure monitoring": ["C13", "C14"], elks: ["C3"], "lane keeping": ["C3"], ldws: ["C2"], bsis: ["B6"], "blind spot": ["B6"], mois: ["B5"],
  ess: ["D16"],
  cybersecurity: ["D4"], "cyber security": ["D4"], cyberattacks: ["D4"], dcas: ["E10"], esc: ["C7"], esp: ["C7"], isofix: ["A8"], tyres: ["C10", "C12", "C15"],
};

// Names of products that the nearest row does not itself require.
const CAMERA = ["B7", "Row B7 requires a system that makes the driver aware of people and objects behind the vehicle, Article 3(8). A camera is one option."];
const INTERLOCK = ["E1", "Row E1 only requires a standardised interface for fitting an aftermarket alcohol interlock, Article 3(4). It does not require the interlock."];
const RELATED = { "rear view camera": CAMERA, "reversing camera": CAMERA, "reverse camera": CAMERA, "backup camera": CAMERA,
  alcolock: INTERLOCK, "alcohol interlock": INTERLOCK, "alcohol lock": INTERLOCK, breathalyser: INTERLOCK };

// Regulation (EU) 2018/858, Annex II, Part I marks these rows (IF): they apply only
// to vehicles with the system. Rows with a note 1 already say so.
const FITTED = { A14: "with a fuel tank covered by the row", A15: "with a liquefied petroleum gas system", A16: "with a compressed or liquefied natural gas system",
  A17: "with a hydrogen system", A18: "with a hydrogen system", A19: "with a high voltage electric power train", F13: "intended for the transport of dangerous goods" };
const FRAMEWORK = "02018R0858-20260802";
const url = celex => "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + celex;
const cite = (celex, citation, finding) => ({ celex, citation, url: url(celex), finding });
// Limits in the listed acts that are narrower than the category in the cell. Not
// every act was read for this, so results keep the general warning.
const UP_TO = [["maximum mass up to 3 500 kg", true], ["maximum mass over 3 500 kg", false]];
const limit = (categories, branches, source) => categories.map(c => [c, { branches, source }]);
const scope = (celex, number, finding) => cite(celex, "Scope of UN Regulation No " + number, finding);
const STABILITY = cite("42026X0746", "UN Regulation No 13, paragraphs 5.2.1.32 and 5.2.2.23", "Lists the vehicles that need a vehicle stability function. Among trailers only O3 and O4 with at most 3 axles and air suspension. Earlier series of amendments were not compared.");
const SPRAY = cite("32021R0535", "Annex VIII, points 4.1 and 4.2", "Excludes off-road vehicles. Spray suppression devices are not mandatory for N, O1 and O2 vehicles up to 7.5 tonnes, chassis/cab and unbodied vehicles, or where incompatible with the use of the vehicle.");
const HEATED = scope("42020X0110", 122, "Vehicles in which a heating system is fitted.");
const LIMITS = {
  A21: limit(["M1"], UP_TO, scope("42021X1862", 137, "M1 up to 3 500 kg, and N1.")),
  A26: [...limit(["M1"], UP_TO, scope("42020X0486", 135, "M1 up to 3 500 kg.")),
    ...limit(["N1"], [["driver seat position within paragraph 1.1(b) of UN Regulation No 135", true], ["driver seat position outside that paragraph", false]],
      scope("42020X0486", 135, "N1 depending on the position of the driver seat."))],
  A27: limit(["M1"], UP_TO, scope("42021X0386", 153, "M1 up to 3 500 kg, and N1.")),
  C4: limit(["O1"], [["fitted with a service braking system", true], ["without a service braking system, which UN Regulation No 13 does not require for O1", false]],
    cite("42026X0746", "UN Regulation No 13, paragraph 5.2.2.1", "O1 trailers need not have a service braking system. If fitted, it must meet the O2 requirements.")),
  C7: limit(["M2", "M3", "N2", "N3", "O1", "O2", "O3", "O4"], [["vehicle for which UN Regulation No 13 requires a vehicle stability function", true], ["other vehicle", false]], STABILITY),
  D10: limit(["M1", "M2", "M3", "N1", "N2", "N3", "O1", "O2", "O3", "O4"], [["with a heating system", true], ["without a heating system", false]], HEATED),
  F10: [...limit(["N1", "O1", "O2"], [["fitted with spray suppression devices, not off-road", true], ["not fitted", false], ["off-road vehicle", false]], SPRAY),
    ...limit(["N2", "N3", "O3", "O4"], [["not exempted by points 4.1 and 4.2 of Annex VIII, or fitted with the devices", true], ["exempted by those points", false]], SPRAY)],
};
const limitOf = (row, category) => LIMITS[row]?.find(([c]) => c === category)?.[1];

const words = text => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();
export const stateOn = (r, day) => r.states.findLast(s => s.from <= day);

/** Rows for a code or name. Only a code, a full name or a reviewed alias is sure. */
export function findRequirements(text) {
  const sure = (rows, alias = false) => ({ rows, sure: true, alias });
  const code = text.trim().toUpperCase().replace(/\s+/g, "");
  if (/^[A-F]\d{1,2}$/.test(code)) return sure(requirements.filter(r => r.code === code));
  const wanted = words(text).replace(/ systems?$/, "");
  const pick = codes => requirements.filter(r => codes.includes(r.code));
  if (Object.hasOwn(RELATED, wanted)) return { rows: pick([RELATED[wanted][0]]), sure: false, difference: RELATED[wanted][1] };
  if (Object.hasOwn(ALIASES, wanted)) return sure(pick(ALIASES[wanted]), true);
  const exact = requirements.filter(r => [words(r.name), words(r.name).replace(/ systems?$/, "")].includes(wanted));
  if (exact.length) return sure(exact);
  const tokens = wanted.split(" ").filter(Boolean);
  return { sure: false, rows: tokens.length ? requirements.filter(r => tokens.every(t => words(r.name).split(" ").includes(t))) : [] };
}

const SEATS_END = "2024-09-02"; // Note 12 allows sale until 1 September 2024.
const none = when => ({ when, code: null, typeApprovalFrom: null, registrationFrom: null, applies: "no" });
function dated(when, code) {
  const d = DATES[code];
  return d ? { when, code, typeApprovalFrom: d.typeApproval, registrationFrom: d.registration, applies: "from date" }
    : { when, code, typeApprovalFrom: null, registrationFrom: null, applies: "no date printed" };
}

// Conditions printed in the third column. The wording is quoted in the result.
function byProvision(row, category, provision, code) {
  const light = category === "M1" || category === "N1";
  if (row === "A20" && category === "M1") return [dated("maximum mass up to 2 500 kg", "A"), dated("maximum mass over 2 500 kg up to 3 500 kg", "B"), none("maximum mass over 3 500 kg")];
  if (row === "A20" && category === "N1") return [dated("maximum mass up to 2 500 kg", "A"), none("maximum mass over 2 500 kg")];
  if (row === "A25" && light) return [dated("R point of the lowest seat up to 700 mm from ground level", "A"), dated("R point of the lowest seat over 700 mm from ground level", "B")];
  if (category === "M1" && /M1 with a maximum mass ≤ 3 500 kg/.test(provision)) return [dated("maximum mass up to 3 500 kg", code), none("maximum mass over 3 500 kg")];
  if (limitOf(row, category)) return limitOf(row, category).branches.map(([when, inside]) => inside ? dated(when, code) : none(when));
  if (FITTED[row] && CATEGORIES[category] && !["STU", "component"].includes(category)) return [dated(FITTED[row], code), none("not " + FITTED[row])];
  if (row === "C10") return [dated("tyre requirements other than the worn tyre test", code), dated("test procedure for worn tyres", "C")];
  return null;
}

/** Branches, notes and source line for one requirement, category and day. */
export function cellOn(r, category, day) {
  const state = stateOn(r, day);
  if (!state) return { state, parts: [], branches: [], notes: [], sources: [] };
  const parts = state.parts.filter(p => p.cells[category]);
  const notes = new Set();
  const sources = [];
  if (["M1", "N1"].includes(category) && r.code === "C2") {
    // The cell is empty, but note 6 to row C3 requires the system in this case.
    notes.add("6");
    sources.push(cite(state.celex, "Annex II, row C3, note 6", "Requires a lane departure warning system in cars and vans with hydraulic power assisted steering."),
      cite("32021R0646", "Recital 4", "Emergency lane keeping is deferred by two years for these vehicles, with lane departure warning for that period."));
  }
  if (parts.length && limitOf(r.code, category) && !parts[0].provision.includes("≤")) sources.push(limitOf(r.code, category).source);
  if (parts.length && FITTED[r.code] && !["STU", "component"].includes(category)) sources.push(cite(FRAMEWORK, "Annex II, Part I, row " + r.code, "Marked IF: applies only if the system, unit or component is fitted to the vehicle."));
  if (r.code === "E4" && parts.length) sources.push(cite(state.celex, "Art. 11(1)", "Driver availability monitoring specifications do not apply to fully automated vehicles."));
  // A category can be added to a row after the date behind its code.
  const since = r.states.slice(0, r.states.indexOf(state) + 1).findLast((s, i, all) => i === 0 || !all[i - 1].parts.some(p => p.cells[category])).from;
  const later = date => date && since > COVERAGE_FROM && date < since ? since : date;
  const branches = parts.flatMap(p => {
    const [, code, note] = /^(\w+)(?: \((\d+)\))?$/.exec(p.cells[category]);
    const scope = parts.length > 1 ? p.acts : null;
    const lead = when => scope ? (when ? scope + ", " + when : "under " + scope) : when;
    if (note) notes.add(note);
    if (code === "IF") notes.add("21");
    p.actNotes.forEach(n => notes.add(String(n)));
    if (r.code === "C10" && p.provision.includes("(19)")) notes.add("19");
    const always = when => [dated(lead(when), code)];
    if (note === "1") return [...always("if fitted"), none(lead("not fitted"))];
    if (note === "4") return [...always("not exempted by note 4"), none(lead("exempted by note 4"))];
    if (note === "5") return r.code === "E4"
      ? [...always("automated vehicle, not fully automated"), none(lead("fully automated vehicle, Article 11(1)")), none(lead("not an automated vehicle"))]
      : [...always("automated or fully automated vehicle"), none(lead("not an automated vehicle"))];
    if (note === "6") return [dated("without hydraulic power assisted steering", code), dated("with hydraulic power assisted steering, where note 6 requires a lane departure warning system until then", "C")];
    if (note === "12" && day < SEATS_END) return [...always("other child restraints"), { ...dated("not built in, approved under UN Regulation No 44 and placed on the market before 2023-09-01", code), registrationFrom: SEATS_END }];
    if (code === "IF") return [...always("if fitted"), none(lead("not fitted"))];
    return byProvision(r.code, category, p.provision, code) ?? always(null);
  });
  if (!parts.length && notes.has("6") && day >= DATES.C.registration) branches.push(none(null));
  else if (!parts.length && notes.has("6")) branches.push(none("without hydraulic power assisted steering"),
    { when: "with hydraulic power assisted steering", code: null, typeApprovalFrom: null, registrationFrom: null, applies: "see row C3" });
  const wording = n => EARLIER_NOTES[n]?.find(e => day < e.until)?.text ?? NOTES[n];
  return { state, parts, sources, notes: [...notes].map(n => "Note " + n + ": " + wording(n)),
    branches: branches.map(b => ({ ...b, typeApprovalFrom: later(b.typeApprovalFrom), registrationFrom: later(b.registrationFrom) })) };
}

export function vehicleSafety({ asOf, requirement, category, stage }) {
  const vehicle = !["STU", "component"].includes(category);
  const subject = (vehicle ? "category " : "") + category;
  const phase = !stage ? "" : ", for " + (stage === "type-approval" ? STAGES[stage] : vehicle ? "registration of every new vehicle" : "placing on the market");
  const claim = name => "Annex II to Regulation (EU) 2019/2144 applies " + name + " to " + subject + " on this date" + phase + ", subject to the scope of the listed acts.";
  const base = {
    claim: claim("the requirement " + requirement.trim()),
    scope: "Dates in Annex II for new types, new vehicles, units and components in the EU. Vehicles already registered, traffic rules and national inspections are outside this test.",
    category: category + ": " + CATEGORIES[category],
    evidence: [cite(LATEST, "Annex II", "Table of requirements, consolidated text."),
      cite("32019R2144", "Annex II, notes to the table", "Dates behind the codes A, B, C and D. The consolidated texts of 2022 omit this legend."),
      cite(LATEST, "Art. 16", "Authorities refuse new types, and then registration or placing on the market, from the dates in Annex II.")],
  };
  if (asOf < COVERAGE_FROM) return { ...base, result: "not_covered", reason: "The Regulation applies from " + COVERAGE_FROM + ". Earlier acts, such as Regulation (EC) No 661/2009, are not indexed." };
  const match = findRequirements(requirement);
  let found = match.rows;
  const listed = found.filter(r => cellOn(r, category, asOf).branches.length);
  if (match.alias && listed.length === 1) found = listed;
  if (!found.length) return { ...base, result: "not_covered", reason: "No row of Annex II matches this name. Use a row code such as D8 or a name from https://techcodex.org/vehicles/safety. Emissions, eCall and other subjects fall under other acts." };
  if (found.length > 1 || !match.sure) return { ...base, result: "conditional", missing: ["requirement"],
    candidates: (match.alias && listed.length ? listed : found).map(r => ({ code: r.code, name: r.name, listedForCategory: listed.includes(r) })),
    reason: match.difference ? match.difference + " Repeat the check with that code if this is the question."
      : (found.length > 1 ? "Several rows match." : "The name matches a row only in part.") + " Repeat the check with a code from candidates." };
  const [r] = found;
  const { state, parts, branches, notes, sources } = cellOn(r, category, asOf);
  const known = { ...base, claim: claim("row " + r.code + " (" + r.name + ")"), requirement: { code: r.code, name: r.name } };
  if (!state) return { ...known, result: "contradicted", reason: "Row " + r.code + " was added to Annex II on " + r.states[0].from + ".",
    evidence: [cite(r.states[0].act, "Amendment of Annex II", "Adds row " + r.code + "."), ...base.evidence] };
  const row = "Annex II, row " + r.code;
  const last = r.states.at(-1) === state;
  known.evidence = [
    { ...cite(last ? LATEST : state.celex, row, r.name + ", " + category + ": " + (parts.map(p => p.cells[category]).join(" and ") || "empty cell") + ". This row reads so since " + state.from + "."),
      ...(notes.length ? { notes } : {}) },
    ...(state.act !== "32019R2144" ? [cite(state.act, "Amendment of Annex II", "Changed row " + r.code + " from " + state.from + ".")] : []),
    ...sources, ...base.evidence.slice(1)];
  if (!branches.length) return { ...known, result: "contradicted",
    reason: "Row " + r.code + " has no entry for " + category + " on this date. This says nothing about other acts or voluntary fitting." };
  const provisions = parts.map(p => p.provision).filter(Boolean);
  if (provisions.length) known.provisions = provisions;
  known.regulatoryActs = parts.map(p => p.acts).filter(Boolean);
  known.branches = branches;
  known.unchecked = ["scope and exemptions in the listed acts", "series of amendments required for each UN Regulation",
    ...(vehicle ? ["small series, individual approval, special purpose and end-of-series rules in Regulation (EU) 2018/858"] : []), "transitional rules in Article 15"];

  const reached = day => day ? asOf >= day : null;
  const judge = b => {
    if (b.applies === "no") return { type: false, registration: false };
    if (b.applies !== "from date") return { type: null, registration: null };
    return { type: reached(b.typeApprovalFrom), registration: reached(b.registrationFrom) };
  };
  const verdict = b => {
    const j = judge(b);
    if (stage) return stage === "registration" ? j.registration : j.type;
    // Without a stage: the later date covers every new vehicle, the first date only new types.
    return j.registration === true ? true : j.type === true ? "stage" : j.registration;
  };
  const verdicts = new Set(branches.map(verdict));
  const timing = b => (b.when ? b.when + ": " : "") + (b.applies === "no" ? "not required by this row"
    : b.applies === "see row C3" ? "required by note 6 to row C3 until emergency lane keeping applies (new types " + DATES.C.typeApproval + ", all new vehicles " + DATES.C.registration + ")"
    : b.applies !== "from date" ? "code " + b.code + ", no date printed"
    : (b.typeApprovalFrom ? "new types from " + b.typeApprovalFrom + ", " : "") + (vehicle ? "all new vehicles from " : "all placed on the market from ") + b.registrationFrom);
  const list = branches.map(timing).join("; ");
  const dates = " " + list[0].toUpperCase() + list.slice(1) + "." +
    (r.code === "A9" ? " Row A10 lists UN Regulation No 129 for enhanced child restraints." : "") +
    (asOf > REVIEWED ? " Projected from the text reviewed on " + REVIEWED + ". Recheck later amendments." : "");
  if (verdicts.size > 1) return { ...known, result: "conditional",
    missing: [...(branches.length > 1 ? ["which branch applies"] : []), ...(verdicts.has("stage") ? ["stage"] : [])],
    reason: "The answer depends on a condition in the table or a listed act." + dates };
  const [only] = verdicts;
  if (only === "stage") return { ...known, result: "conditional", missing: ["stage"],
    reason: "Required for new types, not yet for every new vehicle." + dates };
  if (only === null) return { ...known, result: "insufficient_evidence", missing: ["date in Annex II"],
    reason: (branches.some(b => b.code === "A") ? "Code A prints no separate date for type-approval." : "Annex II prints no date for this entry. Check the listed acts.") + dates };
  return { ...known, result: only ? "verified" : "contradicted", reason: (only ? "The date has been reached. The scope and exemptions of the listed acts can still exclude a vehicle or product. A row can regulate equipment without requiring it on every vehicle." : branches.every(b => b.applies === "no") ? "The row does not require this on this date." : "The date has not been reached.") + dates };
}
