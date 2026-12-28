// Fixed propositions evaluated against cited editions. Unknown facts stay unknown.
import { LAWS, harmonisedStandard } from "./harmonised-standards.js";
import { CATEGORIES, STAGES, vehicleSafety } from "./vehicle-safety.js";
import { marineEquipment } from "./marine-equipment.js";
const CHECKED = "2026-12-28";
const DATA = "data-act-switching";
const MACHINERY = "machinery-application";
const STANDARD = "harmonised-standard";
const MACHINERY_ALIAS = "machinery-standard"; // Same rule with law fixed to machinery.
const VEHICLE = "vehicle-safety";
const MARINE = "marine-equipment";
const BAN = "2027-01-12";
const DEFAULT_DATE = "2027-01-20";
const flag = description => ({ type: "boolean", description });

export const ruleSchema = {
  type: "object",
  additionalProperties: false,
  required: ["rule", "asOf"],
  properties: {
    rule: { type: "string", enum: [DATA, MACHINERY, STANDARD, MACHINERY_ALIAS, VEHICLE, MARINE] },
    asOf: { type: "string", format: "date", description: "YYYY-MM-DD, evaluated against the pinned schedule." },
    switchingCharge: flag("Data Act Art. 2(36) switching charge for a mandated switching action, excluding standard service fees and early termination penalties."),
    limitedTest: flag("Art. 31(2): limited-duration non-production version provided for testing and evaluation. All criteria required."),
    customBuilt: flag("Art. 31(1): most main features custom-built to meet an individual customer's specific needs OR all components developed for that customer."),
    broadCatalogue: flag("Service offered at broad commercial scale via the provider's service catalogue."),
    article: { type: "string", maxLength: 12, description: "Machinery Art. 54 schedule. Use e.g. 26, 6(7), 50(1), 53(3) as strings. Omit for the general date." },
    standard: { type: "string", maxLength: 400, description: "harmonised-standard only. EN reference with edition, e.g. EN ISO 20345:2011 or EN 1:2020 with EN 1:2020/A1:2024. asOf is the date of placing on the market." },
    law: { type: "string", enum: Object.keys(LAWS), description: "harmonised-standard only, optional. machinery: Directive 2006/42/EC. ppe: Regulation (EU) 2016/425, personal protective equipment. atex: Directive 2014/34/EU, explosive atmospheres. pressure: Directive 2014/68/EU, pressure equipment." },
    requirement: { type: "string", maxLength: 120, description: "vehicle-safety only. Row of Annex II to Regulation (EU) 2019/2144 by code or name, e.g. E5, event data recorder, ISA, AEB." },
    category: { type: "string", enum: Object.keys(CATEGORIES), description: "vehicle-safety only. M1 car, N1 van up to 3.5 t, N2/N3 truck, M2/M3 bus, O1–O4 trailer, STU separate technical unit, or component." },
    stage: { type: "string", enum: Object.keys(STAGES), description: "vehicle-safety only, optional. type-approval: new types. registration: every new vehicle, or placing units and components on the market." },
    item: { type: "string", maxLength: 160, description: "marine-equipment only. Item of Implementing Regulation (EU) 2026/1434 by number or name, e.g. MED/1.4 or lifejackets. asOf is the day of first installation on board an EU ship, or of stowing where the row says so." },
    row: { type: "integer", minimum: 1, maximum: 9, description: "marine-equipment only, optional. Row of the item as numbered in (EU) 2026/1434: the approval rules and testing standards the equipment was certified to." },
  },
};

