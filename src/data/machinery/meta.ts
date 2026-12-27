import { SOURCE_PIN } from "../site";
import type { SourceRef } from "../../lib/types";

export const MACHINERY_SLUG = "eu-machinery-regulation-2023-1230";

export const MACHINERY_SOURCE: SourceRef = {
  name: "EUR-Lex — consolidated text 02023R1230-20260727",
  url: SOURCE_PIN.eurlexConsolidated,
  celex: SOURCE_PIN.consolidatedCelex,
};

export const MACHINERY_BASE_SOURCE: SourceRef = {
  name: "EUR-Lex — Regulation (EU) 2023/1230 (CELEX 32023R1230)",
  url: SOURCE_PIN.eurlexBase,
  celex: SOURCE_PIN.celexBase,
};
