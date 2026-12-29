import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import {
  BATTERY_MODULE_PATH,
  ESPR_MODULE_PATH,
  PPWR_ELI_PAGE,
  PPWR_EURLEX_BASE,
  PPWR_SOURCE,
  REACH_MODULE_PATH,
  ROHS_BASE_SOURCE,
  ROHS_CONSOLIDATION_ID,
  ROHS_ELI_PAGE,
  ROHS_EURLEX_BASE,
  ROHS_EURLEX_CONSOLIDATED,
  ROHS_EURLEX_FUTURE,
  ROHS_FUTURE_CONSOLIDATION_ID,
  ROHS_PPWR_COUNTS as C,
  ROHS_PPWR_ID,
  ROHS_PPWR_SLUG,
  ROHS_SOURCE,
} from "./meta";
import {
  ANNEX_I,
  ANNEX_I_CATEGORIES,
  ANNEX_II,
  ANNEX_III,
  ANNEX_IV,
  CROSS_REFERENCES,
  META_PPWR,
  META_ROHS,
  PPWR_DEFINITIONS,
  PPWR_QUANTITATIVE,
  PPWR_STRUCTURE,
  PPWR_TIMELINE,
  ROHS_DEFINITIONS,
  ROHS_TIMELINE,
  SOURCE,
  VERIFICATION_DATE,
  definitionAnchor,
  definitionUrls,
  formattedDefinitionText,
} from "./source";
import slim from "./slim-index.json";

function rohsDefsPath(): string {
  return `/modules/${ROHS_PPWR_SLUG}/rohs-definitions`;
}
function ppwrDefsPath(): string {
  return `/modules/${ROHS_PPWR_SLUG}/ppwr-definitions`;
}

const unconsolidatedRohs = META_ROHS.unconsolidated_amending_acts_relative_to_pin;
const m89 = unconsolidatedRohs[0];
const m90 = unconsolidatedRohs.find((a) => a.celex === "32026L2867");
const future = META_ROHS.future_consolidation;
const delegated = META_ROHS.delegated_amending_directives_2024_2026;
const suspending = META_PPWR.suspending_act;
const related2026 = META_PPWR.delegated_and_related_acts.filter(
  (a) => a.celex === "32026D0429" || a.celex === "32026D1948",
);
const annexIiiStatus = ANNEX_III.counts;
const annexIvStatus = ANNEX_IV.counts;

