import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import {
  allCorrRows,
  allNace21,
  LOOKUP_COUNTS as C,
  LOOKUP_FALLBACKS,
  LOOKUP_SAMPLE,
  MANIFEST,
  nace21Divisions,
  nace21Sections,
} from "./lookup";
import {
  CN_2026_CELEX,
  CN_2026_EURLEX,
  CN_2027_CELEX,
  CN_2027_EURLEX,
  CN_SOURCE,
  CPA_CELEX_CONSOLIDATED,
  CPA_EURLEX,
  EUROSTAT_CPA,
  EUROSTAT_NACE,
  NACE_BASE_SOURCE,
  NACE_CELEX_CONSOLIDATED,
  NACE_DELEGATED,
  NACE_EURLEX,
  NACE_ID,
  NACE_REG_SOURCE,
  NACE_SLUG,
  NACE_SOURCE,
  SHOWVOC_CPA22,
  SHOWVOC_NACE21,
} from "./meta";

const counts = C as {
  nace21: { total: number; sections: number; divisions: number; groups: number; classes: number };
  naceCorr: {
    rows: number;
    distinctNace21: number;
    distinctNace2: number;
    levels: Record<string, number>;
    assocCardRev21ToRev2: Record<string, number>;
  };
  cpa22: Record<string, number>;
  cn2026: { rows: number; notCoveredByCpa: number };
  cn2027: { rows: number; notCoveredByCpa: number };
  hs2022: {
    rows: number;
    distinctHs: number;
    multiCpa: number;
    maxCpa: number;
    notCoveredByCpa: number;
  };
  cpaToNace: {
    subcategories: number;
    structuralClassIdentity: number;
    structuralAncestor: number;
  };
};

const sha = MANIFEST.sha256 as Record<string, string>;

const overview: SectionDoc = {
  id: "overview",
  slug: "overview",
  title: "Overview",
  summary:
    "NACE Rev. 2.1 is the statistical classification of economic activities in the European Community. This module publishes the official 1,047-code hierarchy, the NACE Rev. 2 ↔ Rev. 2.1 correspondence, and a derived CN/HS → CPA 2.2 → NACE Rev. 2.1 crosswalk. No official NACE ↔ CN/HS table exists.",
  citations: [
    "Regulation (EC) No 1893/2006 (CELEX 32006R1893)",
    "Commission Delegated Regulation (EU) 2023/137 (CELEX 32023R0137)",
    "consolidated 02006R1893-20250101",
    "Regulation (EC) No 451/2008 (CPA)",
  ],
  source: NACE_SOURCE,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "NACE Rev. 2.1 legal basis", value: "Commission Delegated Regulation (EU) 2023/137", href: NACE_BASE_SOURCE.url },
        { label: "Consolidated NACE regulation", value: NACE_CELEX_CONSOLIDATED, href: NACE_EURLEX },
        { label: "Delegated act CELEX", value: NACE_DELEGATED, href: NACE_BASE_SOURCE.url },
        { label: "Application (Art. 2(1))", value: "Data transmissions relating to each reference period from 1 January 2025" },
        { label: "CPA Ver. 2.2", value: CPA_CELEX_CONSOLIDATED, href: CPA_EURLEX },
        { label: "CN 2026 (in force 1 Jan 2026)", value: CN_2026_CELEX, href: CN_2026_EURLEX },
        { label: "CN 2027 (applies 1 Jan 2027)", value: CN_2027_CELEX, href: CN_2027_EURLEX },
        { label: "ShowVoc (NACE 2.1 downloads)", value: "Eurostat ShowVoc", href: SHOWVOC_NACE21 },
        { label: "Eurostat NACE", value: EUROSTAT_NACE, href: EUROSTAT_NACE },
        { label: "Last verified", value: "2026-12-27" },
      ],
    },
    {
      type: "h2",
      id: "what-this-module-is",
      text: "What this module publishes",
    },
    {
      type: "p",
      text: "NACE Rev. 2.1 replaced Annex I to Regulation (EC) No 1893/2006. The classification has 22 sections, 87 divisions, 287 groups and 651 classes (1,047 codes). Division 45 does not exist. The English heading for Section U follows the consolidated legal text as corrected by corrigendum 32023R0137R(07) (“GOODS- AND”), not the ShowVoc TSV spacing variant.",
    },
    {
      type: "h2",
      id: "no-direct-nace-cn",
      text: "No official NACE ↔ CN or NACE ↔ HS table",
    },
    {
      type: "note",
      title: "Derived chain",
      text: "Eurostat publishes CN 8-digit ↔ CPA Ver. 2.2 (6-digit subcategory) and HS 2022 6-digit ↔ CPA Ver. 2.2. CPA levels 1–4 are structurally linked to NACE; 28 of 3,354 CPA subcategories (27× 03.00.xx and 72.30.00) have no identical NACE class and resolve to the NACE division (03 or 72). Every CN/HS → NACE link in this module is derived by TechCodex and flagged derived: true. It is not an official Eurostat correspondence.",
    },
    {
      type: "table",
      caption: "Official ShowVoc TSV tables ingested (SHA-256 pinned, 2026-12-27).",
      columns: ["Table", "Rows", "SHA-256 (prefix)"],
      rows: [
        ["NACE Rev. 2.1 headings", "1,047", sha.nace21_headings.slice(0, 16) + "…"],
        ["NACE Rev. 2.1 ↔ NACE Rev. 2", "1,598", sha.nace21_corr.slice(0, 16) + "…"],
        ["CPA Ver. 2.2 structure", "5,824", sha.cpa22_structure.slice(0, 16) + "…"],
        ["CPA 2.2 ↔ CN 2026", "9,791", sha.cpa22_cn2026.slice(0, 16) + "…"],
        ["CPA 2.2 ↔ CN 2027", "9,809", sha.cpa22_cn2027.slice(0, 16) + "…"],
        ["CPA 2.2 ↔ HS 2022", "5,862", sha.cpa22_hs2022.slice(0, 16) + "…"],
      ],
    },
    {
      type: "p",
      text: "Legacy RAMON (ec.europa.eu/eurostat/ramon/) returns HTTP 404 and is treated as deprecated. The CPA 2.2 ↔ CN 2025 table predates correction 32026R0880 and is not used.",
    },
    {
      type: "h2",
      id: "lookup",
      text: "Machine lookup",
    },
    {
      type: "p",
      text: "Agents should call the MCP tool lookup_classification with a NACE 2.1, NACE 2, CPA 2.2, CN 2026, CN 2027 or HS 2022 code (or a heading search). search_codex covers this module’s narrative and the 1,047 NACE Rev. 2.1 codes. HTML, Markdown and JSON are published for every section.",
    },
  ],
};

