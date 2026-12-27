import type { SourceRef } from "../../lib/types";

export const BATTERY_ID = "eu-battery-regulation-2023-1542";
export const BATTERY_SLUG = "eu-battery-regulation-2023-1542";

export const BATTERY_CELEX_BASE = "32023R1542";
export const BATTERY_CONSOLIDATION_ID = "02023R1542-20261111";

export const BATTERY_EURLEX_BASE =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32023R1542";
export const BATTERY_EURLEX_CONSOLIDATED =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02023R1542-20261111";
export const BATTERY_ELI = "http://data.europa.eu/eli/reg/2023/1542/oj";
export const BATTERY_ELI_PAGE = "https://eur-lex.europa.eu/eli/reg/2023/1542/oj";
export const BATTERY_ELI_CONSOLIDATED =
  "http://data.europa.eu/eli/reg/2023/1542/2026-11-11";

export const REACH_MODULE_PATH = "/modules/eu-reach-svhc-oel";
export const MACHINERY_MODULE_PATH = "/modules/eu-machinery-regulation-2023-1230";
export const CRA_MODULE_PATH = "/modules/eu-cra-2024-2847";

export const BATTERY_SOURCE: SourceRef = {
  name: "EUR-Lex — consolidated text 02023R1542-20261111",
  url: BATTERY_EURLEX_CONSOLIDATED,
  celex: BATTERY_CONSOLIDATION_ID,
};

export const BATTERY_BASE_SOURCE: SourceRef = {
  name: "EUR-Lex — Regulation (EU) 2023/1542 (CELEX 32023R1542)",
  url: BATTERY_EURLEX_BASE,
  celex: BATTERY_CELEX_BASE,
};

export function batterySourceRef(): SourceRef {
  return {
    name: BATTERY_SOURCE.name,
    url: BATTERY_EURLEX_CONSOLIDATED,
    celex: BATTERY_CONSOLIDATION_ID,
  };
}