const overview: SectionDoc = {
  id: "overview",
  slug: "overview",
  title: "Overview & legal basis",
  summary:
    "Directive 2011/65/EU (RoHS) as consolidated in 02011L0065-20260701 (M1–M88) and Regulation (EU) 2025/40 (PPWR, original English OJ text 32025R0040). Future RoHS consolidation 02011L0065-20270813 (M89 32025L2456) is published but is not the current pin. 32026L2867 (M90) is not in the pin and is not in 02011L0065-20270813.",
  citations: [
    "Directive 2011/65/EU (CELEX 32011L0065)",
    "consolidated 02011L0065-20260701",
    "Regulation (EU) 2025/40 (CELEX 32025R0040)",
    "Directive (EU) 2025/2456 (CELEX 32025L2456)",
    "Directive (EU) 2026/2867 (CELEX 32026L2867)",
  ],
  source: ROHS_SOURCE,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Pillar A", value: "Directive 2011/65/EU (RoHS)" },
        { label: "RoHS full title", value: META_ROHS.title },
        { label: "RoHS CELEX (authentic act)", value: META_ROHS.base_celex, href: ROHS_EURLEX_BASE },
        { label: "RoHS CELEX (pinned consolidation)", value: META_ROHS.pinned_text, href: ROHS_EURLEX_CONSOLIDATED },
        { label: "RoHS consolidation label", value: META_ROHS.pinned_text_label },
        { label: "RoHS ELI", value: META_ROHS.eli, href: ROHS_ELI_PAGE },
        { label: "RoHS OJ", value: META_ROHS.oj_reference },
        { label: "RoHS document date", value: META_ROHS.document_date },
        { label: "RoHS entry into force", value: META_ROHS.entry_into_force },
        { label: "RoHS SHA-256 (EN XHTML 02011L0065-20260701)", value: META_ROHS.sha256_pinned_en_xhtml },
        { label: "Pillar B", value: "Regulation (EU) 2025/40 (PPWR)" },
        { label: "PPWR full title", value: META_PPWR.title },
        { label: "PPWR CELEX (pinned original OJ text)", value: META_PPWR.pinned_text, href: PPWR_EURLEX_BASE },
        { label: "PPWR pin kind", value: META_PPWR.pinned_text_kind },
        { label: "PPWR ELI", value: META_PPWR.eli, href: PPWR_ELI_PAGE },
        { label: "PPWR OJ", value: META_PPWR.oj_reference },
        { label: "PPWR publication date", value: META_PPWR.publication_date },
        { label: "PPWR entry into force", value: META_PPWR.entry_into_force },
        { label: "PPWR general application", value: META_PPWR.general_application },
        { label: "PPWR SHA-256 (EN XHTML 32025R0040)", value: META_PPWR.sha256_pinned_en_xhtml },
        { label: "RoHS Article 3 definitions", value: String(C.rohs_article_3_definitions) },
        { label: "PPWR Article 3 definitions", value: String(C.ppwr_article_3_numbered_definitions) },
        { label: "Last verified", value: VERIFICATION_DATE },
      ],
    },
    { type: "h2", id: "rohs-pin", text: "Pillar A — pinned RoHS text" },
    {
      type: "p",
      text: `This module follows the English CELLAR XHTML of consolidated text ${META_ROHS.pinned_text} (${META_ROHS.pinned_text_label}). The authentic act is CELEX ${META_ROHS.base_celex}, ${META_ROHS.oj_reference}, document date ${META_ROHS.document_date}. Entry into force: ${META_ROHS.entry_into_force}. ${META_ROHS.pin_reason} Amending acts incorporated in the pin: ${META_ROHS.amending_acts_incorporated_in_pin}. Unconsolidated 2024–2026 delegated amending directives: ${String(C.rohs_unconsolidated_delegated_amending_directives_2024_2026)}.`,
    },
    { type: "h2", id: "future-consolidation", text: "Future consolidation — not the current pin" },
    {
      type: "note",
      title: `${ROHS_FUTURE_CONSOLIDATION_ID} (label ${future.label})`,
      text: `${future.status} SHA-256 ${future.sha256_en_xhtml}. Incorporates ${future.incorporates.join(" and ")}. Consolidation date ${future.consolidation_date}. M89 = ${m89.celex} applies from ${m89.applies_from}: ${m89.effect} See ${ROHS_EURLEX_FUTURE}. 32026L2867 is not incorporated in ${ROHS_FUTURE_CONSOLIDATION_ID}.`,
    },
    {
      type: "note",
      title: "32026L2867 (M90) — not in pinned consolidation 02011L0065-20260701",
      text: m90
        ? `${m90.title}. ${m90.oj}. Applies from ${m90.applies_from}. ${m90.effect}`
        : "Directive (EU) 2026/2867, OJ L, 2026/2867, 29.12.2026. Transposition by 19 January 2029; measures from 19 January 2029; listed provisions from 19 July 2029. Annex III and Annex IV are not amended. Not in 02011L0065-20260701 or 02011L0065-20270813.",
    },
    { type: "h2", id: "delegated-2024-2025", text: "Delegated amending directives 2024–2025 (all in the pin)" },
    {
      type: "table",
      caption: `${C.rohs_delegated_amending_directives_2024_2026} delegated amending directives, all incorporated in ${META_ROHS.pinned_text}. No 2026 delegated amending directive was found.`,
      columns: ["Marker", "CELEX", "Applies from", "Annex effect"],
      rows: delegated.map((a) => [a.marker, a.celex, a.applies_from, a.annex_effect]),
    },
    { type: "h2", id: "ppwr-pin", text: "Pillar B — pinned PPWR text" },
    {
      type: "p",
      text: `${META_PPWR.pin_reason} English consolidation available: ${String(META_PPWR.english_consolidation_available)}. Amending acts: ${String(META_PPWR.amending_acts_count)}. Corrigenda: ${String(C.ppwr_corrigenda)} (English corrigenda: ${String(C.ppwr_english_corrigenda)}). Entry into force ${META_PPWR.entry_into_force}; general application ${META_PPWR.general_application}; Article 67(5) from ${META_PPWR.article_67_5_application}.`,
    },
    { type: "h2", id: "what-this-module-publishes", text: "What this module publishes" },
    {
      type: "ul",
      items: [
        `RoHS: all ${C.rohs_article_3_definitions} Article 3 definitions, ${C.rohs_annex_I_categories} Annex I EEE categories, ${C.rohs_annex_II_substances} Annex II restricted substances (0.1 % / Cd 0.01 %), ${C.rohs_annex_III_substantive_entries} Annex III substantive exemptions (plus ${C.rohs_annex_III_grouping_headers} grouping headers), ${C.rohs_annex_IV_numbered_entries} Annex IV numbered entries, ${C.rohs_timeline_entries} timeline dates.`,
        `PPWR: all ${C.ppwr_article_3_numbered_definitions} Article 3 numbered definitions, ${C.ppwr_timeline_entries} timeline dates, PFAS limits 25 ppb / 250 ppb / 50 ppm (total F > 50 mg/kg from 12 August 2026), heavy metals 100 mg/kg, recyclability grades A/B/C (2030/2038), recycled plastic content and reuse targets (2030/2040), labelling and waste-reduction targets, and 2026 acts (EU) 2026/429, (EU) 2026/1948 and (EU) 2026/2859.`,
      ],
    },
    { type: "h2", id: "cross-references", text: "Cross-references to existing TechCodex modules" },
    {
      type: "meta",
      fields: [
        { label: "Module 2 — REACH SVHC / OEL", value: "eu-reach-svhc-oel", href: REACH_MODULE_PATH },
        { label: "Module 8 — ESPR", value: "eu-espr-2024-1781", href: ESPR_MODULE_PATH },
        { label: "Module 6 — Battery Regulation", value: "eu-battery-regulation-2023-1542", href: BATTERY_MODULE_PATH },
      ],
    },
    {
      type: "ul",
      items: [
        ...CROSS_REFERENCES.rohs_to_reach.map((r) => `RoHS → REACH, ${r.provision}: ${r.note}`),
        `RoHS → Battery Regulation: ${CROSS_REFERENCES.rohs_to_battery_regulation.note}`,
        ...CROSS_REFERENCES.ppwr_to_reach.map((r) => `PPWR → REACH, ${r.provision}: ${r.note}`),
        ...CROSS_REFERENCES.ppwr_to_espr.map((r) => `PPWR → ESPR, ${r.provision}: ${r.note}`),
      ],
    },
  ],
};

