/**
 * Slim ESPR ModuleDoc for the MCP Worker catalog and search index.
 * Section bodies and definition verbatim live in static JSON assets.
 */
import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import {
  ESPR_BASE_SOURCE,
  ESPR_CONSOLIDATION_ID,
  ESPR_COUNTS,
  ESPR_ID,
  ESPR_SLUG,
  ESPR_SOURCE,
} from "./meta";
import slim from "./slim-index.json";

const C = ESPR_COUNTS;

function section(
  slug: string,
  title: string,
  summary: string,
  citations: string[],
  extra: { items?: CatalogItem[]; blocks?: SectionDoc["blocks"] } = {},
): SectionDoc {
  return {
    id: slug,
    slug,
    title,
    summary,
    citations,
    source: ESPR_SOURCE,
    items: extra.items,
    itemsLayout: extra.items ? "hidden" : undefined,
    blocks: extra.blocks ?? [
      {
        type: "p",
        text: summary,
      },
    ],
  };
}

const timelineItems: CatalogItem[] = [
  ...slim.timeline.map((t, i) => ({
    id: `timeline-${String(i + 1).padStart(2, "0")}`,
    citation: t.provision,
    title: t.date,
    text: `${t.date} ${t.provision} ${t.event} ${t.kind}`,
    part: t.kind,
  })),
  ...slim.relative_deadlines.map((d, i) => ({
    id: `relative-${String(i + 1).padStart(2, "0")}`,
    citation: d.provision,
    title: d.provision,
    text: d.rule,
    part: "relative",
  })),
];

const definitionItems: CatalogItem[] = slim.definitions.map((d) => ({
  id: `art-2-${d.number}`,
  citation: `Article 2, point ${d.label}`,
  title: d.term,
  text: [d.term, d.label, `art-2-${d.number}`, ...d.aliases].join(" "),
  part: "art-2",
}));

const ecodesignItems: CatalogItem[] = [
  ...slim.product_aspects.map((aspect, i) => ({
    id: `art-5-1-${String.fromCharCode(97 + i)}`,
    citation: `Article 5(1), point (${String.fromCharCode(97 + i)})`,
    title: aspect,
    text: aspect,
    part: "art-5-1",
  })),
  ...slim.annex_I.map((it) => ({
    id: `annex-i-${it.point}`,
    citation: `Annex I, point (${it.point})`,
    title: `Annex I (${it.point})`,
    text: it.title,
    part: "annex-i",
  })),
];

const dppItems: CatalogItem[] = [
  ...slim.annex_III.map((it) => ({
    id: `annex-iii-${it.point}`,
    citation: `Annex III, point (${it.point})`,
    title: `Annex III (${it.point})`,
    text: it.title,
    part: "annex-iii",
  })),
  ...slim.dpp_standards.map((s) => ({
    id: s.match(/^EN \d+/)?.[0]?.replace(/\s+/g, "-").toLowerCase() ?? s,
    citation: "32026D1736",
    title: s,
    text: s,
    part: "harmonised-standard",
  })),
];

const annexViiItems: CatalogItem[] = slim.annex_VII.map((e) => ({
  id: `cn-${e.commodity_code}`,
  citation: `Annex VII, CN ${e.commodity_code}`,
  title: `CN ${e.commodity_code} — ${e.group_name}`,
  text: `${e.commodity_code} ${e.description}`,
  part: `group-${e.group}`,
}));

const keywordBlock = (text: string): SectionDoc["blocks"][number] => ({
  type: "p",
  text,
});

