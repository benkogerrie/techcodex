import type { SourceRef } from "../../lib/types";

export const CRA_ID = "eu-cra-2024-2847";
export const CRA_SLUG = "eu-cra-2024-2847";

export const CRA_CELEX_BASE = "32024R2847";
export const CRA_CONSOLIDATION_ID = "02024R2847-20241120";
export const CRA_AMENDING_CELEX = "32025R0327";

export const CRA_EURLEX_BASE =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R2847";
export const CRA_EURLEX_CONSOLIDATED =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02024R2847-20241120";
export const CRA_EURLEX_EHDS =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025R0327";
export const CRA_ELI = "http://data.europa.eu/eli/reg/2024/2847/oj";
export const CRA_ELI_PAGE = "https://eur-lex.europa.eu/eli/reg/2024/2847/oj";

export const CRA_SOURCE: SourceRef = {
  name: "EUR-Lex — consolidated text 02024R2847-20241120",
  url: CRA_EURLEX_CONSOLIDATED,
  celex: CRA_CONSOLIDATION_ID,
};

export const CRA_BASE_SOURCE: SourceRef = {
  name: "EUR-Lex — Regulation (EU) 2024/2847 (CELEX 32024R2847)",
  url: CRA_EURLEX_BASE,
  celex: CRA_CELEX_BASE,
};

export function craSourceRef(): SourceRef {
  return {
    name: CRA_SOURCE.name,
    url: CRA_EURLEX_CONSOLIDATED,
    celex: CRA_CONSOLIDATION_ID,
  };
}