const timelineItems: CatalogItem[] = [
  ...ROHS_TIMELINE.map((t, i) => ({
    id: `rohs-timeline-${String(i + 1).padStart(2, "0")}`,
    citation: t.source,
    title: `${t.date} — ${t.event}`,
    text: [t.date, t.event, t.source, "RoHS"].join(". "),
    part: "rohs",
  })),
  ...PPWR_TIMELINE.map((t, i) => ({
    id: `ppwr-timeline-${String(i + 1).padStart(2, "0")}`,
    citation: t.source,
    title: `${t.date} — ${t.event}`,
    text: [t.date, t.event, t.source, "PPWR"].join(". "),
    part: "ppwr",
  })),
];

const timeline: SectionDoc = {
  id: "timeline",
  slug: "timeline",
  title: "Timeline",
  summary: `All ${C.rohs_timeline_entries} RoHS dates from ${ROHS_CONSOLIDATION_ID} and all ${C.ppwr_timeline_entries} PPWR dates from 32025R0040.`,
  citations: ["Article 27", "Article 4", "Article 71", "Article 5(5)", "32025L2456", "32026L2867"],
  source: ROHS_SOURCE,
  items: timelineItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "RoHS entries", value: String(C.rohs_timeline_entries) },
        { label: "PPWR entries", value: String(C.ppwr_timeline_entries) },
        { label: "RoHS entry into force", value: "2011-07-21" },
        { label: "PPWR general application", value: "2026-08-12" },
        { label: "PFAS food-contact packaging", value: "2026-08-12" },
        { label: "M89 applies", value: "2027-08-13" },
      ],
    },
    { type: "h2", id: "rohs-dates", text: "RoHS dates" },
    {
      type: "table",
      caption: `${C.rohs_timeline_entries} verified RoHS dates.`,
      columns: ["Date", "Event", "Source"],
      rows: ROHS_TIMELINE.map((t) => [t.date, t.event, t.source]),
    },
    { type: "h2", id: "ppwr-dates", text: "PPWR dates" },
    {
      type: "table",
      caption: `${C.ppwr_timeline_entries} verified PPWR dates.`,
      columns: ["Date", "Event", "Source"],
      rows: PPWR_TIMELINE.map((t) => [t.date, t.event, t.source]),
    },
  ],
};

const rohsDefinitionItems: CatalogItem[] = ROHS_DEFINITIONS.map((d) => {
  const urls = definitionUrls(d);
  return {
    id: definitionAnchor("rohs", d.number),
    citation: `Article 3, point ${d.label}`,
    title: d.term,
    text: formattedDefinitionText(d),
    href: `${rohsDefsPath()}#${urls.fragment}`,
    html: urls.html,
    md: urls.md,
    json: urls.json,
    part: "rohs",
  };
});