export const esprModuleSlim: ModuleDoc = {
  id: ESPR_ID,
  slug: ESPR_SLUG,
  title: "EU Ecodesign for Sustainable Products Regulation (EU) 2024/1781",
  shortTitle: "ESPR 2024/1781",
  status: "live",
  version: `2024-06-28 (consolidated ${ESPR_CONSOLIDATION_ID})`,
  officialCitation:
    "Regulation (EU) 2024/1781 of the European Parliament and of the Council of 13 June 2024 establishing a framework for the setting of ecodesign requirements for sustainable products, amending Directive (EU) 2020/1828 and Regulation (EU) 2023/1542 and repealing Directive 2009/125/EC (Text with EEA relevance)",
  officialSource: ESPR_BASE_SOURCE,
  effectiveDate: "2024-07-18",
  lastVerified: "2026-12-29",
  publishedDate: "2024-06-28",
  summary: `Live dataset of Regulation (EU) 2024/1781 as consolidated in ${ESPR_CONSOLIDATION_ID} (unconsolidated amending act 32026R2810 is not in this pin). Publishes all ${C.timeline_entries} dates and ${C.relative_deadlines} relative deadlines, all ${C.article_2_definitions} Article 2 definitions, Article 5 product aspects and Annex I (${C.annex_I_product_parameters} parameters), the Digital Product Passport (Chapter III, Annex III ${C.annex_III_dpp_data_elements} elements, 32026R1778, 32026D1736), the Chapter VI destruction ban (Annex VII ${C.annex_VII_cn_entries} CN codes, 32026R0002, 32026R0296), and the Working Plan 2025–2030 (52025DC0187) with market surveillance and Article 74 penalties. Cross-links Battery Regulation, REACH and NACE/CN.`,
  sections: [
    section(
      "overview",
      "Overview & legal basis",
      "Regulation (EU) 2024/1781 establishing a framework for the setting of ecodesign requirements for sustainable products (ESPR), as consolidated in 02024R1781-20240628. Covers the Digital Product Passport, the Working Plan 2025–2030 (COM(2025) 187 final, 52025DC0187), and the Chapter VI prohibition on destruction of unsold consumer products. Published but not in this text: Regulation (EU) 2026/2810, which moves the date in Article 79(1)(a)(i) from 31 December 2026 to 31 December 2028.",
      [
        "Regulation (EU) 2024/1781 (CELEX 32024R1781)",
        "consolidated 02024R1781-20240628",
        "Article 1",
        "Article 3",
        "Article 80",
        "COM(2025) 187 final (CELEX 52025DC0187)",
      ],
      {
        blocks: [
          keywordBlock(
            "ESPR Regulation (EU) 2024/1781 32024R1781 02024R1781-20240628 Digital Product Passport DPP Working Plan 2025-2030 52025DC0187 COM(2025) 187 Chapter VI unsold consumer products 32026R0002 32026R0296 32026R1778 32026D1736 32024D2779 Battery Regulation 2023/1542 REACH NACE CN 2658/87 make sustainable products the norm and to reduce the overall carbon footprint",
          ),
        ],
      },
    ),
    section(
      "timeline",
      "Timeline",
      `${C.timeline_entries} dated events from signature (13 June 2024) through 12 May 2031, plus ${C.relative_deadlines} relative deadlines (application periods, documentation retention, customs interconnection, disclosure windows).`,
      [
        "Article 80",
        "Article 13(1)",
        "Article 25(1)",
        "Article 79",
        "52025DC0187",
        "32026R0002",
        "32026R0296",
        "32026R1778",
        "32026D1736",
      ],
      { items: timelineItems },
    ),
    section(
      "definitions",
      "Article 2 definitions",
      `All ${C.article_2_definitions} official Article 2 definitions from consolidated text ${ESPR_CONSOLIDATION_ID}, numbered (1) to (58), plus the closing paragraph applying SME, REACH, waste, market-surveillance and related definitions by reference.`,
      ["Article 2"],
      { items: definitionItems },
    ),
    section(
      "ecodesign-parameters",
      "Ecodesign requirements and product parameters",
      `Chapter II (Articles 4–8): empowerment to adopt delegated acts, ${slim.product_aspects.length} Article 5(1) product aspects, performance and information requirements, and Annex I (${C.annex_I_product_parameters} product parameters) plus the Annex II procedure for defining performance requirements.`,
      ["Article 4", "Article 5", "Article 6", "Article 7", "Article 8", "Annex I", "Annex II"],
      { items: ecodesignItems },
    ),
    section(
      "digital-product-passport",
      "Digital Product Passport",
      `Chapter III (Articles 9–15): Digital Product Passport, unique identifiers, the registry (deadline 19 July 2026), customs controls, Annex III (${C.annex_III_dpp_data_elements} data elements), Implementing Regulation (EU) 2026/1778 (32026R1778) and ${slim.dpp_standards.length} harmonised standards in Implementing Decision (EU) 2026/1736 (32026D1736).`,
      [
        "Article 9",
        "Article 10",
        "Article 11",
        "Article 12",
        "Article 13",
        "Article 14",
        "Article 15",
        "Annex III",
        "32026R1778",
        "32026D1736",
      ],
      {
        items: dppItems,
        blocks: [
          keywordBlock(
            "Digital Product Passport DPP registry 32026R1778 32026D1736 EN 18216 EN 18219 EN 18220 EN 18221 EN 18222 EN 18223 unique identifiers TARIC 2658/87 batteries 2023/1542 Article 77",
          ),
        ],
      },
    ),
    section(
      "unsold-goods-destruction",
      "Destruction of unsold consumer products",
      `Chapter VI (Articles 23–26): general prevention principle, annual disclosure, prohibition on destruction of Annex VII products from 19 July 2026 (${C.annex_VII_cn_entries} CN codes in ${C.annex_VII_groups} groups — apparel and footwear), Implementing Regulation (EU) 2026/2 (32026R0002) and Delegated Regulation (EU) 2026/296 (32026R0296).`,
      [
        "Article 23",
        "Article 24",
        "Article 25",
        "Article 26",
        "Annex VII",
        "32026R0002",
        "32026R0296",
      ],
      {
        items: annexViiItems,
        blocks: [
          keywordBlock(
            "unsold consumer products destruction ban Annex VII apparel footwear CN 4203 61 62 6504 6505 6401 6402 6403 6404 6405 32026R0002 32026R0296 Combined Nomenclature 2658/87",
          ),
        ],
      },
    ),
    section(
      "working-plan-enforcement",
      "Working plan, market surveillance and penalties",
      `Working Plan 2025–2030 (COM(2025) 187 final, 52025DC0187) under Article 18; Ecodesign Forum (32024D2779); Chapters VIII–XIV conformity, notification, market surveillance, safeguard procedures, delegated powers and Article 74 penalties; Annex IV (Module A) and Annex V (EU declaration of conformity). No EU-level numeric fine cap.`,
      [
        "Article 18",
        "Article 19",
        "Article 74",
        "Article 66",
        "Article 67",
        "Annex IV",
        "Annex V",
        "52025DC0187",
        "32024D2779",
      ],
      {
        items: [
          {
            id: "working-plan-52025dc0187",
            citation: slim.working_plan.celex,
            title: slim.working_plan.document,
            text: `${slim.working_plan.celex} ${slim.working_plan.document} ${slim.working_plan.title} iron steel aluminium textiles furniture tyres detergents paints lubricants chemicals`,
            part: "working-plan",
          },
          {
            id: "ecodesign-forum-32024d2779",
            citation: "32024D2779",
            title: "Ecodesign Forum",
            text: "32024D2779 Ecodesign Forum Article 19",
            part: "forum",
          },
          {
            id: "art-74-penalties",
            citation: "Article 74",
            title: "Penalties",
            text: "Article 74 penalties fines time-limited exclusion from public procurement procedures no EU-level numeric fine cap Annex IV Module A Annex V EU declaration of conformity",
            part: "penalties",
          },
        ],
      },
    ),
  ],
};
