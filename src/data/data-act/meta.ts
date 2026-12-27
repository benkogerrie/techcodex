import type { SourceRef } from "../../lib/types";

export const DATA_ACT_ID = "eu-data-act-2023-2854";
export const DATA_ACT_SLUG = "eu-data-act-2023-2854";

export const DATA_ACT_CELEX_BASE = "32023R2854";
export const DATA_ACT_PINNED_TEXT = "32023R2854";
export const DATA_ACT_NO_EN_CONSOLIDATION = "02023R2854-20231222";

export const DATA_ACT_EURLEX_BASE =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32023R2854";
export const DATA_ACT_ELI = "http://data.europa.eu/eli/reg/2023/2854/oj";
export const DATA_ACT_ELI_PAGE = "https://eur-lex.europa.eu/eli/reg/2023/2854/oj";

export const AI_ACT_MODULE_PATH = "/modules/eu-ai-act-2024-1689";
export const NIS2_MODULE_PATH = "/modules/eu-nis2-directive-2022-2555";

/** Counts from the verified Module 10 spec. Kept here so the Worker never imports source.json. */
export const DATA_ACT_COUNTS = {
  articles: 50,
  chapters: 11,
  annexes: 0,
  recitals: 119,
  article_2_definitions: 43,
  timeline_entries: 17,
  relative_deadlines: 12,
  consolidation_works: 7,
  consolidations_with_english: 0,
  amending_acts: 0,
  unconsolidated_amending_acts: 0,
  corrigenda_to_base_act: 7,
  corrigenda_to_base_act_with_english_expression: 1,
  implementing_acts: 0,
  delegated_acts: 0,
  acts_based_on_or_completing: 4,
  legislative_proposals: 1,
  art_13_4_black_list_terms: 3,
  art_13_5_grey_list_terms: 7,
} as const;

export const DATA_ACT_SECTIONS = [
  "overview",
  "timeline",
  "definitions",
  "iot-data-sharing",
  "frand-unfair-terms",
  "b2g-exceptional-need",
  "cloud-switching",
  "international-access-interoperability",
  "enforcement",
] as const;

export const DATA_ACT_SOURCE: SourceRef = {
  name: "EUR-Lex — Regulation (EU) 2023/2854 (CELEX 32023R2854)",
  url: DATA_ACT_EURLEX_BASE,
  celex: DATA_ACT_CELEX_BASE,
};

export const DATA_ACT_BASE_SOURCE: SourceRef = DATA_ACT_SOURCE;

export function dataActSourceRef(): SourceRef {
  return {
    name: DATA_ACT_SOURCE.name,
    url: DATA_ACT_EURLEX_BASE,
    celex: DATA_ACT_CELEX_BASE,
  };
}

export function dataActSectionAssetPath(sectionSlug: string): string {
  return `/modules/${DATA_ACT_SLUG}/${sectionSlug}.json`;
}