function validate(args) {
  if (!args || typeof args !== "object" || Array.isArray(args)) throw new Error("Expected an object");
  for (const [key, value] of Object.entries(args)) {
    if (!Object.hasOwn(ruleSchema.properties, key)) throw new Error("Unexpected rule argument");
    const { type, maxLength } = ruleSchema.properties[key];
    if ((type === "integer" ? !Number.isInteger(value) || value < 1 || value > 9 : typeof value !== type) || (type === "string" && (!value.trim() || value.length > (maxLength ?? 64))))
      throw new Error("Invalid " + key);
    if ((args.rule !== MACHINERY && key === "article") || (![STANDARD, MACHINERY_ALIAS].includes(args.rule) && key === "standard") ||
        (args.rule !== STANDARD && key === "law") ||
        (args.rule !== VEHICLE && ["requirement", "category", "stage"].includes(key)) ||
        (args.rule !== MARINE && ["item", "row"].includes(key)) ||
        (args.rule !== DATA && type === "boolean")) throw new Error("Argument does not belong to this rule: " + key);
  }
  if (!Object.hasOwn(args, "rule")) throw new Error("Missing rule");
  if (args.law !== undefined && !Object.hasOwn(LAWS, args.law)) throw new Error("Unknown law. Use " + Object.keys(LAWS).join(" or "));
  if ([STANDARD, MACHINERY_ALIAS].includes(args.rule) && !Object.hasOwn(args, "standard")) throw new Error("Missing standard");
  if (args.rule === MARINE && !Object.hasOwn(args, "item")) throw new Error("Missing item");
  if (args.rule === VEHICLE) {
    for (const key of ["requirement", "category"]) if (!Object.hasOwn(args, key)) throw new Error("Missing " + key);
    if (!Object.hasOwn(CATEGORIES, args.category)) throw new Error("Unknown category. Use " + Object.keys(CATEGORIES).join(", "));
    if (args.stage !== undefined && !Object.hasOwn(STAGES, args.stage)) throw new Error("Unknown stage. Use " + Object.keys(STAGES).join(" or "));
  }
  const day = args.asOf;
  if (!Object.hasOwn(args, "asOf") || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day) ||
      !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day)
    throw new Error("asOf must be a real YYYY-MM-DD date");
}

function evidence(celex, citation, finding) {
  const url = "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + celex;
  return { celex, citation, url, finding };
}

function switching(args) {
  const { asOf, switchingCharge, limitedTest, customBuilt, broadCatalogue } = args;
  const cite = (citation, finding) => evidence("32023R2854", citation, finding);
  const base = {
    claim: "Data Act Article 29(1) prohibits this charge on the specified date.",
    scope: "Assumes an otherwise in-scope data processing service. This checks only the published ban, not the lawfulness or amount of any fee.",
    appliesFrom: BAN,
    evidence: [
      cite("Art. 29(1)–(4)", "Ban from 2027-01-12. For the prior applicable transition period, reduced charges are capped at direct switching costs. Check pre-contract disclosures."),
      cite("Art. 2(36)", "Charges for mandated switching actions include data egress. Standard service fees and early termination penalties are excluded."),
      cite("Art. 31(1)", "Article 29 exception for qualifying bespoke services outside broad commercial catalogue distribution."),
      cite("Art. 31(2)", "Chapter VI exception for temporary non-production test and evaluation versions."),
      cite("Art. 31(3)", "For Article 31 services, disclose inapplicable obligations to the prospective customer before contracting."),
      cite("Art. 50", "General application from 2025-09-12."),
    ],
  };
  if (asOf < BAN) return { ...base, result: "contradicted", reason: asOf < "2025-09-12"
    ? "Before general application and before the Article 29(1) ban."
    : "Before the Article 29(1) ban. Review Articles 29(2)–(4) and 31 separately." };
  if (switchingCharge === false)
    return { ...base, result: "contradicted", reason: "The charge falls outside Article 2(36) on the supplied facts." };
  if (limitedTest === true)
    return { ...base, result: "contradicted", reason: "Article 31(2) excludes Chapter VI obligations. Check Article 31(3)." };
  if (customBuilt === true && broadCatalogue === false)
    return { ...base, result: "contradicted", reason: "Article 31(1) excludes Article 29. Check Article 31(3)." };

  // Either a negative custom-build finding or broad distribution defeats 31(1).
  const missing = [];
  if (switchingCharge === undefined) missing.push("switchingCharge");
  if (limitedTest === undefined) missing.push("limitedTest");
  if (customBuilt !== false && broadCatalogue !== true) {
    if (customBuilt === undefined) missing.push("customBuilt");
    if (broadCatalogue === undefined) missing.push("broadCatalogue");
  }
  if (missing.length) return {
    ...base, missing, result: switchingCharge === undefined ? "insufficient_evidence" : "conditional",
    reason: "Resolve charge classification and both Article 31 exceptions before confirming the ban.",
  };
  return { ...base, result: "verified", reason: "The ban date has been reached and the supplied facts rule out both Article 31 exceptions." };
}