const rohsDefinitions: SectionDoc = {
  id: "rohs-definitions",
  slug: "rohs-definitions",
  title: "RoHS Article 3 definitions",
  summary: `All ${C.rohs_article_3_definitions} official RoHS Article 3 definitions from consolidated text ${ROHS_CONSOLIDATION_ID}, numbered (1) to (28).`,
  citations: ["Article 3"],
  source: ROHS_SOURCE,
  items: rohsDefinitionItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Definitions", value: String(C.rohs_article_3_definitions) },
        { label: "Consolidation", value: ROHS_CONSOLIDATION_ID, href: ROHS_EURLEX_CONSOLIDATED },
        { label: "(1)", value: "electrical and electronic equipment" },
        { label: "Disambiguation", value: "Prefix queries with rohs- (e.g. rohs-1, rohs:manufacturer)" },
      ],
    },
    { type: "p", text: "For the purposes of this Directive, the following definitions apply (Article 3):" },
    {
      type: "deflist",
      items: ROHS_DEFINITIONS.map((d) => ({
        term: `${d.label} ${d.term}`,
        citation: `Article 3, point ${d.label}`,
        definition: formattedDefinitionText(d),
      })),
    },
  ],
};

const ppwrDefinitionItems: CatalogItem[] = PPWR_DEFINITIONS.map((d) => {
  const urls = definitionUrls(d);
  return {
    id: definitionAnchor("ppwr", d.number),
    citation: `Article 3(1), point ${d.label}`,
    title: d.term,
    text: formattedDefinitionText(d),
    href: `${ppwrDefsPath()}#${urls.fragment}`,
    html: urls.html,
    md: urls.md,
    json: urls.json,
    part: "ppwr",
  };
});

const ppwrDefinitions: SectionDoc = {
  id: "ppwr-definitions",
  slug: "ppwr-definitions",
  title: "PPWR Article 3 definitions",
  summary: `All ${C.ppwr_article_3_numbered_definitions} official PPWR Article 3 numbered definitions from 32025R0040, numbered (1) to (71).`,
  citations: ["Article 3"],
  source: PPWR_SOURCE,
  items: ppwrDefinitionItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Definitions", value: String(C.ppwr_article_3_numbered_definitions) },
        { label: "CELEX", value: META_PPWR.pinned_text, href: PPWR_EURLEX_BASE },
        { label: "(1)", value: "packaging" },
        { label: "Disambiguation", value: "Prefix queries with ppwr- (e.g. ppwr-1, ppwr:manufacturer)" },
      ],
    },
    { type: "p", text: "For the purposes of this Regulation, the following definitions apply (Article 3(1)):" },
    {
      type: "deflist",
      items: PPWR_DEFINITIONS.map((d) => ({
        term: `${d.label} ${d.term}`,
        citation: `Article 3(1), point ${d.label}`,
        definition: formattedDefinitionText(d),
      })),
    },
    { type: "excerpt", citation: "Article 3 closing", text: SOURCE.part_B_ppwr.article_3_closing_text },
  ],
};

const annexIItems: CatalogItem[] = ANNEX_I_CATEGORIES.map((name, i) => ({
  id: `annex-i-${i + 1}`,
  citation: `Annex I, category ${i + 1}`,
  title: `${i + 1}. ${name}`,
  text: name,
  part: "annex-i",
}));

const rohsScope: SectionDoc = {
  id: "rohs-scope-categories",
  slug: "rohs-scope-categories",
  title: "RoHS scope and Annex I EEE categories",
  summary: `Article 2 scope, ${C.rohs_annex_I_categories} Annex I EEE categories, Article 4 prevention and Article 5 exemption procedure including the Article 5(5) renewal caveat.`,
  citations: ["Article 2", "Article 4", "Article 5", "Annex I"],
  source: ROHS_SOURCE,
  items: annexIItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [{ label: "Annex I categories", value: String(C.rohs_annex_I_categories) }],
    },
    { type: "h2", id: "article-2", text: "Article 2 — Scope" },
    { type: "excerpt", citation: "Article 2", text: SOURCE.part_A_rohs.scope_article_2.text },
    { type: "h2", id: "annex-i", text: "Annex I — Categories of EEE" },
    {
      type: "table",
      caption: `${C.rohs_annex_I_categories} EEE categories.`,
      columns: ["Category", "Description"],
      rows: ANNEX_I_CATEGORIES.map((name, i) => [String(i + 1), name]),
    },
    { type: "excerpt", citation: "Annex I", text: ANNEX_I.verbatim },
    { type: "h2", id: "article-4", text: "Article 4 — Prevention" },
    { type: "excerpt", citation: "Article 4", text: SOURCE.part_A_rohs.article_4.text },
    { type: "h2", id: "article-5", text: "Article 5 — Adaptation of the Annexes" },
    { type: "excerpt", citation: "Article 5", text: SOURCE.part_A_rohs.article_5.text },
  ],
};