const hierarchyItems: CatalogItem[] = allNace21().map((n) => ({
  id: n.code,
  citation: `NACE Rev. 2.1 ${n.level === 1 ? "section" : n.level === 2 ? "division" : n.level === 3 ? "group" : "class"} ${n.code}`,
  title: `${n.code} — ${n.labelEn}`,
  text: n.labelEn,
  part: n.level === 1 ? "section" : n.level === 2 ? "division" : n.level === 3 ? "group" : "class",
}));

const hierarchy: SectionDoc = {
  id: "nace-rev-2-1",
  slug: "nace-rev-2-1",
  title: "NACE Rev. 2.1 hierarchy",
  summary: `Official NACE Rev. 2.1 headings from ShowVoc: ${counts.nace21.sections} sections, ${counts.nace21.divisions} divisions, ${counts.nace21.groups} groups, ${counts.nace21.classes} classes (${counts.nace21.total} codes). Source file NACE_Rev2.1_Heading_All_Languages.tsv.`,
  citations: [
    "NACE REV. 2 UPDATE 1 (NACE REV. 2.1), Annex I to 02006R1893-20250101",
    "ShowVoc NACE_Rev2.1_Heading_All_Languages.tsv",
  ],
  source: NACE_SOURCE,
  itemsLayout: "table",
  items: hierarchyItems,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Codes", value: String(counts.nace21.total) },
        { label: "Sections / divisions / groups / classes", value: `${counts.nace21.sections} / ${counts.nace21.divisions} / ${counts.nace21.groups} / ${counts.nace21.classes}` },
        { label: "ShowVoc file", value: "NACE_Rev2.1_Heading_All_Languages.tsv", href: SHOWVOC_NACE21 },
        { label: "SHA-256", value: sha.nace21_headings },
        { label: "Concept scheme", value: "http://data.europa.eu/ux2/nace2.1/" },
      ],
    },
    {
      type: "note",
      title: "Section U heading",
      text: "The ShowVoc TSV reads “GOODS - AND” (space, hyphen, space). The consolidated legal text, as corrected by 32023R0137R(07), reads “GOODS- AND”. This dataset stores the legal heading.",
    },
    {
      type: "h2",
      id: "sections",
      text: "22 sections",
    },
    {
      type: "table",
      caption: "NACE Rev. 2.1 sections (level 1), English headings.",
      columns: ["Section", "Heading"],
      rows: nace21Sections().map((n) => [n.code, n.labelEn]),
    },
    {
      type: "h2",
      id: "divisions",
      text: "87 divisions",
    },
    {
      type: "table",
      caption: "NACE Rev. 2.1 divisions (level 2). Division 45 is absent.",
      columns: ["Division", "Section", "Heading"],
      rows: nace21Divisions().map((n) => [n.code, n.section, n.labelEn]),
    },
    {
      type: "p",
      text: "All 287 groups and 651 classes are listed as structured items on this page and in the JSON. Concept URIs use undotted ids (http://data.europa.eu/ux2/nace2.1/{id}); skos:notation is the dotted code.",
    },
  ],
};