// A missed deadline and an application date are separate questions. In particular,
// do not infer an individual obligation's deadline from the default Art. 54 date.
const EARLY = [
  ["a", "2024-01-20", "Arts. 26–42", Array.from({ length: 17 }, (_, i) => String(i + 26))],
  ["b", "2026-10-20", "Art. 50(1)", ["50(1)"]],
  ["c", "2023-07-19", "Arts. 6(7), 48, 52", ["6(7)", "48", "52"]],
  ["d", "2024-07-20", "Arts. 6(2)–(6), 6(8), 6(11), 47, 53(3)", [
    "6(2)", "6(3)", "6(4)", "6(5)", "6(6)", "6(8)", "6(11)", "47", "53(3)",
  ]],
];

function machinery({ asOf, article = "general" }) {
  const cite = (citation, finding) => evidence("02023R1230-20260727", citation, finding);
  const base = {
    claim: article === "general" ? "The general application date in Machinery Regulation Article 54 has been reached."
      : "The Article 54 application date has been reached for Article " + article + ".",
    scope: "Article 54 date test only. Check individual deadlines, Article 52 transitional rules and actual product scope separately.",
    evidence: [
      cite("Art. 54", "General application from 2027-01-20, subject to earlier dates in points (a)–(d)."),
      evidence("32023R1230R(01)", "Corrigendum, Art. 54", "Corrected application dates."),
    ],
  };
  const full = /^(?:[1-9]|[1-4]\d|5[0-4])$/.test(article);
  const part = /^(?:6\((?:[1-9]|10|11)\)|50\([12]\)|53\([123]\))$/.test(article);
  if (!full && !part && article !== "general") {
    if (/^25[a-e]$/.test(article))
      base.evidence.push(cite("Art. 25a", "Special emergency rules for Articles 25b–25e require a separate activation check."));
    return { ...base, result: "not_covered", reason: "Outside supported Article 54 selectors. No conclusion on this provision." };
  }
  const split = ["6", "50", "53"].includes(article);
  const dates = EARLY.filter(([, , , articles]) => article === "general" || articles.includes(article) ||
    (split && articles.some(value => value.startsWith(article + "("))));
  for (const [point, date, label] of dates)
    base.evidence.push(cite("Art. 54(" + point + ")", label + " from " + date + "."));
  if (split) return { ...base, result: "conditional", missing: ["article"],
    reason: "Paragraphs have distinct dates. Specify the paragraph, e.g. " + article + "(1)." };
  const appliesFrom = article === "general" ? DEFAULT_DATE : dates[0]?.[1] ?? DEFAULT_DATE;
  return { ...base, appliesFrom, result: asOf >= appliesFrom ? "verified" : "contradicted",
    reason: asOf >= appliesFrom ? "The scheduled date has been reached." : "The scheduled date has not been reached." };
}

export function verifyRule(args) {
  validate(args);
  const { rule, asOf } = args;
  const result = rule === DATA ? switching(args) : rule === MACHINERY ? machinery(args) :
    rule === STANDARD ? harmonisedStandard(args) :
    rule === VEHICLE ? vehicleSafety(args) :
    rule === MARINE ? marineEquipment(args) :
    rule === MACHINERY_ALIAS ? harmonisedStandard({ ...args, law: "machinery" }) : {
    claim: "No supported proposition.", result: "not_covered", evidence: [], reason: "Unknown rule.",
  };
  return { rule, asOf, checkedAt: CHECKED, missing: [], ...result };
}