const annexIIItems: CatalogItem[] = ANNEX_II.substances_verbatim.map((s, i) => ({
  id: `annex-ii-${i + 1}`,
  citation: `Annex II, substance ${i + 1}`,
  title: s,
  text: `${s} RoHS 0.1% cadmium 0.01%`,
  part: "annex-ii",
}));

const rohsAnnexII: SectionDoc = {
  id: "rohs-annex-ii",
  slug: "rohs-annex-ii",
  title: "RoHS Annex II restricted substances",
  summary: `${C.rohs_annex_II_substances} restricted substances: 0.1 % by weight in homogeneous materials, except cadmium at 0.01 %.`,
  citations: ["Annex II", "Article 4"],
  source: ROHS_SOURCE,
  items: annexIIItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Restricted substances", value: String(C.rohs_annex_II_substances) },
        { label: "Default limit", value: "0.1 % by weight in homogeneous materials" },
        { label: "Cadmium", value: "0.01 %" },
      ],
    },
    {
      type: "table",
      caption: `${C.rohs_annex_II_substances} Annex II substances and maximum concentration values.`,
      columns: ["#", "Substance"],
      rows: ANNEX_II.substances_verbatim.map((s, i) => [String(i + 1), s]),
    },
    { type: "excerpt", citation: "Annex II", text: ANNEX_II.verbatim },
    { type: "note", title: "Annex II notes", text: ANNEX_II.notes_in_annex },
  ],
};

const annexIIIItems: CatalogItem[] = ANNEX_III.entries.map((e) => ({
  id: `annex-iii-${e.entry.replace(/[^a-zA-Z0-9]+/g, "-")}`,
  citation: `Annex III, entry ${e.entry}`,
  title: `Entry ${e.entry}`,
  text: [e.entry, e.status_as_of_2026_12_27, e.dates_found.join(", "), e.text, e.scope_and_dates].join(" "),
  part: e.status_as_of_2026_12_27 === "header" ? "header" : "substantive",
}));

const rohsAnnexIII: SectionDoc = {
  id: "rohs-annex-iii",
  slug: "rohs-annex-iii",
  title: "RoHS Annex III exemptions",
  summary: `${C.rohs_annex_III_table_rows_excluding_header} table rows (${C.rohs_annex_III_grouping_headers} grouping headers; ${C.rohs_annex_III_substantive_entries} substantive entries). Subject to the Article 5(5) renewal/validity caveat.`,
  citations: ["Annex III", "Article 5(5)"],
  source: ROHS_SOURCE,
  items: annexIIIItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Table rows", value: String(C.rohs_annex_III_table_rows_excluding_header) },
        { label: "Grouping headers", value: String(C.rohs_annex_III_grouping_headers) },
        { label: "Substantive entries", value: String(C.rohs_annex_III_substantive_entries) },
        { label: "Active (as of 2026-12-27)", value: String(annexIiiStatus.active) },
        { label: "Expired", value: String(annexIiiStatus.expired) },
        { label: "Expired, spare parts only", value: String(annexIiiStatus.expired_spare_parts_only) },
        { label: "No expiry stated", value: String(annexIiiStatus.no_expiry_stated) },
      ],
    },
    {
      type: "note",
      title: "Article 5(5) renewal/validity caveat",
      text: ANNEX_III.classification_rule,
    },
    {
      type: "table",
      caption: `${C.rohs_annex_III_table_rows_excluding_header} Annex III rows from ${ROHS_CONSOLIDATION_ID}. Status assessed on 2026-12-27 from dates stated in the pin.`,
      columns: ["Entry", "Status", "Dates", "Text"],
      rows: ANNEX_III.entries.map((e) => [
        e.entry,
        e.status_as_of_2026_12_27,
        e.dates_found.join(", "),
        e.text,
      ]),
    },
  ],
};

const annexIVItems: CatalogItem[] = ANNEX_IV.entries.map((e) => ({
  id: `annex-iv-${e.entry.replace(/[^a-zA-Z0-9]+/g, "-")}`,
  citation: `Annex IV, entry ${e.entry}`,
  title: `Entry ${e.entry}`,
  text: [e.entry, e.status_as_of_2026_12_27, e.dates_found.join(", "), e.text].join(" "),
  part: "annex-iv",
}));