const corrItems: CatalogItem[] = allCorrRows().map((r) => ({
  id: `${r.nace2Code ?? "unmapped"}→${r.nace21Code}-L${r.level}`,
  citation: `NACE Rev. 2 ${r.nace2Code ?? "—"} → NACE Rev. 2.1 ${r.nace21Code} (${r.cardinalityRev2ToRev21})`,
  title: `${r.nace2Code ?? "—"} → ${r.nace21Code}`,
  text: [
    r.nace2Heading ?? "unmapped in NACE Rev. 2",
    r.nace21Heading,
    `Rev. 2 → 2.1 ${r.cardinalityRev2ToRev21}; Rev. 2.1 → 2 ${r.cardinalityRev21ToRev2}`,
    r.flags.unmapped ? "unmapped" : "",
    r.flags.split ? "split" : "",
    r.flags.merge ? "merge" : "",
  ]
    .filter(Boolean)
    .join(". "),
  part: `L${r.level}`,
}));

const correspondence: SectionDoc = {
  id: "nace-correspondence",
  slug: "nace-correspondence",
  title: "NACE Rev. 2 → NACE Rev. 2.1 correspondence",
  summary: `Official long-format correspondence (${counts.naceCorr.rows} rows): ${counts.naceCorr.distinctNace21} NACE Rev. 2.1 codes and ${counts.naceCorr.distinctNace2} NACE Rev. 2 codes. Published as NACE Rev. 2.1 → Rev. 2; inverted here with pair-set cardinalities. Class 46.89 is unmapped (1:0).`,
  citations: [
    "ShowVoc NACE_Rev.2.1_NACE_Rev.2_ CorrespondenceTable.tsv",
    "Eurostat correspondence tables between NACE Rev. 2 and NACE Rev. 2.1",
  ],
  source: NACE_SOURCE,
  itemsLayout: "table",
  items: corrItems,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Rows (long format)", value: String(counts.naceCorr.rows) },
        { label: "Distinct NACE Rev. 2.1", value: String(counts.naceCorr.distinctNace21) },
        { label: "Distinct NACE Rev. 2", value: String(counts.naceCorr.distinctNace2) },
        { label: "Rows by level L1–L4", value: `${counts.naceCorr.levels["1"]} / ${counts.naceCorr.levels["2"]} / ${counts.naceCorr.levels["3"]} / ${counts.naceCorr.levels["4"]}` },
        { label: "ShowVoc file", value: "NACE_Rev.2.1_NACE_Rev.2_ CorrespondenceTable.tsv", href: SHOWVOC_NACE21 },
        { label: "SHA-256", value: sha.nace21_corr },
      ],
    },
    {
      type: "p",
      text: "The table is published as NACE Rev. 2.1 → NACE Rev. 2. This module inverts each pair for the NACE Rev. 2 → Rev. 2.1 direction and computes cardinality from the pair set (not from TypeOfCorrespondence block labels such as “49:50”, which describe a whole correspondence block).",
    },
    {
      type: "ul",
      items: [
        "1:1 — one Rev. 2 code ↔ one Rev. 2.1 code",
        "1:n — one Rev. 2 code splits into several Rev. 2.1 codes (flag split)",
        "n:1 — several Rev. 2 codes merge into one Rev. 2.1 code (flag merge)",
        "n:m — both sides have multiple links",
        "1:0 — NACE Rev. 2.1 class 46.89 has no NACE Rev. 2 counterpart (conceptual note in the TSV)",
      ],
    },
    {
      type: "table",
      caption:
        "Published-direction (Rev. 2.1 → Rev. 2) cardinalities counted per NACE Rev. 2.1 code from the pair set. RDF sssom association counts are 1_1 533, n_m 459, n_1 40, 1_m 14, 1_0 1 — those are association-level, not row-level.",
      columns: ["Cardinality (Rev. 2.1 → Rev. 2)", "NACE 2.1 codes"],
      rows: Object.entries(counts.naceCorr.assocCardRev21ToRev2).map(([k, v]) => [k, String(v)]),
    },
    {
      type: "h2",
      id: "unmapped",
      text: "Unmapped class 46.89",
    },
    {
      type: "excerpt",
      citation: "NACE_Rev.2.1_NACE_Rev.2_ CorrespondenceTable.tsv, class 46.89",
      text: "Other specialised wholesale n.e.c. has no link with NACE Rev. 2, since it was not possible to link it to existing classes in division 46 of NACE Rev. 2 (TypeOfCorrespondence 1:0).",
    },
  ],
};

