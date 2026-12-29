import type { SourceRef } from "../../lib/types";

export const ROHS_PPWR_ID = "eu-rohs-2011-65-ppwr-2025-40";
export const ROHS_PPWR_SLUG = "eu-rohs-2011-65-ppwr-2025-40";

export const ROHS_CELEX_BASE = "32011L0065";
export const ROHS_CONSOLIDATION_ID = "02011L0065-20260701";
export const ROHS_FUTURE_CONSOLIDATION_ID = "02011L0065-20270813";

export const PPWR_CELEX_BASE = "32025R0040";

export const ROHS_EURLEX_BASE =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32011L0065";
export const ROHS_EURLEX_CONSOLIDATED =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02011L0065-20260701";
export const ROHS_EURLEX_FUTURE =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02011L0065-20270813";
export const ROHS_ELI = "http://data.europa.eu/eli/dir/2011/65/oj";
export const ROHS_ELI_PAGE = "https://eur-lex.europa.eu/eli/dir/2011/65/oj";

export const PPWR_EURLEX_BASE =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025R0040";
export const PPWR_ELI = "http://data.europa.eu/eli/reg/2025/40/oj";
export const PPWR_ELI_PAGE = "https://eur-lex.europa.eu/eli/reg/2025/40/oj";

export const REACH_MODULE_PATH = "/modules/eu-reach-svhc-oel";
export const ESPR_MODULE_PATH = "/modules/eu-espr-2024-1781";
export const BATTERY_MODULE_PATH = "/modules/eu-battery-regulation-2023-1542";

/** Counts from the verified Module 9 spec. Kept here so the Worker never imports source.json. */
export const ROHS_PPWR_COUNTS = {
  rohs_articles: 28,
  rohs_annexes: 8,
  rohs_article_3_definitions: 28,
  rohs_annex_I_categories: 11,
  rohs_annex_II_substances: 10,
  rohs_annex_III_table_rows_excluding_header: 122,
  rohs_annex_III_grouping_headers: 5,
  rohs_annex_III_substantive_entries: 117,
  rohs_annex_IV_numbered_entries: 54,
  rohs_delegated_amending_directives_2024_2026: 5,
  rohs_unconsolidated_delegated_amending_directives_2024_2026: 0,
  rohs_timeline_entries: 22,
  ppwr_articles: 71,
  ppwr_chapters: 13,
  ppwr_chapter_VIII_sections: 7,
  ppwr_annexes: 13,
  ppwr_article_3_numbered_definitions: 71,
  ppwr_timeline_entries: 39,
  ppwr_corrigenda: 8,
  ppwr_english_corrigenda: 0,
  ppwr_amending_acts: 0,
} as const;

export const ROHS_PPWR_SECTIONS = [
  "overview",
  "timeline",
  "rohs-definitions",
  "ppwr-definitions",
  "rohs-scope-categories",
  "rohs-annex-ii",
  "rohs-annex-iii",
  "rohs-annex-iv",
  "ppwr-substances",
  "ppwr-recyclability",
  "ppwr-recycled-content-reuse",
  "ppwr-labelling-waste",
  "ppwr-2026-acts",
] as const;

export const ROHS_SOURCE: SourceRef = {
  name: "EUR-Lex — consolidated text 02011L0065-20260701",
  url: ROHS_EURLEX_CONSOLIDATED,
  celex: ROHS_CONSOLIDATION_ID,
};

export const ROHS_BASE_SOURCE: SourceRef = {
  name: "EUR-Lex — Directive 2011/65/EU (CELEX 32011L0065)",
  url: ROHS_EURLEX_BASE,
  celex: ROHS_CELEX_BASE,
};

export const PPWR_SOURCE: SourceRef = {
  name: "EUR-Lex — Regulation (EU) 2025/40 (CELEX 32025R0040)",
  url: PPWR_EURLEX_BASE,
  celex: PPWR_CELEX_BASE,
};

export function rohsSourceRef(): SourceRef {
  return {
    name: ROHS_SOURCE.name,
    url: ROHS_EURLEX_CONSOLIDATED,
    celex: ROHS_CONSOLIDATION_ID,
  };
}

export function ppwrSourceRef(): SourceRef {
  return {
    name: PPWR_SOURCE.name,
    url: PPWR_EURLEX_BASE,
    celex: PPWR_CELEX_BASE,
  };
}

export function rohsPpwrSectionAssetPath(sectionSlug: string): string {
  return `/modules/${ROHS_PPWR_SLUG}/${sectionSlug}.json`;
}