const rohsAnnexIV: SectionDoc = {
  id: "rohs-annex-iv",
  slug: "rohs-annex-iv",
  title: "RoHS Annex IV exemptions",
  summary: `${C.rohs_annex_IV_numbered_entries} numbered Annex IV entries specific to medical devices and monitoring and control instruments (entry 31 deleted; 31a remains).`,
  citations: ["Annex IV"],
  source: ROHS_SOURCE,
  items: annexIVItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Numbered entries", value: String(C.rohs_annex_IV_numbered_entries) },
        { label: "Active", value: String(annexIvStatus.active) },
        { label: "Expired", value: String(annexIvStatus.expired) },
        { label: "Expired, spare parts only", value: String(annexIvStatus.expired_spare_parts_only) },
        { label: "No expiry stated", value: String(annexIvStatus.no_expiry_stated) },
      ],
    },
    { type: "note", title: "Entry 31", text: ANNEX_IV.note },
    {
      type: "table",
      caption: `${C.rohs_annex_IV_numbered_entries} numbered Annex IV entries.`,
      columns: ["Entry", "Status", "Dates", "Text"],
      rows: ANNEX_IV.entries.map((e) => [
        e.entry,
        e.status_as_of_2026_12_27,
        e.dates_found.join(", "),
        e.text,
      ]),
    },
  ],
};

const pfasItems: CatalogItem[] = [
  ...slim.pfas_limits.map((p) => ({
    id: `pfas-${p.point.replace(/[()]/g, "")}`,
    citation: `Article 5(5), point ${p.point}`,
    title: p.limit,
    text: `${p.limit} ${p.text} PFAS 12 August 2026 50 mg/kg`,
    part: "pfas",
  })),
  {
    id: "heavy-metals-100",
    citation: "Article 5(4)",
    title: "Heavy metals 100 mg/kg",
    text: "lead cadmium mercury hexavalent chromium 100 mg/kg Article 5(4)",
    part: "heavy-metals",
  },
];

const ppwrSubstances: SectionDoc = {
  id: "ppwr-substances",
  slug: "ppwr-substances",
  title: "PPWR PFAS and heavy metals",
  summary:
    "Article 5: PFAS limits 25 ppb / 250 ppb / 50 ppm (total fluorine > 50 mg/kg) from 12 August 2026; heavy-metal sum 100 mg/kg.",
  citations: ["Article 5", "Regulation (EU) 2025/40"],
  source: PPWR_SOURCE,
  items: pfasItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "PFAS (a)", value: "25 ppb" },
        { label: "PFAS (b)", value: "250 ppb" },
        { label: "PFAS (c)", value: "50 ppm (total F > 50 mg/kg)" },
        { label: "Applies from", value: "2026-08-12" },
        { label: "Heavy metals", value: "100 mg/kg" },
      ],
    },
    {
      type: "table",
      caption: "Article 5(5) PFAS concentration limits for food-contact packaging.",
      columns: ["Point", "Limit", "Text"],
      rows: slim.pfas_limits.map((p) => [p.point, p.limit, p.text]),
    },
    { type: "excerpt", citation: "Article 5", text: PPWR_QUANTITATIVE.article_5.text },
  ],
};

const recyclabilityItems: CatalogItem[] = slim.recyclability_grades.map((g) => ({
  id: `grade-${g.year}-${g.grade}`,
  citation: `Annex II Table 3, ${g.year} Grade ${g.grade}`,
  title: `${g.year} Grade ${g.grade}`,
  text: `${g.year} Grade ${g.grade} ${g.dfr} ${g.note} recyclability A B C 2030 2038`,
  part: "grade",
}));

const ppwrRecyclability: SectionDoc = {
  id: "ppwr-recyclability",
  slug: "ppwr-recyclability",
  title: "PPWR recyclability grades A/B/C",
  summary:
    "Article 6 and Annex II Table 3: recyclability performance grades A, B and C. From 1 January 2030 grades A/B/C; from 1 January 2038 only A or B.",
  citations: ["Article 6", "Annex II"],
  source: PPWR_SOURCE,
  items: recyclabilityItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "table",
      caption: "Annex II Table 3 recyclability performance grades (design-for-recycling).",
      columns: ["Year", "Grade", "Design for recycling", "Placing on the market"],
      rows: slim.recyclability_grades.map((g) => [g.year, g.grade, g.dfr, g.note]),
    },
    { type: "excerpt", citation: "Article 6", text: PPWR_QUANTITATIVE.article_6.text },
    { type: "excerpt", citation: "Annex II", text: PPWR_QUANTITATIVE.annex_II.text },
  ],
};