const fallbackRows = LOOKUP_FALLBACKS.map((f) => [f.c, f.e, f.nearest]);

const crosswalk: SectionDoc = {
  id: "cn-hs-crosswalk",
  slug: "cn-hs-crosswalk",
  title: "CN / HS → CPA 2.2 → NACE Rev. 2.1 (derived)",
  summary: `Derived goods-to-activity crosswalk. Official links: CN 2026 (${counts.cn2026.rows} 8-digit codes) and CN 2027 (${counts.cn2027.rows}) each map to at most one CPA 2.2 subcategory; HS 2022 (${counts.hs2022.rows} rows, ${counts.hs2022.distinctHs} distinct codes) is many-to-many. CPA → NACE is structural, not a published correspondence. All rows are derived: true.`,
  citations: [
    "Art. 5(c) Regulation (EC) No 451/2008 — CPA/CN correspondence tables",
    "ShowVoc CPA Ver. 2.2 — CN 2026 / CN 2027 / HS 2022 TSVs",
    "Recital 4 of Regulation (EU) 2024/3103 — CPA structurally linked to NACE",
  ],
  source: CN_SOURCE,
  itemsLayout: "table",
  items: LOOKUP_FALLBACKS.map((f) => ({
    id: f.c,
    citation: `CPA 2.2 ${f.c} → NACE Rev. 2.1 division ${f.nearest} (structural_ancestor, derived)`,
    title: `${f.c} — ${f.e}`,
    text: `No identical NACE Rev. 2.1 class. Nearest NACE ancestor is division ${f.nearest}. derived: true.`,
    part: "structural_ancestor",
  })),
  blocks: [
    {
      type: "note",
      title: "derived: true",
      text: "There is no official NACE Rev. 2.1 ↔ CN or ↔ HS correspondence table. TechCodex joins CN/HS → CPA 2.2 (official) then CPA class prefix → NACE Rev. 2.1 class if the 4-digit code exists, otherwise the nearest NACE ancestor. Use lookup_classification for a goods code. Do not treat the NACE column as an official Eurostat mapping.",
    },
    {
      type: "meta",
      fields: [
        { label: "CN 2026 rows (1 CN → 1 CPA)", value: String(counts.cn2026.rows), href: CN_2026_EURLEX },
        { label: "CN 2026 not covered by CPA (00.00.00)", value: String(counts.cn2026.notCoveredByCpa) },
        { label: "CN 2027 rows (applies 1 Jan 2027)", value: String(counts.cn2027.rows), href: CN_2027_EURLEX },
        { label: "CN 2027 not covered by CPA", value: String(counts.cn2027.notCoveredByCpa) },
        { label: "HS 2022 rows / distinct HS / HS with >1 CPA", value: `${counts.hs2022.rows} / ${counts.hs2022.distinctHs} / ${counts.hs2022.multiCpa} (max ${counts.hs2022.maxCpa})` },
        { label: "CPA 2.2 concepts", value: String(counts.cpa22.total), href: CPA_EURLEX },
        { label: "CPA 2.2 ShowVoc", value: SHOWVOC_CPA22, href: SHOWVOC_CPA22 },
        { label: "Eurostat CPA", value: EUROSTAT_CPA, href: EUROSTAT_CPA },
      ],
    },
    {
      type: "h2",
      id: "rules",
      text: "Join rules",
    },
    {
      type: "ol",
      items: [
        "Join CN → CPA on the CN 8-digit code. CN 2026 is in force until 31 December 2026; CN 2027 applies from 1 January 2027. goodsScheme is explicit.",
        "CPA code 00.00.00 (39 CN rows; 33 HS rows) means not classified in CPA. naceLinkMethod = not_covered_by_cpa; NACE is null.",
        "CPA subcategory → CPA class = the first five characters of the dotted code (01.11.11 → 01.11).",
        "If that class exists in NACE Rev. 2.1, naceLinkMethod = structural_class_identity.",
        "Otherwise walk CPA parents until a NACE Rev. 2.1 code exists. This is 28 subcategories: 27 under 03.00.xx and 72.30.00, resolving to divisions 03 and 72. naceLinkMethod = structural_ancestor.",
        "HS 2022: 215 codes map to more than one CPA (maximum 7). One output row per pair.",
      ],
    },
    {
      type: "h2",
      id: "example",
      text: "Verified example (CN 2026)",
    },
    {
      type: "table",
      caption: "Values taken from the pinned ShowVoc files. derived: true.",
      columns: ["Field", "Value"],
      rows: [
        ["goodsScheme", LOOKUP_SAMPLE.goodsScheme],
        ["goodsCode", LOOKUP_SAMPLE.goodsCode],
        ["goodsCodeDigits", LOOKUP_SAMPLE.goodsCodeDigits],
        ["cnKey", LOOKUP_SAMPLE.cnKey],
        ["goodsText", LOOKUP_SAMPLE.goodsText],
        ["cpa22Code", LOOKUP_SAMPLE.cpa22Code],
        ["cpa22Heading", LOOKUP_SAMPLE.cpa22Heading],
        ["nace21Class", LOOKUP_SAMPLE.nace21Class],
        ["naceLinkMethod", LOOKUP_SAMPLE.naceLinkMethod],
        ["derived", "true"],
      ],
    },
    {
      type: "h2",
      id: "fallbacks",
      text: "28 structural_ancestor fallbacks",
    },
    {
      type: "p",
      text: `Of ${counts.cpaToNace.subcategories} CPA 2.2 subcategories, ${counts.cpaToNace.structuralClassIdentity} share a 4-digit class with NACE Rev. 2.1. The remaining ${counts.cpaToNace.structuralAncestor} sit under CPA classes 03.00 and 72.30, which are not NACE Rev. 2.1 classes. Nearest NACE ancestor is the division.`,
    },
    {
      type: "table",
      caption: "Complete list of 28 CPA subcategories that do not share a NACE Rev. 2.1 class.",
      columns: ["CPA 2.2 subcategory", "Heading", "NACE Rev. 2.1 nearest"],
      rows: fallbackRows,
    },
  ],
};

