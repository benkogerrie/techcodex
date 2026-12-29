/**
 * Slim Module 9 ModuleDoc for the MCP Worker catalog and search index.
 * Section bodies and definition verbatim live in static JSON assets.
 */
import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import {
  ROHS_BASE_SOURCE,
  ROHS_CONSOLIDATION_ID,
  ROHS_PPWR_COUNTS as C,
  ROHS_PPWR_ID,
  ROHS_PPWR_SLUG,
  ROHS_SOURCE,
} from "./meta";
import slim from "./slim-index.json";

function section(
  slug: string,
  title: string,
  summary: string,
  citations: string[],
  extra: { items?: CatalogItem[]; blocks?: SectionDoc["blocks"]; source?: SectionDoc["source"] } = {},
): SectionDoc {
  return {
    id: slug,
    slug,
    title,
    summary,
    citations,
    source: extra.source ?? ROHS_SOURCE,
    items: extra.items,
    itemsLayout: extra.items ? "hidden" : undefined,
    blocks: extra.blocks ?? [{ type: "p", text: summary }],
  };
}

const keywordBlock = (text: string): SectionDoc["blocks"][number] => ({
  type: "p",
  text,
});

const timelineItems: CatalogItem[] = [
  ...slim.rohs_timeline.map((t, i) => ({
    id: `rohs-timeline-${String(i + 1).padStart(2, "0")}`,
    citation: t.source,
    title: t.date,
    text: `${t.date} ${t.event} ${t.source} RoHS 2011/65/EU 02011L0065-20260701`,
    part: "rohs",
  })),
  ...slim.ppwr_timeline.map((t, i) => ({
    id: `ppwr-timeline-${String(i + 1).padStart(2, "0")}`,
    citation: t.source,
    title: t.date,
    text: `${t.date} ${t.event} ${t.source} PPWR 2025/40 32025R0040`,
    part: "ppwr",
  })),
];

const rohsDefItems: CatalogItem[] = slim.definitions
  .filter((d) => d.instrument === "rohs")
  .map((d) => ({
    id: `rohs-art-3-${d.number}`,
    citation: `RoHS Article 3, point ${d.label}`,
    title: d.term,
    text: ["rohs", d.term, d.label, `rohs-${d.number}`, ...d.aliases].join(" "),
    part: "rohs",
  }));

const ppwrDefItems: CatalogItem[] = slim.definitions
  .filter((d) => d.instrument === "ppwr")
  .map((d) => ({
    id: `ppwr-art-3-${d.number}`,
    citation: `PPWR Article 3(1), point ${d.label}`,
    title: d.term,
    text: ["ppwr", d.term, d.label, `ppwr-${d.number}`, ...d.aliases].join(" "),
    part: "ppwr",
  }));

const annexIItems: CatalogItem[] = slim.annex_I_categories.map((name, i) => ({
  id: `annex-i-${i + 1}`,
  citation: `Annex I, category ${i + 1}`,
  title: `${i + 1}. ${name}`,
  text: name,
  part: "annex-i",
}));

const annexIIItems: CatalogItem[] = slim.annex_II_substances.map((s, i) => ({
  id: `annex-ii-${i + 1}`,
  citation: `Annex II, substance ${i + 1}`,
  title: s,
  text: `${s} RoHS 0.1% cadmium 0.01%`,
  part: "annex-ii",
}));

const annexIIIItems: CatalogItem[] = slim.annex_III.map((e) => ({
  id: `annex-iii-${e.entry.replace(/[^a-zA-Z0-9]+/g, "-")}`,
  citation: `Annex III, entry ${e.entry}`,
  title: `Entry ${e.entry}`,
  text: [e.entry, e.status, ...(e.dates ?? []), e.text].join(" "),
  part: e.status === "header" ? "header" : "substantive",
}));

const annexIVItems: CatalogItem[] = slim.annex_IV.map((e) => ({
  id: `annex-iv-${e.entry.replace(/[^a-zA-Z0-9]+/g, "-")}`,
  citation: `Annex IV, entry ${e.entry}`,
  title: `Entry ${e.entry}`,
  text: [e.entry, e.status, e.text].join(" "),
  part: "annex-iv",
}));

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

const recyclabilityItems: CatalogItem[] = slim.recyclability_grades.map((g) => ({
  id: `grade-${g.year}-${g.grade}`,
  citation: `Annex II Table 3, ${g.year} Grade ${g.grade}`,
  title: `${g.year} Grade ${g.grade}`,
  text: `${g.year} Grade ${g.grade} ${g.dfr} ${g.note} recyclability A B C 2030 2038`,
  part: "grade",
}));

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