const recycledReuseItems: CatalogItem[] = [
  ...slim.recycled_content.map((r) => ({
    id: `recycled-${r.year}-${r.point.replace(/[()]/g, "")}`,
    citation: `Article 7, ${r.year} ${r.point}`,
    title: `${r.year} ${r.target}`,
    text: `${r.year} ${r.point} ${r.target} ${r.scope} recycled plastic content`,
    part: "recycled-content",
  })),
  ...slim.reuse_targets.map((r) => ({
    id: `reuse-${r.year}`,
    citation: r.provision,
    title: `${r.year} ${r.target}`,
    text: `${r.year} ${r.target} ${r.text} reuse`,
    part: "reuse",
  })),
];

const ppwrRecycledReuse: SectionDoc = {
  id: "ppwr-recycled-content-reuse",
  slug: "ppwr-recycled-content-reuse",
  title: "PPWR recycled plastic content and reuse targets",
  summary:
    "Article 7 minimum recycled plastic content (2030/2040) and Article 29 reuse targets (40 % in 2030 / 70 % endeavour in 2040).",
  citations: ["Article 7", "Article 29"],
  source: PPWR_SOURCE,
  items: recycledReuseItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "table",
      caption: "Article 7 minimum recycled content recovered from post-consumer plastic waste.",
      columns: ["Year", "Point", "Target", "Scope"],
      rows: slim.recycled_content.map((r) => [r.year, r.point, r.target, r.scope]),
    },
    { type: "excerpt", citation: "Article 7", text: PPWR_QUANTITATIVE.article_7.text },
    {
      type: "table",
      caption: "Article 29(1) reuse targets.",
      columns: ["Year", "Target", "Provision", "Text"],
      rows: slim.reuse_targets.map((r) => [r.year, r.target, r.provision, r.text]),
    },
    { type: "excerpt", citation: "Article 29", text: PPWR_QUANTITATIVE.article_29.text },
  ],
};

const labellingWasteItems: CatalogItem[] = [
  ...slim.waste_reduction.map((w) => ({
    id: `waste-${w.by}`,
    citation: w.provision,
    title: `${w.by} ${w.target}`,
    text: `packaging waste reduction ${w.target} by ${w.by} ${w.provision}`,
    part: "waste-reduction",
  })),
  {
    id: "labelling-art-12",
    citation: "Article 12",
    title: "Harmonised packaging label",
    text: "Article 12 labelling marking QR code 12 August 2028 material composition",
    part: "labelling",
  },
];

const ppwrLabellingWaste: SectionDoc = {
  id: "ppwr-labelling-waste",
  slug: "ppwr-labelling-waste",
  title: "PPWR labelling and waste reduction",
  summary:
    "Article 12 labelling, Article 43 waste-prevention targets (5 % / 10 % / 15 %), Article 50 deposit and return, Article 52 recycling targets.",
  citations: ["Article 12", "Article 43", "Article 50", "Article 52"],
  source: PPWR_SOURCE,
  items: labellingWasteItems,
  itemsLayout: "table",
  blocks: [
    { type: "h2", id: "article-12", text: "Article 12 — Labelling of packaging" },
    { type: "excerpt", citation: "Article 12", text: PPWR_QUANTITATIVE.article_12.text },
    { type: "h2", id: "article-43", text: "Article 43 — Prevention of packaging waste" },
    {
      type: "table",
      caption: "Article 43(1) packaging waste reduction versus 2018 per capita.",
      columns: ["By", "Target", "Provision"],
      rows: slim.waste_reduction.map((w) => [w.by, w.target, w.provision]),
    },
    { type: "excerpt", citation: "Article 43", text: PPWR_QUANTITATIVE.article_43.text },
    { type: "h2", id: "article-50", text: "Article 50 — Deposit and return systems" },
    { type: "excerpt", citation: "Article 50", text: PPWR_QUANTITATIVE.article_50.text },
    { type: "h2", id: "article-52", text: "Article 52 — Recycling targets" },
    { type: "excerpt", citation: "Article 52", text: PPWR_QUANTITATIVE.article_52.text },
    { type: "h2", id: "article-70-71", text: "Articles 70–71 — Repeal, entry into force and application" },
    { type: "excerpt", citation: "Article 70", text: PPWR_QUANTITATIVE.article_70.text },
    { type: "excerpt", citation: "Article 71", text: PPWR_QUANTITATIVE.article_71.text },
  ],
};

const acts2026Items: CatalogItem[] = slim.acts_2026.map((a) => ({
  id: a.celex.toLowerCase(),
  citation: a.celex,
  title: a.citation,
  text: `${a.celex} ${a.citation} Article 45(3) 1 January 2032 pallet wrappings crystal glass`,
  part: "2026-act",
}));

