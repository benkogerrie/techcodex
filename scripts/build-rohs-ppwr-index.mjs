#!/usr/bin/env node
/**
 * Build slim Worker indexes for Module 9 from source.json.
 * Does not import source.json into the Worker — only term/keyword indexes.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = JSON.parse(
  readFileSync(join(ROOT, "src/data/rohs-ppwr/source.json"), "utf8"),
);

const ANNEX_I_CATEGORIES = [
  "Large household appliances.",
  "Small household appliances.",
  "IT and telecommunications equipment.",
  "Consumer equipment.",
  "Lighting equipment.",
  "Electrical and electronic tools.",
  "Toys, leisure and sports equipment.",
  "Medical devices.",
  "Monitoring and control instruments including industrial monitoring and control instruments.",
  "Automatic dispensers.",
  "Other EEE not covered by any of the categories above.",
];

function slug(term) {
  return term
    .toLowerCase()
    .replace(/['’‘]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function aliasesFor(instrument, def) {
  const aliases = new Set();
  const s = slug(def.term);
  aliases.add(`${instrument}-${def.number}`);
  aliases.add(`${instrument}:${def.number}`);
  aliases.add(`${instrument} ${def.number}`);
  aliases.add(`${instrument}-${s}`);
  aliases.add(`art-3-${instrument}-${def.number}`);
  if (instrument === "rohs" && def.number === 1) {
    aliases.add("EEE");
    aliases.add("electrical and electronic equipment or EEE");
  }
  if (instrument === "ppwr" && def.number === 1) {
    aliases.add("packaging item");
  }
  return [...aliases];
}

const rohsDefs = SOURCE.part_A_rohs.article_3_definitions.map((d) => ({
  instrument: "rohs",
  number: String(d.number),
  label: `(${d.number})`,
  term: d.term,
  aliases: aliasesFor("rohs", d),
  section: "rohs-definitions",
}));

const ppwrDefs = SOURCE.part_B_ppwr.article_3_definitions.map((d) => ({
  instrument: "ppwr",
  number: String(d.number),
  label: `(${d.number})`,
  term: d.term,
  aliases: aliasesFor("ppwr", d),
  section: "ppwr-definitions",
}));

const definitions = [...rohsDefs, ...ppwrDefs];

const annexIii = SOURCE.part_A_rohs.annex_III.entries.map((e) => ({
  entry: e.entry,
  status: e.status_as_of_2026_12_27,
  dates: e.dates_found,
  text: e.text,
  scope_and_dates: e.scope_and_dates ?? "",
}));

const annexIv = SOURCE.part_A_rohs.annex_IV.entries.map((e) => ({
  entry: e.entry,
  status: e.status_as_of_2026_12_27,
  dates: e.dates_found,
  text: e.text,
}));

const recycledContent = [
  { year: "2030", point: "(a)", target: "30 %", scope: "contact-sensitive packaging made from PET as the major component, except single-use plastic beverage bottles" },
  { year: "2030", point: "(b)", target: "10 %", scope: "contact-sensitive packaging made from plastic materials other than PET, except single-use plastic beverage bottles" },
  { year: "2030", point: "(c)", target: "30 %", scope: "single-use plastic beverage bottles" },
  { year: "2030", point: "(d)", target: "35 %", scope: "plastic packaging other than those referred to in points (a), (b) and (c)" },
  { year: "2040", point: "(a)", target: "50 %", scope: "contact-sensitive packaging made from PET as the major component, except single-use plastic beverage bottles" },
  { year: "2040", point: "(b)", target: "25 %", scope: "contact-sensitive packaging made from plastic materials other than PET, except single-use plastic beverage bottles" },
  { year: "2040", point: "(c)", target: "65 %", scope: "single-use plastic beverage bottles" },
  { year: "2040", point: "(d)", target: "65 %", scope: "plastic packaging other than those referred to in points (a), (b) and (c)" },
];

const reuseTargets = [
  { year: "2030", target: "40 %", provision: "Article 29(1)", text: "at least 40 % of such packaging in total is reusable packaging within a re-use system" },
  { year: "2040", target: "70 %", provision: "Article 29(1)", text: "endeavour to use at least 70 % of the packaging referred to in the first subparagraph in a reusable format within a re-use system" },
];

const wasteReduction = [
  { by: "2030", target: "5 %", provision: "Article 43(1)(a)" },
  { by: "2035", target: "10 %", provision: "Article 43(1)(b)" },
  { by: "2040", target: "15 %", provision: "Article 43(1)(c)" },
];

const recyclabilityGrades = [
  { year: "2030", grade: "A", dfr: "higher or equal to 95 %", note: "grades A, B or C may be placed on the market" },
  { year: "2030", grade: "B", dfr: "higher or equal to 80 %", note: "grades A, B or C may be placed on the market" },
  { year: "2030", grade: "C", dfr: "higher or equal to 70 %", note: "grades A, B or C may be placed on the market" },
  { year: "2038", grade: "A", dfr: "higher or equal to 95 %", note: "only grades A or B may be placed on the market" },
  { year: "2038", grade: "B", dfr: "higher or equal to 80 %", note: "only grades A or B may be placed on the market" },
  { year: "2038", grade: "C", dfr: "higher or equal to 70 %", note: "Grade C CANNOT BE PLACED ON THE MARKET" },
];

const pfasLimits = [
  { point: "(a)", limit: "25 ppb", text: "25 ppb for any PFAS as measured with targeted PFAS analysis (polymeric PFAS excluded from quantification)" },
  { point: "(b)", limit: "250 ppb", text: "250 ppb for the sum of PFAS measured as the sum of targeted PFAS analysis, where applicable with prior degradation of precursors (polymeric PFAS excluded from quantification)" },
  { point: "(c)", limit: "50 ppm", text: "50 ppm for PFASs (including polymeric PFAS); if total fluorine exceeds 50 mg/kg proof of the quantity of fluorine measured as content of either PFAS or non-PFAS" },
];

const slim = {
  annex_I_categories: ANNEX_I_CATEGORIES,
  annex_II_substances: SOURCE.part_A_rohs.annex_II.substances_verbatim,
  annex_III: annexIii.map((e) => ({
    entry: e.entry,
    status: e.status,
    dates: e.dates,
    text: e.text,
  })),
  annex_IV: annexIv.map((e) => ({
    entry: e.entry,
    status: e.status,
    text: e.text,
  })),
  rohs_timeline: SOURCE.part_A_rohs.timeline,
  ppwr_timeline: SOURCE.part_B_ppwr.timeline,
  definitions: definitions.map((d) => ({
    instrument: d.instrument,
    number: d.number,
    label: d.label,
    term: d.term,
    aliases: d.aliases,
  })),
  pfas_limits: pfasLimits,
  heavy_metals: "100 mg/kg",
  recyclability_grades: recyclabilityGrades,
  recycled_content: recycledContent,
  reuse_targets: reuseTargets,
  waste_reduction: wasteReduction,
  acts_2026: [
    { celex: "32026D0429", citation: "(EU) 2026/429" },
    { celex: "32026D1948", citation: "(EU) 2026/1948" },
    { celex: "32026R2859", citation: "(EU) 2026/2859" },
  ],
};

writeFileSync(
  join(ROOT, "src/data/rohs-ppwr/definitions-index.json"),
  JSON.stringify(definitions, null, 2) + "\n",
);
writeFileSync(
  join(ROOT, "src/data/rohs-ppwr/slim-index.json"),
  JSON.stringify(slim, null, 2) + "\n",
);

const sparql = SOURCE.check_sources.sparql;
const stable = {};
for (const [key, value] of Object.entries(sparql)) {
  if (value.use_as_pin_check === true && value.stable_across_3_runs === true) {
    stable[key] = {
      sparql: value.query,
      expected_row_count: value.row_counts[0],
      columns: value.columns,
      expected_rows: value.rows,
    };
  }
}
writeFileSync(
  join(ROOT, "scripts/pins/m9-sparql.json"),
  JSON.stringify(stable, null, 2) + "\n",
);

console.log(
  JSON.stringify(
    {
      definitions: definitions.length,
      annex_III: annexIii.length,
      annex_IV: annexIv.length,
      stable_sparql: Object.keys(stable),
    },
    null,
    2,
  ),
);