const acts2026Items: CatalogItem[] = slim.acts_2026.map((a) => ({
  id: a.celex.toLowerCase(),
  citation: a.celex,
  title: a.citation,
  text: `${a.celex} ${a.citation} Article 45(3) 1 January 2032 pallet wrappings crystal glass`,
  part: "2026-act",
}));

export const rohsPpwrModuleSlim: ModuleDoc = {
  id: ROHS_PPWR_ID,
  slug: ROHS_PPWR_SLUG,
  title:
    "EU RoHS Directive 2011/65/EU and Packaging and Packaging Waste Regulation (EU) 2025/40",
  shortTitle: "RoHS 2011/65/EU & PPWR 2025/40",
  status: "live",
  version: `2026-07-01 (RoHS ${ROHS_CONSOLIDATION_ID}) + PPWR 32025R0040`,
  officialCitation:
    "Directive 2011/65/EU of the European Parliament and of the Council of 8 June 2011 on the restriction of the use of certain hazardous substances in electrical and electronic equipment (recast); Regulation (EU) 2025/40 of the European Parliament and of the Council of 19 December 2024 on packaging and packaging waste, amending Regulation (EU) 2019/1020 and Directive (EU) 2019/904, and repealing Directive 94/62/EC",
  officialSource: ROHS_BASE_SOURCE,
  effectiveDate: "2011-07-21",
  lastVerified: "2026-12-29",
  publishedDate: "2011-07-01",
  summary: `Live dataset of Directive 2011/65/EU as consolidated in ${ROHS_CONSOLIDATION_ID} (M1–M88) and Regulation (EU) 2025/40 (original English OJ text 32025R0040). Publishes all ${C.rohs_article_3_definitions} RoHS Article 3 definitions, ${C.rohs_annex_I_categories} Annex I EEE categories, ${C.rohs_annex_II_substances} Annex II restricted substances, ${C.rohs_annex_III_substantive_entries} Annex III substantive exemptions, ${C.rohs_annex_IV_numbered_entries} Annex IV entries, ${C.ppwr_article_3_numbered_definitions} PPWR Article 3 definitions, ${C.ppwr_timeline_entries} PPWR timeline dates, PFAS limits 25 ppb / 250 ppb / 50 ppm, heavy metals 100 mg/kg, recyclability grades A/B/C, recycled plastic content and reuse targets, and 2026 acts 32026D0429, 32026D1948 and 32026R2859. Future RoHS consolidation 02011L0065-20270813 (M89 32025L2456) is recorded as not the current pin. 32026L2867 (M90) is not in the pin and is not in 02011L0065-20270813.`,
  sections: [
    section(
      "overview",
      "Overview & legal basis",
      "Directive 2011/65/EU (RoHS) pinned at 02011L0065-20260701 and Regulation (EU) 2025/40 (PPWR, 32025R0040). Cross-links REACH, ESPR and the Battery Regulation.",
      ["Directive 2011/65/EU (CELEX 32011L0065)", "consolidated 02011L0065-20260701", "Regulation (EU) 2025/40 (CELEX 32025R0040)"],
      {
        blocks: [
          keywordBlock(
            "RoHS 2011/65/EU 32011L0065 02011L0065-20260701 02011L0065-20270813 M89 32025L2456 M90 32026L2867 PPWR 2025/40 32025R0040 32026D0429 32026D1948 32026R2859 REACH 1907/2006 ESPR 2024/1781 Battery Regulation 2023/1542 PFAS 25 ppb 250 ppb 50 ppm 100 mg/kg",
          ),
        ],
      },
    ),
    section(
      "timeline",
      "Timeline",
      `${C.rohs_timeline_entries} RoHS dates and ${C.ppwr_timeline_entries} PPWR dates, including PFAS from 12 August 2026 and Directive (EU) 2025/2456 from 13 August 2027.`,
      ["Article 27", "Article 4", "Article 71", "Article 5(5)"],
      { items: timelineItems },
    ),
    section(
      "rohs-definitions",
      "RoHS Article 3 definitions",
      `All ${C.rohs_article_3_definitions} official RoHS Article 3 definitions from consolidated text ${ROHS_CONSOLIDATION_ID}, numbered (1) to (28). Disambiguate from PPWR with prefix rohs-.`,
      ["Article 3", "Directive 2011/65/EU"],
      { items: rohsDefItems },
    ),
    section(
      "ppwr-definitions",
      "PPWR Article 3 definitions",
      `All ${C.ppwr_article_3_numbered_definitions} official PPWR Article 3 numbered definitions from 32025R0040, numbered (1) to (71). Disambiguate from RoHS with prefix ppwr-.`,
      ["Article 3", "Regulation (EU) 2025/40"],
      { items: ppwrDefItems, source: { name: "EUR-Lex — Regulation (EU) 2025/40 (CELEX 32025R0040)", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025R0040", celex: "32025R0040" } },
    ),
    section(
      "rohs-scope-categories",
      "RoHS scope and Annex I EEE categories",
      `Article 2 scope and the ${C.rohs_annex_I_categories} Annex I EEE categories, plus Articles 4 and 5 (prevention and exemption procedure, including the Article 5(5) renewal caveat).`,
      ["Article 2", "Article 4", "Article 5", "Annex I"],
      { items: annexIItems },
    ),
    section(
      "rohs-annex-ii",
      "RoHS Annex II restricted substances",
      `${C.rohs_annex_II_substances} restricted substances: 0.1 % by weight in homogeneous materials, except cadmium at 0.01 %.`,
      ["Annex II", "Article 4"],
      { items: annexIIItems },
    ),
    section(
      "rohs-annex-iii",
      "RoHS Annex III exemptions",
      `${C.rohs_annex_III_table_rows_excluding_header} table rows (${C.rohs_annex_III_grouping_headers} grouping headers; ${C.rohs_annex_III_substantive_entries} substantive entries). Subject to the Article 5(5) renewal/validity caveat.`,
      ["Annex III", "Article 5(5)"],
      { items: annexIIIItems },
    ),
    section(
      "rohs-annex-iv",
      "RoHS Annex IV exemptions",
      `${C.rohs_annex_IV_numbered_entries} numbered Annex IV entries specific to medical devices and monitoring and control instruments (entry 31 deleted; 31a remains).`,
      ["Annex IV"],
      { items: annexIVItems },
    ),
    section(
      "ppwr-substances",
      "PPWR PFAS and heavy metals",
      "Article 5: PFAS limits 25 ppb / 250 ppb / 50 ppm (total fluorine > 50 mg/kg) from 12 August 2026; heavy-metal sum 100 mg/kg.",
      ["Article 5", "Regulation (EU) 2025/40"],
      {
        items: pfasItems,
        source: { name: "EUR-Lex — Regulation (EU) 2025/40 (CELEX 32025R0040)", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025R0040", celex: "32025R0040" },
      },
    ),
    section(
      "ppwr-recyclability",
      "PPWR recyclability grades A/B/C",
      "Article 6 and Annex II Table 3: recyclability performance grades A, B and C. From 1 January 2030 grades A/B/C; from 1 January 2038 only A or B.",
      ["Article 6", "Annex II"],
      {
        items: recyclabilityItems,
        source: { name: "EUR-Lex — Regulation (EU) 2025/40 (CELEX 32025R0040)", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025R0040", celex: "32025R0040" },
      },
    ),
    section(
      "ppwr-recycled-content-reuse",
      "PPWR recycled plastic content and reuse targets",
      "Article 7 minimum recycled plastic content (2030/2040) and Article 29 reuse targets (40 % in 2030 / 70 % endeavour in 2040).",
      ["Article 7", "Article 29"],
      {
        items: recycledReuseItems,
        source: { name: "EUR-Lex — Regulation (EU) 2025/40 (CELEX 32025R0040)", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025R0040", celex: "32025R0040" },
      },
    ),
    section(
      "ppwr-labelling-waste",
      "PPWR labelling and waste reduction",
      "Article 12 labelling, Article 43 waste-prevention targets (5 % / 10 % / 15 %), Article 50 deposit and return, Article 52 recycling targets.",
      ["Article 12", "Article 43", "Article 50", "Article 52"],
      {
        items: labellingWasteItems,
        source: { name: "EUR-Lex — Regulation (EU) 2025/40 (CELEX 32025R0040)", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025R0040", celex: "32025R0040" },
      },
    ),
    section(
      "ppwr-2026-acts",
      "PPWR 2026 acts",
      "Commission Delegated Decision (EU) 2026/429, Commission Delegated Decision (EU) 2026/1948, and Regulation (EU) 2026/2859 (suspension of Article 45(3) through 1 January 2032).",
      ["32026D0429", "32026D1948", "32026R2859", "Article 45(3)"],
      {
        items: acts2026Items,
        source: { name: "EUR-Lex — Regulation (EU) 2025/40 (CELEX 32025R0040)", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025R0040", celex: "32025R0040" },
      },
    ),
  ],
};