const ppwr2026Acts: SectionDoc = {
  id: "ppwr-2026-acts",
  slug: "ppwr-2026-acts",
  title: "PPWR 2026 acts",
  summary:
    "Commission Delegated Decision (EU) 2026/429, Commission Delegated Decision (EU) 2026/1948, and Regulation (EU) 2026/2859 (suspension of Article 45(3) through 1 January 2032).",
  citations: ["32026D0429", "32026D1948", "32026R2859", "Article 45(3)"],
  source: PPWR_SOURCE,
  items: acts2026Items,
  itemsLayout: "table",
  blocks: [
    { type: "h2", id: "article-45", text: "Article 45 — Extended producer responsibility" },
    { type: "excerpt", citation: "Article 45", text: PPWR_QUANTITATIVE.article_45.text },
    { type: "h2", id: "act-429", text: "Commission Delegated Decision (EU) 2026/429" },
    {
      type: "p",
      text: `${related2026[0]?.title ?? ""}. OJ publication ${related2026[0]?.oj_publication ?? ""}; entry into force ${related2026[0]?.entry_into_force ?? ""}. ${related2026[0]?.effect ?? ""}`,
    },
    { type: "h2", id: "act-1948", text: "Commission Delegated Decision (EU) 2026/1948" },
    {
      type: "p",
      text: `${related2026[1]?.title ?? ""}. OJ publication ${related2026[1]?.oj_publication ?? ""}; entry into force ${related2026[1]?.entry_into_force ?? ""}. ${related2026[1]?.effect ?? ""}`,
    },
    { type: "h2", id: "act-2859", text: "Regulation (EU) 2026/2859 — suspension of Article 45(3)" },
    {
      type: "p",
      text: `${suspending.title}. ${suspending.oj}. Entry into force ${suspending.entry_into_force}. CELLAR ${suspending.cellar_uri}. SHA-256 ${suspending.sha256_en_xhtml}. Amends PPWR text: ${String(suspending.amends_ppwr)}. ${suspending.effect}`,
    },
    {
      type: "note",
      title: "Proposal 52025PC0982",
      text: META_PPWR.proposal_note ?? "",
    },
    {
      type: "h2",
      id: "ppwr-structure",
      text: "PPWR structure",
    },
    {
      type: "table",
      caption: `${C.ppwr_chapters} chapters and ${C.ppwr_annexes} annexes.`,
      columns: ["Chapter / section", "Title", "Within"],
      rows: PPWR_STRUCTURE.map((s) => [s.chapter ?? s.section ?? "", s.title, s.within ?? ""]),
    },
  ],
};

export const rohsPpwrModule: ModuleDoc = {
  id: ROHS_PPWR_ID,
  slug: ROHS_PPWR_SLUG,
  title:
    "EU RoHS Directive 2011/65/EU and Packaging and Packaging Waste Regulation (EU) 2025/40",
  shortTitle: "RoHS 2011/65/EU & PPWR 2025/40",
  status: "live",
  version: `2026-07-01 (RoHS ${ROHS_CONSOLIDATION_ID}) + PPWR 32025R0040`,
  officialCitation: `${META_ROHS.title}; ${META_PPWR.title}`,
  officialSource: ROHS_BASE_SOURCE,
  effectiveDate: META_ROHS.entry_into_force,
  lastVerified: VERIFICATION_DATE,
  publishedDate: "2011-07-01",
  summary: `Live dataset of Directive 2011/65/EU as consolidated in ${ROHS_CONSOLIDATION_ID} (M1–M88) and Regulation (EU) 2025/40 (original English OJ text 32025R0040). Publishes all ${C.rohs_article_3_definitions} RoHS Article 3 definitions, ${C.rohs_annex_I_categories} Annex I EEE categories, ${C.rohs_annex_II_substances} Annex II restricted substances, ${C.rohs_annex_III_substantive_entries} Annex III substantive exemptions, ${C.rohs_annex_IV_numbered_entries} Annex IV entries, ${C.ppwr_article_3_numbered_definitions} PPWR Article 3 definitions, ${C.ppwr_timeline_entries} PPWR timeline dates, PFAS limits 25 ppb / 250 ppb / 50 ppm, heavy metals 100 mg/kg, recyclability grades A/B/C, recycled plastic content and reuse targets, and 2026 acts 32026D0429, 32026D1948 and 32026R2859. Future RoHS consolidation 02011L0065-20270813 (M89 32025L2456) is recorded as not the current pin.`,
  sections: [
    overview,
    timeline,
    rohsDefinitions,
    ppwrDefinitions,
    rohsScope,
    rohsAnnexII,
    rohsAnnexIII,
    rohsAnnexIV,
    ppwrSubstances,
    ppwrRecyclability,
    ppwrRecycledReuse,
    ppwrLabellingWaste,
    ppwr2026Acts,
  ],
};
