// Fixed propositions evaluated against cited editions. Unknown facts stay unknown.
import { LIST_FROM, LIST_REPEALED, REVIEWED, machineryStandards, parseCitation, parseReference, versionShowing } from "./machinery-standards.js";
const CHECKED = "2026-12-28";
const DATA = "data-act-switching";
const MACHINERY = "machinery-application";
const STANDARD = "machinery-standard";
const BAN = "2027-01-12";
const DEFAULT_DATE = "2027-01-20";
const flag = description => ({ type: "boolean", description });

export const ruleSchema = {
  type: "object",
  additionalProperties: false,
  required: ["rule", "asOf"],
  properties: {
    rule: { type: "string", enum: [DATA, MACHINERY, STANDARD] },
    asOf: { type: "string", format: "date", description: "YYYY-MM-DD, evaluated against the pinned schedule." },
    switchingCharge: flag("Data Act Art. 2(36) switching charge for a mandated switching action, excluding standard service fees and early termination penalties."),
    limitedTest: flag("Art. 31(2): limited-duration non-production version provided for testing and evaluation. All criteria required."),
    customBuilt: flag("Art. 31(1): most main features custom-built to meet an individual customer's specific needs OR all components developed for that customer."),
    broadCatalogue: flag("Service offered at broad commercial scale via the provider's service catalogue."),
    article: { type: "string", maxLength: 12, description: "Machinery Art. 54 schedule. Use e.g. 26, 6(7), 50(1), 53(3) as strings. Omit for the general date." },
    standard: { type: "string", maxLength: 400, description: "machinery-standard only. EN reference with edition, e.g. EN ISO 13849-1:2015 or EN 1:2020 with EN 1:2020/A1:2024. asOf is the date of placing on the market." },
  },
};

