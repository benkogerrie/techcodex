import type { SourceRef } from "../../lib/types";

export const NACE_ID = "eu-nace-hs-cn";
export const NACE_SLUG = "eu-nace-rev-2-1-hs-cn";

export const NACE_CELEX_BASE = "32006R1893";
export const NACE_CELEX_CONSOLIDATED = "02006R1893-20250101";
export const NACE_DELEGATED = "32023R0137";
export const CPA_CELEX_CONSOLIDATED = "02008R0451-20260510";
export const CN_2026_CELEX = "32025R1926";
export const CN_2027_CELEX = "32026R2163";

export const NACE_EURLEX =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02006R1893-20250101";
export const NACE_DELEGATED_EURLEX =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32023R0137";
export const CPA_EURLEX =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02008R0451-20260510";
export const CN_2026_EURLEX =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025R1926";
export const CN_2027_EURLEX =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32026R2163";

export const NACE_REG_SOURCE: SourceRef = {
  name: "EUR-Lex — Regulation (EC) No 1893/2006 (NACE)",
  url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32006R1893",
  celex: NACE_CELEX_BASE,
};

export const NACE_SOURCE: SourceRef = {
  name: "EUR-Lex — consolidated Regulation (EC) No 1893/2006 (NACE Rev. 2.1)",
  url: NACE_EURLEX,
  celex: NACE_CELEX_CONSOLIDATED,
};

export const NACE_BASE_SOURCE: SourceRef = {
  name: "EUR-Lex — Commission Delegated Regulation (EU) 2023/137 (NACE Rev. 2.1)",
  url: NACE_DELEGATED_EURLEX,
  celex: NACE_DELEGATED,
};

export const CPA_SOURCE: SourceRef = {
  name: "EUR-Lex — consolidated Regulation (EC) No 451/2008 (CPA Ver. 2.2)",
  url: CPA_EURLEX,
  celex: CPA_CELEX_CONSOLIDATED,
};

export const CN_SOURCE: SourceRef = {
  name: "EUR-Lex — Commission Implementing Regulation (EU) 2025/1926 (CN 2026)",
  url: CN_2026_EURLEX,
  celex: CN_2026_CELEX,
};

export const SHOWVOC_NACE21 =
  "https://showvoc.op.europa.eu/#/datasets/ESTAT_Statistical_Classification_of_Economic_Activities_in_the_European_Community_Rev._2.1._(NACE_2.1)/downloads";
export const SHOWVOC_CPA22 =
  "https://showvoc.op.europa.eu/#/datasets/ESTAT_Statistical_classification_of_products_by_activity,_2.2_(CPA_2.2)/downloads";
export const EUROSTAT_NACE = "https://ec.europa.eu/eurostat/web/nace";
export const EUROSTAT_CPA = "https://ec.europa.eu/eurostat/web/cpa";

export const NACE_LEVEL_LABEL: Record<1 | 2 | 3 | 4, string> = {
  1: "section",
  2: "division",
  3: "group",
  4: "class",
};

export const CONCEPT_URI = (id: string) =>
  `http://data.europa.eu/ux2/nace2.1/${id}`;
