import type { SourceRef } from "../../lib/types";

export const AI_ACT_ID = "eu-ai-act-2024-1689";
export const AI_ACT_SLUG = "eu-ai-act-2024-1689";

export const AI_ACT_CELEX_BASE = "32024R1689";
export const AI_ACT_CONSOLIDATION_ID = "02024R1689-20260727";
export const AI_ACT_AMENDING_CELEX = "32026R1744";

export const AI_ACT_EURLEX_BASE =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R1689";
export const AI_ACT_EURLEX_CONSOLIDATED =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02024R1689-20260727";
export const AI_ACT_EURLEX_OMNIBUS =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32026R1744";
export const AI_ACT_ELI = "http://data.europa.eu/eli/reg/2024/1689/oj";
export const AI_ACT_ELI_PAGE = "https://eur-lex.europa.eu/eli/reg/2024/1689/oj";

export const MACHINERY_MODULE_PATH = "/modules/eu-machinery-regulation-2023-1230";

export const AI_ACT_SOURCE: SourceRef = {
  name: "EUR-Lex — consolidated text 02024R1689-20260727",
  url: AI_ACT_EURLEX_CONSOLIDATED,
  celex: AI_ACT_CONSOLIDATION_ID,
};

export const AI_ACT_BASE_SOURCE: SourceRef = {
  name: "EUR-Lex — Regulation (EU) 2024/1689 (CELEX 32024R1689)",
  url: AI_ACT_EURLEX_BASE,
  celex: AI_ACT_CELEX_BASE,
};

export function aiActSourceRef(): SourceRef {
  return {
    name: AI_ACT_SOURCE.name,
    url: AI_ACT_EURLEX_CONSOLIDATED,
    celex: AI_ACT_CONSOLIDATION_ID,
  };
}