function validate(args) {
  if (!args || typeof args !== "object" || Array.isArray(args)) throw new Error("Expected an object");
  for (const [key, value] of Object.entries(args)) {
    if (!Object.hasOwn(ruleSchema.properties, key)) throw new Error("Unexpected rule argument");
    const { type, maxLength } = ruleSchema.properties[key];
    if (typeof value !== type || (type === "string" && (!value.trim() || value.length > (maxLength ?? 64))))
      throw new Error("Invalid " + key);
    if ((args.rule !== MACHINERY && key === "article") || (args.rule !== STANDARD && key === "standard") ||
        (args.rule !== DATA && type === "boolean")) throw new Error("Argument does not belong to this rule: " + key);
  }
  if (!Object.hasOwn(args, "rule")) throw new Error("Missing rule");
  if (args.rule === STANDARD && !Object.hasOwn(args, "standard")) throw new Error("Missing standard");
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

// Is this edition cited in the Official Journal on that day? Whether a product
// conforms, and which requirements the standard covers, are separate questions.
const PARTS = { A: "Annex I, Part One", B: "Annex I, Part Two, row ", C: "Annex I, Part Three, row " };
const TYPE_NOTES = {
  A: " As a type A standard it gives no full presumption on its own.",
  C: " For a series, apply the general part together with the part for this machine.",
};
function machineryStandard({ asOf, standard }) {
  const regulation = asOf >= LIST_REPEALED;
  const law = regulation ? "Regulation (EU) 2023/1230" : "Directive 2006/42/EC";
  const repeal = evidence("32026D2015", "Art. 2", "Repeals the Directive list, Implementing Decision (EU) 2023/1586, from " + LIST_REPEALED + ".");
  const list = (citation, finding) => evidence("02023D1586-20260907", citation, finding);
  const base = {
    claim: "The reference " + standard.trim() + " is published in the Official Journal in support of " + law + " on this date.",
    scope: "Publication of the reference only. Presumption of conformity extends to the requirements a standard covers when it is applied, subject to any published restriction. A type A standard alone gives no full presumption.",
    law, evidence: [repeal, list("Annex I", "References as amended up to 2026-09-07.")],
  };
  if (regulation) return { ...base, result: "insufficient_evidence", missing: ["Official Journal list under Regulation (EU) 2023/1230"],
    reason: "The Directive list no longer applies. No list under the Regulation was indexed on " + REVIEWED + ". Check the Official Journal for this edition and its restrictions." };
  if (asOf < LIST_FROM) return { ...base, result: "not_covered", reason: "Before Implementing Decision (EU) 2023/1586. Earlier lists are not indexed." };
  const ref = parseCitation(standard);
  if (!ref) return { ...base, result: "insufficient_evidence", missing: ["EN reference"],
    reason: "Supply the EN reference with its year. ISO, IEC and national references can carry a different edition." };
  const amendmentsOf = r => r.publishedWith.map(a => parseReference(a).amendment);
  const family = machineryStandards.filter(r => parseReference(r.reference).family === ref.family);
  if (!family.length) return { ...base, result: "not_covered",
    reason: "No reference with this number in Annex I. Transitional Annexes II and III are not indexed. Check the number and the Official Journal." };
  const active = r => asOf >= r.from && asOf < r.until;
  const cite = r => [r.reference, ...r.publishedWith].join(" with ");
  const listedEditions = [...new Set(family.filter(active).map(cite))];
  const known = { ...base, listedEditions };
  const named = family.filter(r => ref.amendments.every(a => amendmentsOf(r).includes(a)));
  // The Official Journal prints some amendments without the year of the edition.
  const editions = new Set(named.map(r => parseReference(r.reference).edition));
  const edition = ref.edition ?? (ref.amendments.length && editions.size === 1 ? [...editions][0] : null);
  if (!edition && !named.length) return { ...known, result: "insufficient_evidence", missing: ["listing of this amendment"],
    reason: "No indexed edition of this number is cited with this amendment. Compare listedEditions." };
  if (!edition) return listedEditions.length
    ? { ...known, result: "conditional", missing: ["edition"], reason: "The answer depends on the edition. Compare listedEditions." }
    : { ...known, result: "insufficient_evidence", missing: ["listing on this date"], reason: "Annex I lists no edition of this number on this date. Transitional Annexes II and III are not indexed." };
  const rows = named.filter(r => parseReference(r.reference).edition === edition);
  if (!rows.length) return { ...known, result: "insufficient_evidence", missing: ["listing of this edition"],
    reason: "This edition or amendment is not among the indexed references. Transitional Annexes II and III are not indexed. Compare listedEditions." };

  // An edition cited with an amendment is a different entry from the edition alone.
  // Corrigenda (AC), also to an amendment, do not change which edition is cited.
  const unnamed = r => amendmentsOf(r).filter(a => !ref.amendments.includes(a));
  const complete = r => unnamed(r).every(a => a.split("/").at(-1).startsWith("AC"));
  const now = rows.filter(active);
  const full = now.filter(complete);
  const shown = full.length ? full : now.length ? now : rows;
  const typeOn = r => r.typeCorrected && asOf < r.typeCorrected.from
    ? { type: r.typeCorrected.previously, row: r.typeCorrected.previousRow } : r;
  known.evidence = [repeal, ...shown.flatMap(r => {
    const { type, row } = typeOn(r);
    const found = [{ ...evidence(versionShowing(r, asOf), PARTS[type] + (type === "A" ? "" : row),
      cite(r) + ". Listed from " + r.from + " until " + r.until + " (exclusive)."),
      ...(r.restrictions.length ? { restrictions: r.restrictions } : {}) }];
    if (r.addedBy !== "32023D1586") found.push(evidence(r.addedBy, "Annex", "Added row " + r.row + "."));
    if (r.typeCorrected) found.push(evidence(r.typeCorrected.by, "Annex II", "Type corrected from " + r.typeCorrected.previously + " to " + r.type + " on " + r.typeCorrected.from + ". The reference was already listed."));
    if (r.until < LIST_REPEALED) found.push(evidence(r.endedBy, "Annex", "This entry ends on " + r.until + "."));
    if (r.supersededDeletion) found.push(evidence(r.supersededDeletion.by, "Art. 3", "Scheduled deletion on " + r.supersededDeletion.date + ". The earlier repeal of the whole list on " + LIST_REPEALED + " comes first."));
    return found;
  })];
  known.type = typeOn(shown[0]).type;
  known.unchecked = ["requirements covered by the standard", "suitability for this machine",
    ...(known.type === "C" ? [] : ["applicable type C standard"]), "full application of the standard"];
  if (!now.length) {
    const next = rows.filter(r => asOf < r.from).map(r => r.from).sort()[0];
    const last = rows.map(r => r.until).sort().at(-1);
    return { ...known, result: "contradicted", reason: next ? "Not listed until " + next + "." : "Removed from the list on " + last + "." };
  }
  // Entries can be replaced without a gap, for example to add a restriction.
  const chain = full.length ? rows.filter(complete) : rows;
  let listedUntil = asOf;
  for (let r; (r = chain.find(x => x.from <= listedUntil && x.until > listedUntil));) listedUntil = r.until;
  const restricted = shown.some(r => r.restrictions.length);
  const later = chain.find(r => r.from > asOf && r.restrictions.length);
  const corrected = full.length && !full.some(r => r.until === listedUntil) && chain.find(r => r.from > asOf && !r.restrictions.length);
  const publishedWith = [...new Set(shown.flatMap(r => unnamed(r)))];
  const notes = (restricted ? " An official restriction applies. Read restrictions in the evidence before relying on it." : "") +
    (later && !restricted ? " A restriction applies from " + later.from + "." : "") +
    (corrected ? " From " + corrected.from + " the entry also names " + unnamed(corrected).join(", ") + "." : "") +
    (TYPE_NOTES[known.type] ?? "");
  const result = { ...known, listedUntil, restricted, publishedWith };
  if (!full.length) return { ...result, result: "conditional", missing: ["amendments applied"],
    reason: "Annex I cites this edition only together with an amendment. Confirm that one of the listedEditions is applied in full." +
      (asOf < "2025-02-02" ? " Transitional Annexes II and III may still cite the edition alone. They are not indexed." : "") + notes };
  return { ...result, result: "verified", reason: "This edition is listed on the date" +
    (publishedWith.length ? ", with corrigendum " + publishedWith.join(", ") : "") + "." + notes };
}

export function verifyRule(args) {
  validate(args);
  const { rule, asOf } = args;
  const result = rule === DATA ? switching(args) : rule === MACHINERY ? machinery(args) :
    rule === STANDARD ? machineryStandard(args) : {
    claim: "No supported proposition.", result: "not_covered", evidence: [], reason: "Unknown rule.",
  };
  return { rule, asOf, checkedAt: CHECKED, missing: [], ...result };
}
