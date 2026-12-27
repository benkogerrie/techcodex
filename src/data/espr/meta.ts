import type { SourceRef } from "../../lib/types";

export const ESPR_ID = "eu-espr-2024-1781";
export const ESPR_SLUG = "eu-espr-2024-1781";

export const ESPR_CELEX_BASE = "32024R1781";
export const ESPR_CONSOLIDATION_ID = "02024R1781-20240628";

export const ESPR_EURLEX_BASE =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R1781";
export const ESPR_EURLEX_CONSOLIDATED =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02024R1781-20240628";
export const ESPR_ELI = "http://data.europa.eu/eli/reg/2024/1781/oj";
export const ESPR_ELI_PAGE = "https://eur-lex.europa.eu/eli/reg/2024/1781/oj";
export const ESPR_ELI_CONSOLIDATED =
  "http://data.europa.eu/eli/reg/2024/1781/2024-06-28";

export const BATTERY_MODULE_PATH = "/modules/eu-battery-regulation-2023-1542";
export const REACH_MODULE_PATH = "/modules/eu-reach-svhc-oel";
export const NACE_MODULE_PATH = "/modules/eu-nace-rev-2-1-hs-cn";

/** Counts from the verified Module 8 spec. Kept here so the Worker never imports source.json. */
export const ESPR_COUNTS = {
  articles: 80,
  chapters: 14,
  annexes: 8,
  article_2_definitions: 58,
  annex_I_product_parameters: 20,
  annex_III_dpp_data_elements: 12,
  annex_VII_groups: 2,
  annex_VII_cn_entries: 10,
  timeline_entries: 36,
  relative_deadlines: 10,
  product_aspects_art_5_1: 16,
  dpp_harmonised_standards: 6,
  amending_acts: 0,
  corrigenda_to_32024R1781: 5,
  corrigenda_to_32024R1781_with_english: 2,
  delegated_implementing_and_related_acts: 5,
  legislative_proposals_proposing_to_amend: 3,
} as const;

export const ESPR_SECTIONS = [
  "overview",
  "timeline",
  "definitions",
  "ecodesign-parameters",
  "digital-product-passport",
  "unsold-goods-destruction",
  "working-plan-enforcement",
] as const;

export const ESPR_SOURCE: SourceRef = {
  name: "EUR-Lex — consolidated text 02024R1781-20240628",
  url: ESPR_EURLEX_CONSOLIDATED,
  celex: ESPR_CONSOLIDATION_ID,
};

export const ESPR_BASE_SOURCE: SourceRef = {
  name: "EUR-Lex — Regulation (EU) 2024/1781 (CELEX 32024R1781)",
  url: ESPR_EURLEX_BASE,
  celex: ESPR_CELEX_BASE,
};

export function esprSourceRef(): SourceRef {
  return {
    name: ESPR_SOURCE.name,
    url: ESPR_EURLEX_CONSOLIDATED,
    celex: ESPR_CONSOLIDATION_ID,
  };
}

export function esprSectionAssetPath(sectionSlug: string): string {
  return `/modules/${ESPR_SLUG}/${sectionSlug}.json`;
}
