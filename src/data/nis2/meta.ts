import type { SourceRef } from "../../lib/types";

export const NIS2_ID = "eu-nis2-directive-2022-2555";
export const NIS2_SLUG = "eu-nis2-directive-2022-2555";

export const NIS2_CELEX_BASE = "32022L2555";
export const NIS2_CONSOLIDATION_ID = "02022L2555-20221227";
export const NIS2_IR_CELEX = "32024R2690";

export const NIS2_EURLEX_BASE =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022L2555";
export const NIS2_EURLEX_CONSOLIDATED =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02022L2555-20221227";
export const NIS2_EURLEX_IR =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R2690";
export const NIS2_ELI = "http://data.europa.eu/eli/dir/2022/2555/oj";
export const NIS2_ELI_PAGE = "https://eur-lex.europa.eu/eli/dir/2022/2555/oj";
export const NIS2_ELI_CONSOLIDATED =
  "http://data.europa.eu/eli/dir/2022/2555/2022-12-27";
export const NIS2_IR_ELI = "http://data.europa.eu/eli/reg_impl/2024/2690/oj";

export const CRA_MODULE_PATH = "/modules/eu-cra-2024-2847";
export const NACE_MODULE_PATH = "/modules/eu-nace-rev-2-1-hs-cn";
export const REACH_MODULE_PATH = "/modules/eu-reach-svhc-oel";
export const AI_ACT_MODULE_PATH = "/modules/eu-ai-act-2024-1689";
export const MACHINERY_MODULE_PATH = "/modules/eu-machinery-regulation-2023-1230";
export const BATTERY_MODULE_PATH = "/modules/eu-battery-regulation-2023-1542";

export const NIS2_SOURCE: SourceRef = {
  name: "EUR-Lex — consolidated text 02022L2555-20221227",
  url: NIS2_EURLEX_CONSOLIDATED,
  celex: NIS2_CONSOLIDATION_ID,
};

export const NIS2_BASE_SOURCE: SourceRef = {
  name: "EUR-Lex — Directive (EU) 2022/2555 (CELEX 32022L2555)",
  url: NIS2_EURLEX_BASE,
  celex: NIS2_CELEX_BASE,
};

export const NIS2_IR_SOURCE: SourceRef = {
  name: "EUR-Lex — Commission Implementing Regulation (EU) 2024/2690 (CELEX 32024R2690)",
  url: NIS2_EURLEX_IR,
  celex: NIS2_IR_CELEX,
};

export function nis2SourceRef(): SourceRef {
  return {
    name: NIS2_SOURCE.name,
    url: NIS2_EURLEX_CONSOLIDATED,
    celex: NIS2_CONSOLIDATION_ID,
  };
}