export const naceModule: ModuleDoc = {
  id: NACE_ID,
  slug: NACE_SLUG,
  title: "EU NACE Rev. 2.1 & HS/CN Classification Crosswalk",
  shortTitle: "NACE Rev. 2.1 / HS / CN",
  status: "live",
  version: "NACE Rev. 2.1 · CPA 2.2 · CN 2026/2027 · HS 2022 (ShowVoc 2026-12-16)",
  officialCitation:
    "Commission Delegated Regulation (EU) 2023/137 amending Regulation (EC) No 1893/2006 establishing the statistical classification of economic activities NACE Revision 2; Combined Nomenclature as amended by Commission Implementing Regulations (EU) 2025/1926 (CN 2026) and (EU) 2026/2163 (CN 2027); CPA Ver. 2.2 under Regulation (EC) No 451/2008 as amended by Commission Delegated Regulation (EU) 2024/3103.",
  officialSource: NACE_REG_SOURCE,
  effectiveDate: "2025-01-01",
  lastVerified: "2026-12-27",
  publishedDate: "2023-01-20",
  summary:
    "Official NACE Rev. 2.1 activity codes (1,047), the NACE Rev. 2 correspondence (1,598 rows), and a derived CN 2026 / CN 2027 / HS 2022 → CPA Ver. 2.2 → NACE Rev. 2.1 crosswalk. CN/HS → NACE links are derived, not an official Eurostat table. 28 CPA subcategories resolve only to a NACE division.",
  sections: [overview, hierarchy, correspondence, crosswalk],
};
