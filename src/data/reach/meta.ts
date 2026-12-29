import type { SourceRef } from "../../lib/types";

export const REACH_ID = "eu-reach-svhc-oel";
export const REACH_SLUG = "eu-reach-svhc-oel";

export const REACH_CELEX_BASE = "32006R1907";
export const REACH_CELEX_CONSOLIDATED = "02006R1907-20260622";
export const CAD_CELEX = "31998L0024";
export const CAD_CELEX_CONSOLIDATED = "01998L0024-20240408";
export const CMRD_CELEX = "32004L0037";
export const CMRD_CELEX_CONSOLIDATED = "02004L0037-20240408";
export const CMRD_AMENDMENT_2026 = "32026L2450";

export const REACH_EURLEX =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02006R1907-20260622";
export const CAD_EURLEX =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:01998L0024-20240408";
export const CMRD_EURLEX =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02004L0037-20240408";
export const DIR_2026_2450_EURLEX =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32026L2450";
export const REG_2026_2773 = "32026R2773";
export const REG_2026_2773_EURLEX =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32026R2773";
export const ECHA_CANDIDATE_LIST =
  "https://chem.echa.europa.eu/obligation-lists/candidateList";

export const REACH_SOURCE: SourceRef = {
  name: "EUR-Lex — consolidated Regulation (EC) No 1907/2006 (REACH)",
  url: REACH_EURLEX,
  celex: REACH_CELEX_CONSOLIDATED,
};

export const REACH_BASE_SOURCE: SourceRef = {
  name: "EUR-Lex — Regulation (EC) No 1907/2006 (REACH)",
  url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32006R1907",
  celex: REACH_CELEX_BASE,
};

export const CAD_SOURCE: SourceRef = {
  name: "EUR-Lex — consolidated Council Directive 98/24/EC (CAD)",
  url: CAD_EURLEX,
  celex: CAD_CELEX_CONSOLIDATED,
};

export const CMRD_SOURCE: SourceRef = {
  name: "EUR-Lex — consolidated Directive 2004/37/EC (CMRD), as amended by Directive (EU) 2026/2450",
  url: CMRD_EURLEX,
  celex: CMRD_CELEX_CONSOLIDATED,
};

export const ECHA_SVHC_SOURCE: SourceRef = {
  name: "ECHA — Candidate List of substances of very high concern for Authorisation",
  url: ECHA_CANDIDATE_LIST,
  celex: REACH_CELEX_BASE,
};

export const IOELV_SOURCES: Record<
  string,
  { celex: string; url: string; label: string }
> = {
  "01991L0322-20180821": {
    celex: "01991L0322-20180821",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:01991L0322-20180821",
    label: "Indicative limit values (91/322/EEC, remaining entries)",
  },
  "02000L0039-20210520": {
    celex: "02000L0039-20210520",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02000L0039-20210520",
    label: "1st IOELV list (2000/39/EC)",
  },
  "32006L0015": {
    celex: "32006L0015",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32006L0015",
    label: "2nd IOELV list (2006/15/EC)",
  },
  "02009L0161-20180821": {
    celex: "02009L0161-20180821",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02009L0161-20180821",
    label: "3rd IOELV list (2009/161/EU)",
  },
  "32017L0164": {
    celex: "32017L0164",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32017L0164",
    label: "4th IOELV list ((EU) 2017/164)",
  },
  "02019L1831-20191031": {
    celex: "02019L1831-20191031",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02019L1831-20191031",
    label: "5th IOELV list ((EU) 2019/1831)",
  },
};

export const SVHC_PROVENANCE = {
  snapshotDate: "2026-05-09",
  snapshotPath: "/cursor/stores/bot/specs/cl_20260509.html",
  entryCount: 253,
  latestInclusionDate: "2026-02-04",
  latestDecision: "D(2025)7771-DC",
  nextExpectedUpdate: "June 2027",
  echaLive: "Direct full-table comparison unavailable. See freshness for the independent checks.",
  note:
    "ECHA snapshot of 9 May 2026 with dated corrections and additional grounds from EU publications. The membership check uses French and Norwegian REACH publications and Swiss corroboration. A listing ground can postdate inclusion. Check individual decisions and group coverage in ECHA CHEM.",
} as const;
