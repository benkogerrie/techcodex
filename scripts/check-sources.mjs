#!/usr/bin/env node
/**
 * Compare pinned EUR-Lex / CELLAR / ShowVoc metadata against live sources.
 *
 * Exit 0 if pins still match.
 * Exit 2 if a source changed (new consolidation, amending act, ShowVoc file, …).
 * Exit 1 on network / parse failure.
 *
 * Module 1: Regulation (EU) 2023/1230.
 * Module 2: REACH / CAD / CMRD / IOELV / Directive (EU) 2026/2450 (§4 of the Module 2 spec).
 * Module 3: NACE Rev. 2.1 / CPA 2.2 / CN / ShowVoc TSVs (§4 of the Module 3 spec).
 * Module 4: Regulation (EU) 2024/1689 (AI Act) / 02024R1689-20260727 / Digital Omnibus 32026R1744
 *           (four bounded GET SPARQL checks from the Module 4 spec).
 * Module 5: Regulation (EU) 2024/2847 (CRA) / 02024R2847-20241120 / EHDS 32025R0327 Art. 104
 *           (seven bounded GET SPARQL checks from the Module 5 spec).
 * Module 6: Regulation (EU) 2023/1542 (Battery Regulation) / 02023R1542-20261111 / M1–M4
 *           (URI-based CELLAR consolidation queries; CELEX-literal consolidations are intermittent).
 * Module 7: Directive (EU) 2022/2555 (NIS 2) / 02022L2555-20221227 / Implementing Regulation 32024R2690
 *           (URI-based CELLAR queries from the Module 7 spec; 0 unconsolidated amending acts).
 * Module 8: Regulation (EU) 2024/1781 (ESPR) / 02024R1781-20240628
 *           (URI-based CELLAR queries from the Module 8 spec; 0 unconsolidated amending acts).
 * Module 9: Directive 2011/65/EU (RoHS) / 02011L0065-20260701 and Regulation (EU) 2025/40 (PPWR)
 *           (stable CELLAR SPARQL only; 5 flaky PPWR queries and EUR-Lex HTML URLs omitted).
 * Module 10: Regulation (EU) 2023/2854 (Data Act) / original EN 32023R2854
 *           (stable CELLAR SPARQL only; intermittent consolidation queries —
 *           consolidations_32023R2854, consolidation_versions_by_base_uri_32023R2854,
 *           consolidation_languages_by_uri_02023R2854, and
 *           consolidated_celex_incorporates_by_uri — and EUR-Lex HTML URLs omitted).
 * Module 11: EU NANDO notified bodies (7 keyless RSS checks + SMCS JSON
 *           published-set fingerprints). PDF_LIST is never hashed.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SPARQL = "https://publications.europa.eu/webapi/rdf/sparql";
const PREFIX = `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
`;
const UA = "TechCodex-source-check/0.2 (+https://techcodex.org)";
const TIMEOUT_MS = 60000;
const SPARQL_RETRIES = 4;
const SPARQL_CONCURRENCY = 2;
const SHOWVOC_DL =
  "https://showvoc.op.europa.eu/semanticturkey/it.uniroma2.art.semanticturkey/st-core-services/Download";

const PIN_M1 = {
  celexBase: "32023R1230",
  consolidatedCelex: "02023R1230-20260727",
  amendments: ["32024R2748", "32026R1744"],
};

const PIN_M2 = {
  reach: {
    base: "32006R1907",
    consolidatedPrefix: "02006R1907-",
    latestConsolidation: "02006R1907-20260622",
    knownAmendmentsAfterConsolidation: ["32026R2382", "32026R2501", "32026R2530", "32026R2593", "32026R2754"],
  },
  cad: {
    base: "31998L0024",
    consolidatedPrefix: "01998L0024-",
    latestConsolidation: "01998L0024-20240408",
    amendments: ["32007L0030", "32009L0148", "32014L0027", "32019R1243", "32024L0869"],
    ioelvDirectives: ["31991L0322", "32000L0039", "32006L0015", "32009L0161", "32017L0164", "32019L1831"],
    ioelvConsolidations: {
      "31991L0322": "01991L0322-20180821",
      "32000L0039": "02000L0039-20210520",
      "32006L0015": null,
      "32009L0161": "02009L0161-20180821",
      "32017L0164": null,
      "32019L1831": "02019L1831-20191031",
    },
    ioelvAmendments: {
      "31991L0322": ["32006L0015", "32017L0164"],
      "32000L0039": ["32006L0015", "32009L0161", "32017L0164", "32019L1831"],
      "32006L0015": [],
      "32009L0161": ["32017L0164"],
      "32017L0164": [],
      "32019L1831": [],
    },
    ioelvCorrigenda: {
      "31991L0322": [],
      "32000L0039": ["32000L0039R(01)"],
      "32006L0015": [],
      "32009L0161": [],
      "32017L0164": [],
      "32019L1831": ["32019L1831R(01)"],
    },
  },
  cmrd: {
    base: "32004L0037",
    consolidatedPrefix: "02004L0037-",
    latestConsolidation: "02004L0037-20240408",
    amendments: ["32014L0027", "32017L2398", "32019L0130", "32019L0983", "32019R1243", "32022L0431", "32024L0869", "32026L2450"],
  },
  svhc: {
    archivedEntryCount: 253,
    latestInclusionDate: "2026-02-04",
  },
};

const PROJECTS = {
  NACE21:
    "ESTAT_Statistical_Classification_of_Economic_Activities_in_the_European_Community_Rev._2.1._(NACE_2.1)",
  CPA22: "ESTAT_Statistical_classification_of_products_by_activity,_2.2_(CPA_2.2)",
  CN2026: "ESTAT_Combined_Nomenclature,_2026_(CN_2026)",
  CN2027: "ESTAT_CN2027",
};

const PIN_M3 = {
  nace: {
    base: "32006R1893",
    latestConsolidation: "02006R1893-20250101",
    amendedBy: ["32008R0295", "32012R0070", "32019R1243", "32023R0137"],
    corrigenda: ["32006R1893R(01)", "32006R1893R(02)", "32006R1893R(03)", "32006R1893R(04)"],
    delegated: "32023R0137",
    delegatedAmendedBy: ["32025R0471"],
    delegatedCorrigenda: [
      "32023R0137R(01)", "32023R0137R(02)", "32023R0137R(03)", "32023R0137R(04)",
      "32023R0137R(05)", "32023R0137R(06)", "32023R0137R(07)", "32023R0137R(08)",
    ],
    delegatedCorrigendaEnglish: ["32023R0137R(07)"],
  },
  cn: {
    base: "31987R2658",
    inForceAnnual: "32025R1926",
    nextAnnual: "32026R2163",
    latestConsolidation: "01987R2658-20270101",
    amendedBySince2024: ["32024R1652", "32024R2522", "32024R2717", "32025R1926", "32026R2163"],
  },
  cpa: {
    base: "32008R0451",
    latestConsolidation: "02008R0451-20260510",
    amendedBy: ["32019R1243", "32024R3103", "32026R0880"],
    cpa22Corrigenda: [
      "32024R3103R(01)", "32024R3103R(02)", "32024R3103R(03)", "32024R3103R(04)",
      "32024R3103R(05)", "32024R3103R(06)", "32024R3103R(07)",
    ],
    cpa22CorrigendaEnglish: ["32024R3103R(02)"],
  },
  showvoc: {
    "NACE21|NACE_Rev2.1_Heading_All_Languages.tsv": {
      ts: 1790683047509,
      sha256: "89becf36186d7d3f07954e9f7b5a8fc4b12528eb24e51a0ae76eecd55ddb54fc",
      rows: 1047,
    },
    "NACE21|NACE_Rev.2.1_NACE_Rev.2_ CorrespondenceTable.tsv": {
      ts: 1796897146178,
      sha256: "c03f99d941cde1e697dac8476b3b7e52a58fd9c2cb091e3bec7c55a68af28b5d",
      rows: 1598,
    },
    "CPA22|CPA Ver. 2.2 - Structure and explanatory notes_EN.tsv": {
      ts: 1780067706469,
      sha256: "a97027da3a158ed842e53e5f85c25b1e64b7d53696c7a8161ae31a495de27a02",
      rows: 5824,
    },
    "CPA22|Correspondence table CPA Ver. 2.2 - CN 2026 without secondary links.tsv": {
      ts: 1784294354465,
      sha256: "3397beeba274d34567e427b139a5675807d5dcf3f34515c70e6022dc6e4ec098",
      rows: 9791,
    },
    "CPA22|Correspondence table CPA Ver. 2.2 - CN 2027 without secondary links.tsv": {
      ts: 1797438208272,
      sha256: "6cf6f80831a4ffb8872d56ec73fd39fb2b4d81555085da42b441b76258fc5d14",
      rows: 9809,
    },
    "CPA22|Correspondence table CPA Ver. 2.2 - HS 2022.tsv": {
      ts: 1783923892967,
      sha256: "bc463ed72963ce487cb7f3d219302f58db123c4b742b124cd8f2de6dbfe803d5",
      rows: 5862,
    },
  },
  cellarDatasets: {
    nace21Member: "http://publications.europa.eu/resource/dataset/nace2.1/20261118-0",
    cpa22Member: "http://publications.europa.eu/resource/dataset/cpa22/20261118-0",
  },
};

/** Module 4 — four bounded GET SPARQL checks (spec §7). Timeout 25 s; no CELEX prefix scans. */
const PIN_M4 = {
  base_celex: "32024R1689",
  latest_consolidation: "02024R1689-20260727",
  consolidations: ["02024R1689-20240712", "02024R1689-20260727"],
  consolidations_without_english_expression: ["02024R1689-20240712"],
  amending_acts: ["32026R1744"],
  corrigenda: [
    "32024R1689R(01)",
    "32024R1689R(02)",
    "32024R1689R(03)",
    "32024R1689R(04)",
  ],
  corrigenda_with_english_expression: [],
  amending_act_corrigenda: {
    "32026R1744": ["32026R1744R(01)"],
  },
  amending_act_corrigenda_with_english_expression: [],
};

const M4_QUERIES = {
  consolidations: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT DISTINCT ?celex WHERE { ?c cdm:act_consolidated_based_on_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R1689"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . FILTER(STRSTARTS(STR(?celex), "02024R1689-")) } ORDER BY ?celex LIMIT 50`,
  amended_by: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT DISTINCT ?celex ?date WHERE { ?a cdm:resource_legal_amends_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R1689"^^xsd:string . ?a cdm:resource_legal_id_celex ?celex . OPTIONAL { ?a cdm:work_date_document ?date } } ORDER BY ?celex LIMIT 100`,
  corrected_by_with_languages: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:resource_legal_corrects_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R1689"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . OPTIONAL { ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) } } ORDER BY ?celex ?lang LIMIT 200`,
  amending_act_corrigenda: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:resource_legal_corrects_resource_legal ?w . ?w cdm:resource_legal_id_celex "32026R1744"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . OPTIONAL { ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) } } ORDER BY ?celex ?lang LIMIT 100`,
};

const M4_TIMEOUT_MS = 25000;

/** Module 5 — seven bounded GET SPARQL checks (spec §7). Timeout 25 s; no CELEX prefix scans. */
const PIN_M5 = {
  base_celex: "32024R2847",
  latest_consolidation: "02024R2847-20241120",
  consolidations: ["02024R2847-20241120"],
  consolidations_without_english_expression: [],
  amending_acts: ["32025R0327"],
  corrigenda: [
    "32024R2847R(01)",
    "32024R2847R(02)",
    "32024R2847R(03)",
    "32024R2847R(04)",
    "32024R2847R(05)",
    "32024R2847R(06)",
    "32024R2847R(07)",
    "32024R2847R(08)",
  ],
  corrigenda_with_english_expression: [
    "32024R2847R(01)",
    "32024R2847R(02)",
    "32024R2847R(04)",
  ],
  amending_act_corrigenda: {
    "32025R0327": ["32025R0327R(01)", "32025R0327R(02)", "32025R0327R(03)"],
  },
  amending_act_corrigenda_with_english_expression: [],
  based_on_or_completes: [
    "32025R1535",
    "32025R2392",
    "32026R0881",
    "52026IP0022",
    "52026XC06013",
  ],
  proposes_to_amend: ["52026PC0590"],
};

const M5_QUERIES = {
  consolidations: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex WHERE { ?c cdm:act_consolidated_based_on_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R2847"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . FILTER(STRSTARTS(STR(?celex), "02024R2847-")) } ORDER BY ?celex LIMIT 50`,
  consolidation_english: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:act_consolidated_based_on_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R2847"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) FILTER(?lang = "ENG") } ORDER BY ?celex LIMIT 50`,
  amended_by: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?date WHERE { ?a cdm:resource_legal_amends_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R2847"^^xsd:string . ?a cdm:resource_legal_id_celex ?celex . OPTIONAL { ?a cdm:work_date_document ?date } } ORDER BY ?celex LIMIT 100`,
  corrected_by_with_languages: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:resource_legal_corrects_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R2847"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . OPTIONAL { ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) } } ORDER BY ?celex ?lang LIMIT 200`,
  amending_act_corrigenda: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:resource_legal_corrects_resource_legal ?w . ?w cdm:resource_legal_id_celex "32025R0327"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . OPTIONAL { ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) } } ORDER BY ?celex ?lang LIMIT 100`,
  based_on_or_completes: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex WHERE { ?w cdm:resource_legal_id_celex "32024R2847"^^xsd:string . { ?a cdm:resource_legal_based_on_resource_legal ?w } UNION { ?a cdm:resource_legal_completes_resource_legal ?w } ?a cdm:resource_legal_id_celex ?celex } ORDER BY ?celex LIMIT 100`,
  proposes_to_amend: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex WHERE { ?a cdm:resource_legal_proposes_to_amend_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R2847"^^xsd:string . ?a cdm:resource_legal_id_celex ?celex } ORDER BY ?celex LIMIT 100`,
};

const M5_TIMEOUT_MS = 25000;

/** Module 6 — URI-based CELLAR checks (spec §8). Do not treat a missing
 *  02023R1542-20261111 on a single CELEX-literal run as removal. */
const PIN_M6 = {
  base_celex: "32023R1542",
  latest_consolidation: "02023R1542-20261111",
  consolidations: [
    "02023R1542-20230728",
    "02023R1542-20240718",
    "02023R1542-20250731",
    "02023R1542-20260813",
    "02023R1542-20261111",
  ],
  numbered_consolidations: [
    "2023R1542/20230728",
    "2023R1542/20240718",
    "2023R1542/20250731",
    "2023R1542/20260813",
    "2023R1542/20261111",
  ],
  amending_acts: ["32024R1781", "32025R1561", "32026R1738", "32026R1770"],
  corrigenda: [
    "32023R1542R(01)",
    "32023R1542R(02)",
    "32023R1542R(03)",
    "32023R1542R(04)",
    "32023R1542R(05)",
    "32023R1542R(06)",
    "32023R1542R(07)",
    "32023R1542R(08)",
    "32023R1542R(09)",
    "32023R1542R(10)",
    "32023R1542R(11)",
    "32023R1542R(12)",
    "32023R1542R(13)",
    "32023R1542R(14)",
    "32023R1542R(15)",
  ],
  corrigenda_with_english_expression: [
    "32023R1542R(05)",
    "32023R1542R(11)",
    "32023R1542R(13)",
  ],
  amending_act_corrigenda: {
    "32024R1781": [
      "32024R1781R(01)",
      "32024R1781R(02)",
      "32024R1781R(03)",
      "32024R1781R(04)",
      "32024R1781R(05)",
    ],
    "32025R1561": [],
    "32026R1738": ["32026R1738R(01)", "32026R1738R(02)", "32026R1738R(03)"],
    "32026R1770": [],
  },
  amending_act_corrigenda_with_english_expression: {
    "32024R1781": ["32024R1781R(01)", "32024R1781R(02)"],
    "32025R1561": [],
    "32026R1738": [],
    "32026R1770": [],
  },
  based_on_or_completes: [
    "32025R0606",
    "32025R2289",
    "32026R1770",
    "52025XC00214",
    "52026DC0470",
    "52026XC05531",
  ],
  proposes_to_amend: [
    "52025PC0258",
    "52025PC0501",
    "52025PC0504",
    "52025PC0981",
    "52025PC0982",
    "52026PC0590",
    "52026PC1184",
  ],
  pinned_sha256: "aa233c7a92a44914a1de5b87327cccf07031415706af1f24cab47bf2b39dec10",
  cellar_celex_url: "http://publications.europa.eu/resource/celex/02023R1542-20261111",
};

const M6_QUERIES = {
  amended_by: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?date WHERE { ?a cdm:resource_legal_amends_resource_legal ?w . ?w cdm:resource_legal_id_celex "32023R1542"^^xsd:string . ?a cdm:resource_legal_id_celex ?celex . OPTIONAL { ?a cdm:work_date_document ?date } } ORDER BY ?celex LIMIT 100`,
  amending_act_corrigenda_32024R1781: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:resource_legal_corrects_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R1781"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . OPTIONAL { ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) } } ORDER BY ?celex ?lang LIMIT 200`,
  amending_act_corrigenda_32025R1561: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:resource_legal_corrects_resource_legal ?w . ?w cdm:resource_legal_id_celex "32025R1561"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . OPTIONAL { ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) } } ORDER BY ?celex ?lang LIMIT 200`,
  amending_act_corrigenda_32026R1738: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:resource_legal_corrects_resource_legal ?w . ?w cdm:resource_legal_id_celex "32026R1738"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . OPTIONAL { ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) } } ORDER BY ?celex ?lang LIMIT 200`,
  amending_act_corrigenda_32026R1770: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:resource_legal_corrects_resource_legal ?w . ?w cdm:resource_legal_id_celex "32026R1770"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . OPTIONAL { ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) } } ORDER BY ?celex ?lang LIMIT 200`,
  based_on_or_completes: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex WHERE { ?w cdm:resource_legal_id_celex "32023R1542"^^xsd:string . { ?a cdm:resource_legal_based_on_resource_legal ?w } UNION { ?a cdm:resource_legal_completes_resource_legal ?w } ?a cdm:resource_legal_id_celex ?celex } ORDER BY ?celex LIMIT 200`,
  consolidation_english: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:act_consolidated_based_on_resource_legal ?w . ?w cdm:resource_legal_id_celex "32023R1542"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) FILTER(?lang = "ENG") } ORDER BY ?celex LIMIT 50`,
  consolidation_versions_by_base_uri: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> SELECT DISTINCT ?c ?number ?version WHERE { ?c cdm:act_consolidated_based_on_resource_legal <http://publications.europa.eu/resource/cellar/d0065c31-2ce3-11ee-95a2-01aa75ed71a1> . OPTIONAL { ?c cdm:act_consolidated_number ?number } OPTIONAL { ?c cdm:work_version ?version } } ORDER BY ?number LIMIT 100`,
  consolidations: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex WHERE { ?c cdm:act_consolidated_based_on_resource_legal ?w . ?w cdm:resource_legal_id_celex "32023R1542"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex } ORDER BY ?celex LIMIT 50`,
  corrected_by_with_languages: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:resource_legal_corrects_resource_legal ?w . ?w cdm:resource_legal_id_celex "32023R1542"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . OPTIONAL { ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) } } ORDER BY ?celex ?lang LIMIT 500`,
  pinned_consolidation_identifiers_by_uri: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> SELECT DISTINCT ?o WHERE { <http://publications.europa.eu/resource/cellar/25ae2154-fe55-11f1-b38b-01aa75ed71a1> <http://www.w3.org/2002/07/owl#sameAs> ?o } ORDER BY ?o LIMIT 20`,
  pinned_consolidation_incorporates: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> SELECT DISTINCT ?x ?celex WHERE { <http://publications.europa.eu/resource/cellar/25ae2154-fe55-11f1-b38b-01aa75ed71a1> cdm:act_consolidated_consolidates_resource_legal ?x . OPTIONAL { ?x cdm:resource_legal_id_celex ?celex } } ORDER BY ?celex LIMIT 50`,
  proposes_to_amend: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex WHERE { ?a cdm:resource_legal_proposes_to_amend_resource_legal ?w . ?w cdm:resource_legal_id_celex "32023R1542"^^xsd:string . ?a cdm:resource_legal_id_celex ?celex } ORDER BY ?celex LIMIT 100`,
};

const M6_TIMEOUT_MS = 25000;
const M6_SHA_TIMEOUT_MS = 60000;

/** Module 7 — URI-based CELLAR checks (spec §8). Pins 02022L2555-20221227 and 32024R2690. */
const PIN_M7 = {
  base_celex: "32022L2555",
  latest_consolidation: "02022L2555-20221227",
  pinned_cellar_uri: "http://publications.europa.eu/resource/cellar/2910a5ae-0a8c-11ee-b12e-01aa75ed71a1",
  base_cellar_uri: "http://publications.europa.eu/resource/cellar/9b84d482-85bd-11ed-9887-01aa75ed71a1",
  document_date: "2022-12-14",
  entry_into_force: "2023-01-16",
  eli: "http://data.europa.eu/eli/dir/2022/2555/oj",
  ir_celex: "32024R2690",
  ir_document_date: "2024-10-17",
  ir_entry_into_force: "2024-11-07",
  ir_eli: "http://data.europa.eu/eli/reg_impl/2024/2690/oj",
  ir_consolidation_celex: "02024R2690-20241018",
  ir_consolidation_cellar_uri: "http://publications.europa.eu/resource/cellar/5763a7ac-1fac-11f0-b1a3-01aa75ed71a1",
  ir_consolidation_languages: ["NLD", "POL", "SWE"],
  amending_acts: [],
  ir_amending_acts: [],
  corrigenda: [
    "32022L2555R(01)",
    "32022L2555R(02)",
    "32022L2555R(03)",
    "32022L2555R(04)",
    "32022L2555R(05)",
    "32022L2555R(06)",
    "32022L2555R(07)",
    "32022L2555R(08)",
    "32022L2555R(09)",
  ],
  corrigenda_with_english: ["32022L2555R(04)"],
  ir_corrigenda: [
    "32024R2690R(01)",
    "32024R2690R(02)",
    "32024R2690R(03)",
    "32024R2690R(04)",
  ],
  ir_corrigenda_with_english: [],
  based_on_or_completes: [
    "32024H1101",
    "32024R2690",
    "52023IP0426",
    "52023IP0435",
    "52023XC0914(01)",
    "52023XC0918(01)",
    "52024IP0028",
    "52025IP0091",
    "52026IP0022",
  ],
  proposes_to_amend: ["52025PC0837", "52026PC0013"],
  incorporates: [
    "32022L2555",
    "32022L2555R(01)",
    "32022L2555R(02)",
    "32022L2555R(03)",
    "32022L2555R(04)",
    "32022L2555R(05)",
    "32022L2555R(06)",
    "32022L2555R(07)",
    "32022L2555R(08)",
    "32022L2555R(09)",
  ],
  consolidation_cellar_uris: [
    "http://publications.europa.eu/resource/cellar/02ccf388-2b2e-11ee-839d-01aa75ed71a1",
    "http://publications.europa.eu/resource/cellar/1152bae7-cd10-11ef-be2a-01aa75ed71a1",
    "http://publications.europa.eu/resource/cellar/20207a5f-c57c-11ee-95d9-01aa75ed71a1",
    "http://publications.europa.eu/resource/cellar/21e9cc2f-cfd1-11f0-8da2-01aa75ed71a1",
    "http://publications.europa.eu/resource/cellar/236cdc4d-0a8c-11ee-b12e-01aa75ed71a1",
    "http://publications.europa.eu/resource/cellar/2910a5ae-0a8c-11ee-b12e-01aa75ed71a1",
    "http://publications.europa.eu/resource/cellar/45961342-7d64-11f0-9af8-01aa75ed71a1",
    "http://publications.europa.eu/resource/cellar/584bed67-3e19-11ef-ab8f-01aa75ed71a1",
    "http://publications.europa.eu/resource/cellar/7259df4e-2a83-11f0-8a44-01aa75ed71a1",
    "http://publications.europa.eu/resource/cellar/af4afb51-6d72-11ee-9220-01aa75ed71a1",
  ],
  pinned_sha256: "f37e2670c72b82f28f910e9d395bbac71d1f9d14ddbcfd7d2fbe503527a9beb4",
  cellar_celex_url: "http://publications.europa.eu/resource/celex/02022L2555-20221227",
};

const M7_QUERIES = {
  base_metadata_32022L2555: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?date ?eif ?eli WHERE { ?w cdm:resource_legal_id_celex "32022L2555"^^xsd:string . BIND("32022L2555" AS ?celex) OPTIONAL { ?w cdm:work_date_document ?date } OPTIONAL { ?w cdm:resource_legal_date_entry-into-force ?eif } OPTIONAL { ?w cdm:resource_legal_eli ?eli } } LIMIT 5`,
  base_metadata_32024R2690: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?date ?eif ?eli WHERE { ?w cdm:resource_legal_id_celex "32024R2690"^^xsd:string . BIND("32024R2690" AS ?celex) OPTIONAL { ?w cdm:work_date_document ?date } OPTIONAL { ?w cdm:resource_legal_date_entry-into-force ?eif } OPTIONAL { ?w cdm:resource_legal_eli ?eli } } LIMIT 5`,
  consolidations_32022L2555: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?c ?celex WHERE { ?c cdm:act_consolidated_based_on_resource_legal ?w . ?w cdm:resource_legal_id_celex "32022L2555"^^xsd:string . OPTIONAL { ?c cdm:resource_legal_id_celex ?celex } } ORDER BY ?c LIMIT 50`,
  consolidation_english_32022L2555: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:act_consolidated_based_on_resource_legal ?w . ?w cdm:resource_legal_id_celex "32022L2555"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) FILTER(?lang = "ENG") } ORDER BY ?celex LIMIT 50`,
  consolidations_32024R2690: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?c ?celex WHERE { ?c cdm:act_consolidated_based_on_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R2690"^^xsd:string . OPTIONAL { ?c cdm:resource_legal_id_celex ?celex } } ORDER BY ?c LIMIT 50`,
  consolidation_english_32024R2690: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:act_consolidated_based_on_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R2690"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) FILTER(?lang = "ENG") } ORDER BY ?celex LIMIT 50`,
  amended_by_32022L2555: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?date WHERE { ?a cdm:resource_legal_amends_resource_legal ?w . ?w cdm:resource_legal_id_celex "32022L2555"^^xsd:string . ?a cdm:resource_legal_id_celex ?celex . OPTIONAL { ?a cdm:work_date_document ?date } } ORDER BY ?celex LIMIT 100`,
  amended_by_32024R2690: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?date WHERE { ?a cdm:resource_legal_amends_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R2690"^^xsd:string . ?a cdm:resource_legal_id_celex ?celex . OPTIONAL { ?a cdm:work_date_document ?date } } ORDER BY ?celex LIMIT 100`,
  corrected_by_with_languages_32022L2555: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:resource_legal_corrects_resource_legal ?w . ?w cdm:resource_legal_id_celex "32022L2555"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . OPTIONAL { ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) } } ORDER BY ?celex ?lang LIMIT 500`,
  corrected_by_with_languages_32024R2690: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex ?lang WHERE { ?c cdm:resource_legal_corrects_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R2690"^^xsd:string . ?c cdm:resource_legal_id_celex ?celex . OPTIONAL { ?e cdm:expression_belongs_to_work ?c . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) } } ORDER BY ?celex ?lang LIMIT 500`,
  based_on_or_completes_32022L2555: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex WHERE { ?w cdm:resource_legal_id_celex "32022L2555"^^xsd:string . { ?a cdm:resource_legal_based_on_resource_legal ?w } UNION { ?a cdm:resource_legal_completes_resource_legal ?w } ?a cdm:resource_legal_id_celex ?celex } ORDER BY ?celex LIMIT 200`,
  based_on_or_completes_32024R2690: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex WHERE { ?w cdm:resource_legal_id_celex "32024R2690"^^xsd:string . { ?a cdm:resource_legal_based_on_resource_legal ?w } UNION { ?a cdm:resource_legal_completes_resource_legal ?w } ?a cdm:resource_legal_id_celex ?celex } ORDER BY ?celex LIMIT 200`,
  proposes_to_amend_32022L2555: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex WHERE { ?a cdm:resource_legal_proposes_to_amend_resource_legal ?w . ?w cdm:resource_legal_id_celex "32022L2555"^^xsd:string . ?a cdm:resource_legal_id_celex ?celex } ORDER BY ?celex LIMIT 100`,
  proposes_to_amend_32024R2690: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?celex WHERE { ?a cdm:resource_legal_proposes_to_amend_resource_legal ?w . ?w cdm:resource_legal_id_celex "32024R2690"^^xsd:string . ?a cdm:resource_legal_id_celex ?celex } ORDER BY ?celex LIMIT 100`,
  pinned_consolidation_identifiers_by_uri: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?o WHERE { <http://publications.europa.eu/resource/cellar/2910a5ae-0a8c-11ee-b12e-01aa75ed71a1> <http://www.w3.org/2002/07/owl#sameAs> ?o } ORDER BY ?o LIMIT 20`,
  pinned_consolidation_incorporates: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?x ?celex WHERE { <http://publications.europa.eu/resource/cellar/2910a5ae-0a8c-11ee-b12e-01aa75ed71a1> cdm:act_consolidated_consolidates_resource_legal ?x . OPTIONAL { ?x cdm:resource_legal_id_celex ?celex } } ORDER BY ?celex LIMIT 50`,
  consolidation_versions_by_base_uri_32022L2555: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?c ?version ?docid WHERE { ?c cdm:act_consolidated_based_on_resource_legal <http://publications.europa.eu/resource/cellar/9b84d482-85bd-11ed-9887-01aa75ed71a1> . OPTIONAL { ?c cdm:act_consolidated_version ?version } OPTIONAL { ?c cdm:work_id_document ?docid } } ORDER BY ?docid LIMIT 100`,
  consolidation_languages_by_uri_02024R2690: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> SELECT DISTINCT ?lang WHERE { ?e cdm:expression_belongs_to_work <http://publications.europa.eu/resource/cellar/5763a7ac-1fac-11f0-b1a3-01aa75ed71a1> . ?e cdm:expression_uses_language ?l . BIND(STRAFTER(STR(?l), "/language/") AS ?lang) } ORDER BY ?lang LIMIT 30`,
};

const M7_TIMEOUT_MS = 25000;
const M7_SHA_TIMEOUT_MS = 60000;

/** Module 8 — URI-based CELLAR checks (spec §10). Pins 02024R1781-20240628. */
const PIN_M8 = {
  base_celex: "32024R1781",
  latest_consolidation: "02024R1781-20240628",
  pinned_cellar_uri: "http://publications.europa.eu/resource/cellar/78530460-7228-11f0-bf4e-01aa75ed71a1",
  base_cellar_uri: "http://publications.europa.eu/resource/cellar/66b9f8da-34ea-11ef-b441-01aa75ed71a1",
  document_date: "2024-06-13",
  entry_into_force: "2024-07-18",
  eli: "http://data.europa.eu/eli/reg/2024/1781/oj",
  amending_acts: [],
  corrigenda: [
    "32024R1781R(01)",
    "32024R1781R(02)",
    "32024R1781R(03)",
    "32024R1781R(04)",
    "32024R1781R(05)",
  ],
  corrigenda_with_english: ["32024R1781R(01)", "32024R1781R(02)"],
  consolidation_cellar_uris: [
    "http://publications.europa.eu/resource/cellar/434a9dd5-123b-11f1-8870-01aa75ed71a1",
    "http://publications.europa.eu/resource/cellar/7261420f-7228-11f0-bf4e-01aa75ed71a1",
    "http://publications.europa.eu/resource/cellar/78530460-7228-11f0-bf4e-01aa75ed71a1",
    "http://publications.europa.eu/resource/cellar/8bc2dfe0-db0c-11f0-8da2-01aa75ed71a1",
  ],
  incorporates: [
    "32024R1781",
    "32024R1781R(01)",
    "32024R1781R(02)",
    "32024R1781R(03)",
    "32024R1781R(04)",
  ],
  based_on_or_completes: [
    "32024D2779",
    "32026R0002",
    "32026R0296",
    "32026R1778",
    "52025DC0187",
    "52025IP0242",
    "52025SC0112",
  ],
  proposes_to_amend: ["52025PC0504", "52026PC0590", "52026PC1184"],
  repeals: ["32009L0125"],
  secondary: {
    "32026R0002": {
      document_date: "2026-02-09",
      eif: ["2026-03-02", "2027-03-02"],
      eli: "http://data.europa.eu/eli/reg_impl/2026/2/oj",
    },
    "32026R0296": {
      document_date: "2026-02-09",
      eif: ["2026-05-12", "2026-07-19"],
      eli: "http://data.europa.eu/eli/reg_del/2026/296/oj",
    },
    "32026R1778": {
      document_date: "2026-07-16",
      eif: ["2026-08-06"],
      eli: "http://data.europa.eu/eli/reg_impl/2026/1778/oj",
    },
    "32026D1736": {
      document_date: "2026-07-14",
      eif: ["2026-07-15"],
      eli: "http://data.europa.eu/eli/dec_impl/2026/1736/oj",
    },
    "32024D2779": {
      document_date: "2024-10-24",
      eif: ["2024-11-18"],
      eli: "http://data.europa.eu/eli/dec/2024/2779/oj",
    },
  },
  secondary_corrigenda: {
    "32026R0002": [{ celex: "32026R0002R(01)", langs: ["DEU"] }],
    "32026R0296": [{ celex: "32026R0296R(01)", langs: ["DEU"] }],
  },
  pinned_sha256: "6ee45f7ee9c3274cf84c6e557df7ae9209d04d5727db1a9e4ed7271cb504dbd5",
  cellar_celex_url: "http://publications.europa.eu/resource/celex/02024R1781-20240628",
};

const M8_QUERIES = Object.fromEntries(
  Object.entries(
    JSON.parse(readFileSync(new URL("./pins/m8-sparql.json", import.meta.url), "utf8")),
  ).map(([key, value]) => [key, typeof value === "string" ? value : value.sparql]),
);
const M8_TIMEOUT_MS = 25000;
const M8_SHA_TIMEOUT_MS = 60000;

/** Module 9 — stable CELLAR SPARQL only (spec check_sources.use_as_pin_check). */
const PIN_M9 = {
  rohs_base: "32011L0065",
  pinned_consolidation: "02011L0065-20260701",
  future_consolidation: "02011L0065-20270813",
  ppwr_base: "32025R0040",
  suspending_cellar_uri:
    "http://publications.europa.eu/resource/cellar/27104e16-fe73-11f1-b38b-01aa75ed71a1",
  m89: "32025L2456",
};
const M9_PINS = JSON.parse(
  readFileSync(new URL("./pins/m9-sparql.json", import.meta.url), "utf8"),
);
const M9_TIMEOUT_MS = 25000;

/** Module 10 — stable CELLAR SPARQL only (omit intermittent consolidation queries). */
const PIN_M10 = {
  base: "32023R2854",
  no_en_consolidation: "02023R2854-20231222",
  english_corrigendum: "32023R2854R(01)",
  model_terms: "32026H2394",
  vehicle_guidance: "52025XC05026",
  digital_omnibus_proposal: "52025PC0837",
  amends: ["32017R2394", "32020L1828"],
};
const M10_PINS = JSON.parse(
  readFileSync(new URL("./pins/m10-sparql.json", import.meta.url), "utf8"),
);
const M10_TIMEOUT_MS = 25000;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PIN_M11 = JSON.parse(readFileSync(join(ROOT, "scripts/pins/m11-nando.json"), "utf8"));
const M11_BUNDLE_URL =
  PIN_M11.bundle?.url ||
  "https://webgate.ec.europa.eu/single-market-compliance-space/chunk-7UUYA4JV.js";
const M11_SEARCH_API = "https://webgate.ec.europa.eu/es/search-api/rest/search";
const M11_SORT = [
  { field: "notificationId", order: "ASC" },
  { field: "csId", order: "ASC" },
];
const M11_EMPTY_FP = "01ba4719c80b6fe911b091a7c05124b64eeece964e09c058ef8f9805daca546b";
const M11_TIMEOUT_MS = 60000;

function fetchOpts(extra = {}) {
  return {
    headers: { "User-Agent": UA, ...extra.headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let sparqlInFlight = 0;
const sparqlWaiters = [];

function acquireSparqlSlot() {
  if (sparqlInFlight < SPARQL_CONCURRENCY) {
    sparqlInFlight += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => sparqlWaiters.push(resolve));
}

function releaseSparqlSlot() {
  const next = sparqlWaiters.shift();
  if (next) next();
  else sparqlInFlight -= 1;
}

async function sparqlRaw(fullQuery, { retries = SPARQL_RETRIES, timeoutMs = TIMEOUT_MS } = {}) {
  await acquireSparqlSlot();
  try {
    const url = new URL(SPARQL);
    url.searchParams.set("query", fullQuery);
    let lastErr;
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const res = await fetch(url, {
          headers: { Accept: "application/sparql-results+json", "User-Agent": UA },
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!res.ok) throw new Error(`SPARQL HTTP ${res.status}`);
        const json = await res.json();
        return json.results.bindings.map((row) => {
          const out = {};
          for (const [k, v] of Object.entries(row)) out[k] = v.value;
          return out;
        });
      } catch (err) {
        lastErr = err;
        const msg = String(err);
        if (!/timeout|abort|HTTP 502|HTTP 503|HTTP 504/i.test(msg) || attempt === retries) throw err;
        await sleep(1000 * attempt);
      }
    }
    throw lastErr;
  } finally {
    releaseSparqlSlot();
  }
}

async function sparql(query, { retries = SPARQL_RETRIES, timeoutMs = TIMEOUT_MS } = {}) {
  return sparqlRaw(PREFIX + query, { retries, timeoutMs });
}

function latestByPrefix(ids, prefix) {
  return ids
    .map((id) => id.value ?? id.celex ?? id)
    .filter((id) => String(id).startsWith(prefix))
    .sort()
    .at(-1);
}

function celexYear(id) {
  const m = String(id).match(/^3(\d{4})/);
  return m ? Number(m[1]) : null;
}

function extraMissing(observed, pin) {
  const extra = observed.filter((id) => !pin.includes(id));
  const missing = pin.filter((id) => !observed.includes(id));
  return { extra, missing };
}

function parseShowVocDownloads(json) {
  const props = json?.result?.properties;
  const mapProp = Array.isArray(props)
    ? props.find((p) => p.name === "fileNameToSingleDownloadMap")
    : null;
  const value = mapProp?.value ?? json?.result?.fileNameToSingleDownloadMap ?? {};
  return value && typeof value === "object" ? value : {};
}

async function checkModule1(report) {
  const consolidations = await sparql(`
    SELECT DISTINCT ?celex WHERE {
      ?work cdm:resource_legal_id_celex ?celex .
      FILTER(STRSTARTS(STR(?celex), "02023R1230-"))
    } ORDER BY DESC(?celex) LIMIT 50`);
  const amendments = await sparql(`
    SELECT DISTINCT ?celex WHERE {
      ?amending cdm:resource_legal_amends_resource_legal ?work .
      ?work cdm:resource_legal_id_celex "32023R1230"^^xsd:string .
      ?amending cdm:resource_legal_id_celex ?celex
    } LIMIT 300`);
  const corrigenda = await sparql(`
    SELECT DISTINCT ?celex WHERE {
      ?c cdm:resource_legal_corrects_resource_legal ?work .
      ?work cdm:resource_legal_id_celex "32023R1230"^^xsd:string .
      ?c cdm:resource_legal_id_celex ?celex
    } LIMIT 300`);
  const force = await sparql(`
    SELECT ?inForce ?eif WHERE {
      ?work cdm:resource_legal_id_celex "32023R1230"^^xsd:string .
      OPTIONAL { ?work cdm:resource_legal_in-force ?inForce }
      OPTIONAL { ?work cdm:resource_legal_date_entry-into-force ?eif }
    } LIMIT 50`);

  const celexIds = consolidations.map((r) => r.celex);
  const latest = latestByPrefix(celexIds, "02023R1230-");
  const amendingIds = amendments.map((r) => r.celex).sort();
  const corrigendaIds = corrigenda.map((r) => r.celex).sort();

  report.observed.module1 = {
    latestConsolidation: latest,
    consolidations: celexIds,
    amendments: amendingIds,
    corrigenda: corrigendaIds,
    inForce: force.some((r) => r.inForce === "true" || r.inForce === "1"),
    entryIntoForceDates: [...new Set(force.map((r) => r.eif).filter(Boolean))].sort(),
  };

  if (!latest) {
    report.failures.push("M1: No consolidated CELEX id starting 02023R1230- returned.");
  } else if (latest !== PIN_M1.consolidatedCelex) {
    report.ok = false;
    report.failures.push(
      `M1: Latest CELLAR consolidation is ${latest}, pin is ${PIN_M1.consolidatedCelex}. Update the dataset.`,
    );
  }
  const { extra, missing } = extraMissing(amendingIds, PIN_M1.amendments);
  if (extra.length) {
    report.ok = false;
    report.failures.push(`M1: Unpinned amending acts: ${extra.join(", ")}`);
  }
  if (missing.length) {
    report.ok = false;
    report.failures.push(`M1: Pinned amending acts missing from CELLAR: ${missing.join(", ")}`);
  }
  if (!report.observed.module1.inForce) {
    report.warnings.push("M1: CELLAR in-force flag was not true.");
  }
}

async function latestConsolidation(prefix) {
  // Spec §4.2: this prefix scan can exceed 10 s; keep the 20 s timeout and retry.
  const rows = await sparql(
    `
    SELECT DISTINCT ?celex WHERE {
      ?w cdm:resource_legal_id_celex ?celex .
      FILTER(STRSTARTS(STR(?celex), "${prefix}"))
    } ORDER BY DESC(?celex) LIMIT 50`,
    { retries: SPARQL_RETRIES, timeoutMs: TIMEOUT_MS },
  );
  return latestByPrefix(rows.map((r) => r.celex), prefix);
}

async function relatedActs(base, predicate) {
  const rows = await sparql(`
    SELECT DISTINCT ?celex WHERE {
      ?a ${predicate} ?w .
      ?w cdm:resource_legal_id_celex "${base}"^^xsd:string .
      ?a cdm:resource_legal_id_celex ?celex
    } LIMIT 300`);
  return rows.map((r) => r.celex).sort();
}

async function corrigendaLanguages(celex) {
  const rows = await sparql(`
    SELECT DISTINCT ?lang WHERE {
      ?w cdm:resource_legal_id_celex "${celex}"^^xsd:string .
      ?e cdm:expression_belongs_to_work ?w .
      ?e cdm:expression_uses_language ?lang
    } LIMIT 50`);
  return rows.map((r) => r.lang).sort();
}

function pinCompare(report, label, observed, pin) {
  const { extra, missing } = extraMissing(observed, pin);
  if (extra.length) {
    report.ok = false;
    report.failures.push(`${label}: unpinned ids ${extra.join(", ")}`);
  }
  if (missing.length) {
    report.ok = false;
    report.failures.push(`${label}: pinned ids missing ${missing.join(", ")}`);
  }
}

async function checkModule3(report) {
  const observed = { consolidations: {}, amendments: {}, corrigenda: {}, showvoc: {}, cellar: {} };
  report.observed.module3 = observed;

  const consolidations = {
    nace: await latestConsolidation("02006R1893-"),
    delegated: await latestConsolidation("02023R0137-"),
    cn: await latestConsolidation("01987R2658-"),
    cpa: await latestConsolidation("02008R0451-"),
  };
  observed.consolidations = consolidations;
  if (consolidations.nace !== PIN_M3.nace.latestConsolidation) {
    report.ok = false;
    report.failures.push(
      `M3: NACE consolidation ${consolidations.nace} !== ${PIN_M3.nace.latestConsolidation}`,
    );
  }
  if (consolidations.cn !== PIN_M3.cn.latestConsolidation) {
    report.ok = false;
    report.failures.push(
      `M3: CN consolidation ${consolidations.cn} !== ${PIN_M3.cn.latestConsolidation}`,
    );
  }
  if (consolidations.cpa !== PIN_M3.cpa.latestConsolidation) {
    report.ok = false;
    report.failures.push(
      `M3: CPA consolidation ${consolidations.cpa} !== ${PIN_M3.cpa.latestConsolidation}`,
    );
  }

  const naceAmend = await relatedActs(PIN_M3.nace.base, "cdm:resource_legal_amends_resource_legal");
  const naceCorr = await relatedActs(PIN_M3.nace.base, "cdm:resource_legal_corrects_resource_legal");
  const delAmend = await relatedActs(PIN_M3.nace.delegated, "cdm:resource_legal_amends_resource_legal");
  const delCorr = await relatedActs(PIN_M3.nace.delegated, "cdm:resource_legal_corrects_resource_legal");
  const cnAmend = await relatedActs(PIN_M3.cn.base, "cdm:resource_legal_amends_resource_legal");
  const cpaAmend = await relatedActs(PIN_M3.cpa.base, "cdm:resource_legal_amends_resource_legal");
  const cpa22Corr = await relatedActs("32024R3103", "cdm:resource_legal_corrects_resource_legal");

  observed.amendments = { nace: naceAmend, delegated: delAmend, cn: cnAmend, cpa: cpaAmend };
  observed.corrigenda = { nace: naceCorr, delegated: delCorr, cpa22: cpa22Corr };

  pinCompare(report, "M3 NACE amendments", naceAmend, PIN_M3.nace.amendedBy);
  pinCompare(report, "M3 NACE corrigenda", naceCorr, PIN_M3.nace.corrigenda);
  pinCompare(report, "M3 2023/137 amendments", delAmend, PIN_M3.nace.delegatedAmendedBy);
  pinCompare(report, "M3 2023/137 corrigenda", delCorr, PIN_M3.nace.delegatedCorrigenda);
  pinCompare(report, "M3 CPA amendments", cpaAmend, PIN_M3.cpa.amendedBy);
  pinCompare(report, "M3 CPA 2.2 corrigenda", cpa22Corr, PIN_M3.cpa.cpa22Corrigenda);

  const cnSince2024 = cnAmend.filter((id) => (celexYear(id) ?? 0) >= 2024);
  pinCompare(report, "M3 CN amendments since 2024", cnSince2024, PIN_M3.cn.amendedBySince2024);

  const cnInForceExpected =
    Date.now() >= Date.parse("2027-01-01T00:00:00Z")
      ? PIN_M3.cn.nextAnnual
      : PIN_M3.cn.inForceAnnual;
  observed.cnInForceExpected = cnInForceExpected;
  if (Date.now() >= Date.parse("2027-01-01T00:00:00Z")) {
    report.warnings.push(
      "M3: CN 2027 (32026R2163) is in force. Treat the CN 2027 ↔ CPA 2.2 table as the primary goods table.",
    );
  }

  for (const celex of delCorr) {
    const langs = await corrigendaLanguages(celex);
    const english = langs.some((l) => /ENG$/i.test(l) || /\/ENG$/i.test(l) || l.endsWith("ENG"));
    if (english && !PIN_M3.nace.delegatedCorrigendaEnglish.includes(celex)) {
      report.ok = false;
      report.failures.push(`M3: new English corrigendum of 2023/137: ${celex}`);
    }
  }

  for (const key of ["NACE21", "CPA22", "CN2026", "CN2027"]) {
    const url = `${SHOWVOC_DL}/getDownloadInfoList?ctx_project=${encodeURIComponent(PROJECTS[key])}`;
    const res = await fetch(url, fetchOpts());
    if (!res.ok) throw new Error(`ShowVoc getDownloadInfoList ${key} HTTP ${res.status}`);
    const json = await res.json();
    const files = parseShowVocDownloads(json);
    observed.showvoc[key] = Object.fromEntries(
      Object.entries(files).map(([name, info]) => [name, info?.timestamp ?? null]),
    );
    for (const [name, info] of Object.entries(files)) {
      const lower = name.toLowerCase();
      if (key !== "NACE21" && /nace/.test(lower) && (/\bcn\b/.test(lower) || /\bhs\b/.test(lower))) {
        report.ok = false;
        report.failures.push(`M3: new direct NACE↔CN/HS file in ${key}: ${name}`);
      }
      if (key === "NACE21" && /nace/.test(lower) && (/\bcn\b/.test(lower) || /\bhs\b/.test(lower))) {
        report.ok = false;
        report.failures.push(`M3: new direct NACE↔CN/HS file: ${name}`);
      }
      if (key === "CPA22" && /cn\s*20(2[8-9]|[3-9]\d)/i.test(name)) {
        report.ok = false;
        report.failures.push(`M3: new CN year table in CPA 2.2 downloads: ${name}`);
      }
    }
  }

  for (const [pinKey, pin] of Object.entries(PIN_M3.showvoc)) {
    const [proj, fileName] = pinKey.split("|");
    const files = observed.showvoc[proj];
    const ts = files?.[fileName];
    if (ts == null) {
      report.ok = false;
      report.failures.push(`M3: pinned ShowVoc file missing: ${fileName}`);
      continue;
    }
    if (Number(ts) !== pin.ts) {
      const getUrl = `${SHOWVOC_DL}/getFile?ctx_project=${encodeURIComponent(PROJECTS[proj])}&fileName=${encodeURIComponent(fileName)}`;
      const res = await fetch(getUrl, fetchOpts());
      if (!res.ok) throw new Error(`ShowVoc getFile ${fileName} HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      const hash = createHash("sha256").update(buf).digest("hex");
      const text = buf.toString("utf8").replace(/^\uFEFF/, "");
      const lines = text.split(/\r?\n/).filter((l) => l.length);
      const rows = Math.max(0, lines.length - 1);
      if (hash !== pin.sha256 || rows !== pin.rows) {
        report.ok = false;
        report.failures.push(
          `M3: ${fileName} changed (ts ${ts}, sha ${hash}, rows ${rows}); pin sha ${pin.sha256} rows ${pin.rows}`,
        );
      } else {
        report.warnings.push(
          `M3: ${fileName} timestamp ${ts} !== pin ${pin.ts} but SHA-256 and row count still match.`,
        );
      }
    }
  }

  for (const [label, url, pinMember] of [
    ["nace21", "https://publications.europa.eu/resource/dataset/nace2.1", PIN_M3.cellarDatasets.nace21Member],
    ["cpa22", "https://publications.europa.eu/resource/dataset/cpa22", PIN_M3.cellarDatasets.cpa22Member],
  ]) {
    const res = await fetch(url, fetchOpts({ headers: { Accept: "application/rdf+xml", "User-Agent": UA } }));
    if (!res.ok) throw new Error(`CELLAR dataset ${label} HTTP ${res.status}`);
    const rdf = await res.text();
    observed.cellar[label] = { status: res.status, hasPinMember: rdf.includes(pinMember.split("/").pop()) };
    if (!rdf.includes("20261118-0")) {
      report.ok = false;
      report.failures.push(`M3: CELLAR ${label} dataset member is no longer 20261118-0`);
    }
  }
}

async function checkModule2(report) {
  const observed = { consolidations: {}, amendments: {}, corrigenda: {}, ioelv: {}, echa: {} };
  report.observed.module2 = observed;

  const [
    reachCons, cadCons, cmrdCons,
    ioelv91, ioelv00, ioelv06, ioelv09, ioelv17, ioelv19,
  ] = await Promise.all([
    latestConsolidation(PIN_M2.reach.consolidatedPrefix),
    latestConsolidation(PIN_M2.cad.consolidatedPrefix),
    latestConsolidation(PIN_M2.cmrd.consolidatedPrefix),
    latestConsolidation("01991L0322-"),
    latestConsolidation("02000L0039-"),
    latestConsolidation("02006L0015-"),
    latestConsolidation("02009L0161-"),
    latestConsolidation("02017L0164-"),
    latestConsolidation("02019L1831-"),
  ]);
  const consolidations = {
    reach: reachCons,
    cad: cadCons,
    cmrd: cmrdCons,
    ioelv: {
      "31991L0322": ioelv91,
      "32000L0039": ioelv00,
      "32006L0015": ioelv06,
      "32009L0161": ioelv09,
      "32017L0164": ioelv17,
      "32019L1831": ioelv19,
    },
  };
  observed.consolidations = consolidations;

  if (consolidations.reach !== PIN_M2.reach.latestConsolidation) {
    report.ok = false;
    report.failures.push(
      `M2: REACH consolidation ${consolidations.reach} !== ${PIN_M2.reach.latestConsolidation}`,
    );
  }
  if (consolidations.cad !== PIN_M2.cad.latestConsolidation) {
    report.ok = false;
    report.failures.push(
      `M2: CAD consolidation ${consolidations.cad} !== ${PIN_M2.cad.latestConsolidation}`,
    );
  }
  if (consolidations.cmrd !== PIN_M2.cmrd.latestConsolidation) {
    report.ok = false;
    report.failures.push(
      `M2: CMRD consolidation ${consolidations.cmrd} !== ${PIN_M2.cmrd.latestConsolidation}`,
    );
  }

  for (const [base, pin] of Object.entries(PIN_M2.cad.ioelvConsolidations)) {
    const latest = consolidations.ioelv[base];
    if (pin && latest !== pin) {
      report.ok = false;
      report.failures.push(`M2: IOELV ${base} consolidation ${latest} !== ${pin}`);
    }
    if (!pin && latest) {
      report.ok = false;
      report.failures.push(`M2: IOELV ${base} now has consolidation ${latest} (pin was OJ act)`);
    }
  }

  const [reachAmend, cadAmend, cmrdAmend] = await Promise.all([
    relatedActs(PIN_M2.reach.base, "cdm:resource_legal_amends_resource_legal"),
    relatedActs(PIN_M2.cad.base, "cdm:resource_legal_amends_resource_legal"),
    relatedActs(PIN_M2.cmrd.base, "cdm:resource_legal_amends_resource_legal"),
  ]);
  observed.amendments = { reach: reachAmend, cad: cadAmend, cmrd: cmrdAmend };

  const afterPin = new Set(PIN_M2.reach.knownAmendmentsAfterConsolidation);
  const reachNew = reachAmend.filter((id) => !afterPin.has(id) && /^32026R(2|3)/.test(id));
  if (reachNew.length) {
    report.ok = false;
    report.failures.push(`M2: unpinned REACH 2026 amendments after consolidation: ${reachNew.join(", ")}`);
  }
  for (const id of PIN_M2.reach.knownAmendmentsAfterConsolidation) {
    if (!reachAmend.includes(id)) {
      report.ok = false;
      report.failures.push(`M2: pinned REACH post-consolidation amendment missing: ${id}`);
    }
  }

  pinCompare(report, "M2 CAD amendments", cadAmend, PIN_M2.cad.amendments);
  pinCompare(report, "M2 CMRD amendments", cmrdAmend, PIN_M2.cmrd.amendments);

  const ioelvBasedOn = await sparql(`
    SELECT DISTINCT ?celex ?title WHERE {
      ?x cdm:resource_legal_based_on_resource_legal ?t .
      ?t cdm:resource_legal_id_celex "31998L0024"^^xsd:string .
      ?x cdm:resource_legal_id_celex ?celex
      OPTIONAL { ?x cdm:resource_legal_title ?title }
    } LIMIT 300`);
  const ioelvCelex = [...new Set(ioelvBasedOn.map((r) => r.celex).filter((id) => /^3/.test(id)))].sort();
  observed.ioelv.basedOnCad = ioelvCelex;
  const ioelvKnown = new Set(PIN_M2.cad.ioelvDirectives);
  const titlesByCelex = new Map();
  for (const row of ioelvBasedOn) {
    if (!row.celex) continue;
    const blob = titlesByCelex.get(row.celex) || "";
    titlesByCelex.set(row.celex, `${blob} ${row.title || ""}`.toLowerCase());
  }
  const extraIoelv = ioelvCelex.filter((id) => {
    if (ioelvKnown.has(id) || !/^3\d{4}L/.test(id)) return false;
    return /indicative occupational exposure limit/.test(titlesByCelex.get(id) || "");
  });
  if (extraIoelv.length) {
    report.ok = false;
    report.failures.push(`M2: new IOELV directive based on CAD: ${extraIoelv.join(", ")}`);
  }

  const ioelvRel = await Promise.all(
    PIN_M2.cad.ioelvDirectives.flatMap((id) => [
      relatedActs(id, "cdm:resource_legal_amends_resource_legal").then((am) => [id, "amendments", am]),
      relatedActs(id, "cdm:resource_legal_corrects_resource_legal").then((corr) => [id, "corrigenda", corr]),
    ]),
  );
  for (const [id, kind, ids] of ioelvRel) {
    observed.ioelv[id] = observed.ioelv[id] || {};
    observed.ioelv[id][kind] = ids;
  }
  for (const id of PIN_M2.cad.ioelvDirectives) {
    pinCompare(report, `M2 IOELV ${id} amendments`, observed.ioelv[id]?.amendments ?? [], PIN_M2.cad.ioelvAmendments[id] ?? []);
    pinCompare(report, `M2 IOELV ${id} corrigenda`, observed.ioelv[id]?.corrigenda ?? [], PIN_M2.cad.ioelvCorrigenda[id] ?? []);
  }

  const corrTargets = [PIN_M2.reach.base, PIN_M2.cad.base, PIN_M2.cmrd.base, "32026L2450", "32024L0869"];
  const corrLists = await Promise.all(
    corrTargets.map(async (id) => [id, await relatedActs(id, "cdm:resource_legal_corrects_resource_legal")]),
  );
  for (const [id, corr] of corrLists) {
    observed.corrigenda[id] = corr;
    if (corr.length) {
      report.warnings.push(`M2: corrigenda of ${id}: ${corr.join(", ")}`);
    }
  }

  try {
    const exportUrl =
      "https://echa.europa.eu/candidate-list-table?p_p_id=disslists_WAR_disslistsportlet&p_p_lifecycle=2&p_p_state=normal&p_p_mode=view&p_p_resource_id=exportResults&p_p_cacheability=cacheLevelPage";
    const res = await fetch(exportUrl, {
      method: "POST",
      headers: {
        "User-Agent": UA,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "_disslists_WAR_disslistsportlet_exportType=csv&_disslists_WAR_disslistsportlet_exportColumns=name,ecNumber,casNumber,haz_detailed_concern,dte_inclusion,doc_cat_decision&_disslists_WAR_disslistsportlet_total=253",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const type = res.headers.get("content-type") || "";
    observed.echa = { status: res.status, contentType: type };
    if (res.status === 403 || res.status >= 500) {
      report.warnings.push(
        `ECHA_BLOCKED: Candidate List export HTTP ${res.status}; SVHC not re-checked live. Pinned snapshot ${PIN_M2.svhc.archivedEntryCount} entries, latest inclusion ${PIN_M2.svhc.latestInclusionDate}.`,
      );
    } else if (res.ok && /csv|spreadsheet|excel/i.test(type)) {
      const text = await res.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      const rows = Math.max(0, lines.length - 1);
      if (rows !== PIN_M2.svhc.archivedEntryCount) {
        report.ok = false;
        report.failures.push(`M2: live SVHC export rows ${rows} !== pin ${PIN_M2.svhc.archivedEntryCount}`);
      }
    } else {
      report.warnings.push(`ECHA_BLOCKED: unexpected Candidate List export HTTP ${res.status} ${type}`);
    }
  } catch (err) {
    report.warnings.push(`ECHA_BLOCKED: ${String(err)}`);
    observed.echa = { error: String(err) };
  }
}

function isEngLang(lang) {
  if (!lang) return false;
  const s = String(lang);
  return /(?:^|\/)ENG$/i.test(s) || s.toUpperCase() === "ENG";
}

function groupCelexLangs(rows) {
  const map = new Map();
  for (const row of rows) {
    if (!row.celex) continue;
    const langs = map.get(row.celex) || [];
    if (row.lang) langs.push(row.lang);
    map.set(row.celex, langs);
  }
  return map;
}

async function checkModule4(report) {
  const observed = {
    consolidations: [],
    amended_by: [],
    corrigenda: {},
    amending_act_corrigenda: {},
  };
  report.observed.module4 = observed;

  let consolidations;
  let amendedBy;
  let corrected;
  let amendingCorr;
  try {
    [consolidations, amendedBy, corrected, amendingCorr] = await Promise.all([
      sparqlRaw(M4_QUERIES.consolidations, { timeoutMs: M4_TIMEOUT_MS }),
      sparqlRaw(M4_QUERIES.amended_by, { timeoutMs: M4_TIMEOUT_MS }),
      sparqlRaw(M4_QUERIES.corrected_by_with_languages, { timeoutMs: M4_TIMEOUT_MS }),
      sparqlRaw(M4_QUERIES.amending_act_corrigenda, { timeoutMs: M4_TIMEOUT_MS }),
    ]);
  } catch (err) {
    throw new Error(`SOURCE_UNREACHABLE: Module 4 SPARQL failed: ${String(err)}`);
  }

  const consIds = [...new Set(consolidations.map((r) => r.celex).filter(Boolean))].sort();
  observed.consolidations = consIds;
  const newer = consIds.filter(
    (id) => /^02024R1689-\d{8}$/.test(id) && id > PIN_M4.latest_consolidation,
  );
  if (newer.length) {
    report.ok = false;
    report.failures.push(
      `M4: newer consolidation than ${PIN_M4.latest_consolidation}: ${newer.join(", ")}`,
    );
  }
  if (!consIds.includes(PIN_M4.latest_consolidation)) {
    report.ok = false;
    report.failures.push(`M4: pinned consolidation missing: ${PIN_M4.latest_consolidation}`);
  }

  const amendingIds = [...new Set(amendedBy.map((r) => r.celex).filter(Boolean))].sort();
  observed.amended_by = amendedBy.map((r) => ({ celex: r.celex, date: r.date ?? null }));
  const extraAmend = amendingIds.filter((id) => !PIN_M4.amending_acts.includes(id));
  if (extraAmend.length) {
    report.ok = false;
    report.failures.push(`M4: unpinned amending acts: ${extraAmend.join(", ")}`);
  }
  for (const id of PIN_M4.amending_acts) {
    if (!amendingIds.includes(id)) {
      report.ok = false;
      report.failures.push(`M4: pinned amending act missing: ${id}`);
    }
  }

  const corrMap = groupCelexLangs(corrected);
  observed.corrigenda = Object.fromEntries(
    [...corrMap.entries()].map(([celex, langs]) => [celex, [...new Set(langs)].sort()]),
  );
  for (const [celex, langs] of corrMap) {
    const known = PIN_M4.corrigenda.includes(celex);
    const english = langs.some(isEngLang);
    if (!known && english) {
      report.ok = false;
      report.failures.push(`M4: new English corrigendum of 32024R1689: ${celex}`);
    } else if (!known) {
      report.warnings.push(
        `M4 INFO: new non-English corrigendum of 32024R1689: ${celex} (${langs.join(", ") || "no lang"})`,
      );
    } else if (english && !PIN_M4.corrigenda_with_english_expression.includes(celex)) {
      report.ok = false;
      report.failures.push(`M4: corrigendum ${celex} now has an English expression`);
    }
  }

  const amCorrMap = groupCelexLangs(amendingCorr);
  observed.amending_act_corrigenda = Object.fromEntries(
    [...amCorrMap.entries()].map(([celex, langs]) => [celex, [...new Set(langs)].sort()]),
  );
  const knownAmCorr = new Set(PIN_M4.amending_act_corrigenda["32026R1744"] ?? []);
  for (const [celex, langs] of amCorrMap) {
    const english = langs.some(isEngLang);
    if (english) {
      report.ok = false;
      report.failures.push(`M4: 32026R1744 corrigendum with English expression: ${celex}`);
    } else if (!knownAmCorr.has(celex)) {
      report.warnings.push(
        `M4 INFO: new non-English corrigendum of 32026R1744: ${celex} (${langs.join(", ") || "no lang"})`,
      );
    }
  }
}

async function checkModule5(report) {
  const observed = {
    consolidations: [],
    consolidation_english: [],
    amended_by: [],
    corrigenda: {},
    amending_act_corrigenda: {},
    based_on_or_completes: [],
    proposes_to_amend: [],
  };
  report.observed.module5 = observed;

  let consolidations;
  let consolidationEnglish;
  let amendedBy;
  let corrected;
  let amendingCorr;
  let basedOnOrCompletes;
  let proposesToAmend;
  try {
    [
      consolidations,
      consolidationEnglish,
      amendedBy,
      corrected,
      amendingCorr,
      basedOnOrCompletes,
      proposesToAmend,
    ] = await Promise.all([
      sparqlRaw(M5_QUERIES.consolidations, { timeoutMs: M5_TIMEOUT_MS }),
      sparqlRaw(M5_QUERIES.consolidation_english, { timeoutMs: M5_TIMEOUT_MS }),
      sparqlRaw(M5_QUERIES.amended_by, { timeoutMs: M5_TIMEOUT_MS }),
      sparqlRaw(M5_QUERIES.corrected_by_with_languages, { timeoutMs: M5_TIMEOUT_MS }),
      sparqlRaw(M5_QUERIES.amending_act_corrigenda, { timeoutMs: M5_TIMEOUT_MS }),
      sparqlRaw(M5_QUERIES.based_on_or_completes, { timeoutMs: M5_TIMEOUT_MS }),
      sparqlRaw(M5_QUERIES.proposes_to_amend, { timeoutMs: M5_TIMEOUT_MS }),
    ]);
  } catch (err) {
    throw new Error(`SOURCE_UNREACHABLE: Module 5 SPARQL failed: ${String(err)}`);
  }

  const consIds = [...new Set(consolidations.map((r) => r.celex).filter(Boolean))].sort();
  observed.consolidations = consIds;
  const otherCons = consIds.filter(
    (id) => /^02024R2847-\d{8}$/.test(id) && id !== PIN_M5.latest_consolidation,
  );
  if (otherCons.length) {
    report.ok = false;
    report.failures.push(
      `M5: consolidations other than ${PIN_M5.latest_consolidation}: ${otherCons.join(", ")}`,
    );
  }
  if (!consIds.includes(PIN_M5.latest_consolidation)) {
    report.ok = false;
    report.failures.push(`M5: pinned consolidation missing: ${PIN_M5.latest_consolidation}`);
  }

  const engIds = [...new Set(consolidationEnglish.map((r) => r.celex).filter(Boolean))].sort();
  observed.consolidation_english = consolidationEnglish.map((r) => ({
    celex: r.celex,
    lang: r.lang ?? null,
  }));
  const pinnedHasEng = consolidationEnglish.some(
    (r) => r.celex === PIN_M5.latest_consolidation && isEngLang(r.lang),
  );
  if (!pinnedHasEng) {
    report.ok = false;
    report.failures.push(
      `M5: consolidation_english no longer returns ${PIN_M5.latest_consolidation} with ENG (${engIds.join(", ") || "none"})`,
    );
  }

  const amendingIds = [...new Set(amendedBy.map((r) => r.celex).filter(Boolean))].sort();
  observed.amended_by = amendedBy.map((r) => ({ celex: r.celex, date: r.date ?? null }));
  const extraAmend = amendingIds.filter((id) => !PIN_M5.amending_acts.includes(id));
  if (extraAmend.length) {
    report.ok = false;
    report.failures.push(`M5: unpinned amending acts: ${extraAmend.join(", ")}`);
  }

  const corrMap = groupCelexLangs(corrected);
  observed.corrigenda = Object.fromEntries(
    [...corrMap.entries()].map(([celex, langs]) => [celex, [...new Set(langs)].sort()]),
  );
  for (const [celex, langs] of corrMap) {
    const known = PIN_M5.corrigenda.includes(celex);
    const english = langs.some(isEngLang);
    if (!known && english) {
      report.ok = false;
      report.failures.push(`M5: new English corrigendum of 32024R2847: ${celex}`);
    } else if (!known) {
      report.warnings.push(
        `M5 INFO: new non-English corrigendum of 32024R2847: ${celex} (${langs.join(", ") || "no lang"})`,
      );
    }
  }

  const amCorrMap = groupCelexLangs(amendingCorr);
  observed.amending_act_corrigenda = Object.fromEntries(
    [...amCorrMap.entries()].map(([celex, langs]) => [celex, [...new Set(langs)].sort()]),
  );
  const knownAmCorr = new Set(PIN_M5.amending_act_corrigenda["32025R0327"] ?? []);
  for (const [celex, langs] of amCorrMap) {
    const english = langs.some(isEngLang);
    if (english) {
      report.ok = false;
      report.failures.push(`M5: 32025R0327 corrigendum with English expression: ${celex}`);
    } else if (!knownAmCorr.has(celex)) {
      report.warnings.push(
        `M5 INFO: new non-English corrigendum of 32025R0327: ${celex} (${langs.join(", ") || "no lang"})`,
      );
    }
  }

  const basedIds = [...new Set(basedOnOrCompletes.map((r) => r.celex).filter(Boolean))].sort();
  observed.based_on_or_completes = basedIds;
  const extraBased = basedIds.filter((id) => !PIN_M5.based_on_or_completes.includes(id));
  if (extraBased.length) {
    report.warnings.push(
      `M5 INFO: based_on_or_completes CELEX not in pin: ${extraBased.join(", ")}`,
    );
  }

  const proposeIds = [...new Set(proposesToAmend.map((r) => r.celex).filter(Boolean))].sort();
  observed.proposes_to_amend = proposeIds;
  const extraPropose = proposeIds.filter((id) => !PIN_M5.proposes_to_amend.includes(id));
  if (extraPropose.length) {
    report.warnings.push(`M5 INFO: proposes_to_amend CELEX not in pin: ${extraPropose.join(", ")}`);
  }
}

async function checkModule6(report) {
  const observed = {
    numbered_consolidations: [],
    pinned_identifiers: [],
    pinned_incorporates: [],
    consolidations_celex_literal: [],
    consolidation_english: [],
    amended_by: [],
    corrigenda: {},
    amending_act_corrigenda: {},
    based_on_or_completes: [],
    proposes_to_amend: [],
    pinned_sha256: null,
  };
  report.observed.module6 = observed;

  let versionsByUri;
  let pinnedIds;
  let pinnedIncorporates;
  let consolidations;
  let consolidationEnglish;
  let amendedBy;
  let corrected;
  let corr1781;
  let corr1561;
  let corr1738;
  let corr1770;
  let basedOnOrCompletes;
  let proposesToAmend;
  try {
    [
      versionsByUri,
      pinnedIds,
      pinnedIncorporates,
      consolidations,
      consolidationEnglish,
      amendedBy,
      corrected,
      corr1781,
      corr1561,
      corr1738,
      corr1770,
      basedOnOrCompletes,
      proposesToAmend,
    ] = await Promise.all([
      sparqlRaw(M6_QUERIES.consolidation_versions_by_base_uri, { timeoutMs: M6_TIMEOUT_MS }),
      sparqlRaw(M6_QUERIES.pinned_consolidation_identifiers_by_uri, { timeoutMs: M6_TIMEOUT_MS }),
      sparqlRaw(M6_QUERIES.pinned_consolidation_incorporates, { timeoutMs: M6_TIMEOUT_MS }),
      sparqlRaw(M6_QUERIES.consolidations, { timeoutMs: M6_TIMEOUT_MS }),
      sparqlRaw(M6_QUERIES.consolidation_english, { timeoutMs: M6_TIMEOUT_MS }),
      sparqlRaw(M6_QUERIES.amended_by, { timeoutMs: M6_TIMEOUT_MS }),
      sparqlRaw(M6_QUERIES.corrected_by_with_languages, { timeoutMs: M6_TIMEOUT_MS }),
      sparqlRaw(M6_QUERIES.amending_act_corrigenda_32024R1781, { timeoutMs: M6_TIMEOUT_MS }),
      sparqlRaw(M6_QUERIES.amending_act_corrigenda_32025R1561, { timeoutMs: M6_TIMEOUT_MS }),
      sparqlRaw(M6_QUERIES.amending_act_corrigenda_32026R1738, { timeoutMs: M6_TIMEOUT_MS }),
      sparqlRaw(M6_QUERIES.amending_act_corrigenda_32026R1770, { timeoutMs: M6_TIMEOUT_MS }),
      sparqlRaw(M6_QUERIES.based_on_or_completes, { timeoutMs: M6_TIMEOUT_MS }),
      sparqlRaw(M6_QUERIES.proposes_to_amend, { timeoutMs: M6_TIMEOUT_MS }),
    ]);
  } catch (err) {
    throw new Error(`SOURCE_UNREACHABLE: Module 6 SPARQL failed: ${String(err)}`);
  }

  const numbered = [...new Set(versionsByUri.map((r) => r.number).filter(Boolean))].sort();
  observed.numbered_consolidations = numbered;
  const extraNumbered = numbered.filter((id) => !PIN_M6.numbered_consolidations.includes(id));
  if (extraNumbered.length) {
    report.ok = false;
    report.failures.push(
      `M6: consolidation_versions_by_base_uri numbered consolidations not in pin: ${extraNumbered.join(", ")}`,
    );
  }
  for (const id of PIN_M6.numbered_consolidations) {
    if (!numbered.includes(id)) {
      report.ok = false;
      report.failures.push(`M6: pinned numbered consolidation missing from URI query: ${id}`);
    }
  }

  const idUris = pinnedIds.map((r) => r.o).filter(Boolean);
  observed.pinned_identifiers = idUris;
  if (!idUris.some((u) => String(u).includes("celex/02023R1542-20261111"))) {
    report.ok = false;
    report.failures.push(
      "M6: pinned_consolidation_identifiers_by_uri no longer returns celex/02023R1542-20261111",
    );
  }

  const incIds = [...new Set(pinnedIncorporates.map((r) => r.celex).filter(Boolean))].sort();
  observed.pinned_incorporates = incIds;

  const consIds = [...new Set(consolidations.map((r) => r.celex).filter(Boolean))].sort();
  observed.consolidations_celex_literal = consIds;
  const newer = consIds.filter(
    (id) => /^02023R1542-\d{8}$/.test(id) && id > PIN_M6.latest_consolidation,
  );
  if (newer.length) {
    report.ok = false;
    report.failures.push(
      `M6: CELEX-literal consolidations newer than ${PIN_M6.latest_consolidation}: ${newer.join(", ")}`,
    );
  }
  if (!consIds.includes(PIN_M6.latest_consolidation)) {
    report.warnings.push(
      "M6 INFO: CELEX-literal consolidations omitted 02023R1542-20261111 (known intermittent CELLAR quirk); URI query is authoritative.",
    );
  }

  const engIds = [...new Set(consolidationEnglish.map((r) => r.celex).filter(Boolean))].sort();
  observed.consolidation_english = engIds;
  if (!engIds.includes(PIN_M6.latest_consolidation)) {
    report.warnings.push(
      "M6 INFO: consolidation_english omitted 02023R1542-20261111 (known intermittent CELLAR quirk); URI query is authoritative.",
    );
  }

  const amendingIds = [...new Set(amendedBy.map((r) => r.celex).filter(Boolean))].sort();
  observed.amended_by = amendedBy.map((r) => ({ celex: r.celex, date: r.date ?? null }));
  const extraAmend = amendingIds.filter((id) => !PIN_M6.amending_acts.includes(id));
  if (extraAmend.length) {
    report.ok = false;
    report.failures.push(`M6: unpinned amending acts: ${extraAmend.join(", ")}`);
  }
  for (const id of PIN_M6.amending_acts) {
    if (!amendingIds.includes(id)) {
      report.ok = false;
      report.failures.push(`M6: pinned amending act missing: ${id}`);
    }
  }

  const corrMap = groupCelexLangs(corrected);
  observed.corrigenda = Object.fromEntries(
    [...corrMap.entries()].map(([celex, langs]) => [celex, [...new Set(langs)].sort()]),
  );
  for (const [celex, langs] of corrMap) {
    const known = PIN_M6.corrigenda.includes(celex);
    const english = langs.some(isEngLang);
    if (!known && english) {
      report.ok = false;
      report.failures.push(`M6: new English corrigendum of 32023R1542: ${celex}`);
    } else if (!known) {
      report.warnings.push(
        `M6 INFO: new non-English corrigendum of 32023R1542: ${celex} (${langs.join(", ") || "no lang"})`,
      );
    }
  }

  const amendingCorrRows = {
    "32024R1781": corr1781,
    "32025R1561": corr1561,
    "32026R1738": corr1738,
    "32026R1770": corr1770,
  };
  for (const [act, rows] of Object.entries(amendingCorrRows)) {
    const map = groupCelexLangs(rows);
    observed.amending_act_corrigenda[act] = Object.fromEntries(
      [...map.entries()].map(([celex, langs]) => [celex, [...new Set(langs)].sort()]),
    );
    const known = new Set(PIN_M6.amending_act_corrigenda[act] ?? []);
    const knownEng = new Set(PIN_M6.amending_act_corrigenda_with_english_expression[act] ?? []);
    for (const [celex, langs] of map) {
      const english = langs.some(isEngLang);
      if (english && !knownEng.has(celex)) {
        report.ok = false;
        report.failures.push(`M6: ${act} corrigendum with new English expression: ${celex}`);
      } else if (!known.has(celex) && !english) {
        report.warnings.push(
          `M6 INFO: new non-English corrigendum of ${act}: ${celex} (${langs.join(", ") || "no lang"})`,
        );
      }
    }
  }

  const basedIds = [...new Set(basedOnOrCompletes.map((r) => r.celex).filter(Boolean))].sort();
  observed.based_on_or_completes = basedIds;
  const extraBased = basedIds.filter((id) => !PIN_M6.based_on_or_completes.includes(id));
  if (extraBased.length) {
    report.warnings.push(
      `M6 INFO: based_on_or_completes CELEX not in pin: ${extraBased.join(", ")}`,
    );
  }

  const proposeIds = [...new Set(proposesToAmend.map((r) => r.celex).filter(Boolean))].sort();
  observed.proposes_to_amend = proposeIds;
  const extraPropose = proposeIds.filter((id) => !PIN_M6.proposes_to_amend.includes(id));
  if (extraPropose.length) {
    report.warnings.push(`M6 INFO: proposes_to_amend CELEX not in pin: ${extraPropose.join(", ")}`);
  }

  try {
    const res = await fetch(PIN_M6.cellar_celex_url, {
      headers: {
        Accept: "application/xhtml+xml",
        "Accept-Language": "eng",
        "User-Agent": UA,
      },
      signal: AbortSignal.timeout(M6_SHA_TIMEOUT_MS),
      redirect: "follow",
    });
    if (!res.ok) {
      throw new Error(`CELLAR CELEX HTTP ${res.status}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const hash = createHash("sha256").update(buf).digest("hex");
    observed.pinned_sha256 = hash;
    if (hash !== PIN_M6.pinned_sha256) {
      report.ok = false;
      report.failures.push(
        `M6: CELLAR CELEX 02023R1542-20261111 SHA-256 ${hash} !== pin ${PIN_M6.pinned_sha256}`,
      );
    }
  } catch (err) {
    throw new Error(`SOURCE_UNREACHABLE: Module 6 CELLAR XHTML SHA-256 failed: ${String(err)}`);
  }
}

function datePrefix(value) {
  return String(value || "").slice(0, 10);
}

async function checkModule7(report) {
  const observed = {
    base_metadata: null,
    ir_metadata: null,
    consolidations: [],
    consolidation_english: [],
    ir_consolidations: [],
    ir_consolidation_english: [],
    ir_consolidation_languages: [],
    amended_by: [],
    ir_amended_by: [],
    corrigenda: {},
    ir_corrigenda: {},
    based_on_or_completes: [],
    ir_based_on_or_completes: [],
    proposes_to_amend: [],
    ir_proposes_to_amend: [],
    pinned_identifiers: [],
    pinned_incorporates: [],
    consolidation_versions: [],
    pinned_sha256: null,
  };
  report.observed.module7 = observed;

  let baseMeta;
  let irMeta;
  let consolidations;
  let consolidationEnglish;
  let irConsolidations;
  let irConsolidationEnglish;
  let amendedBy;
  let irAmendedBy;
  let corrected;
  let irCorrected;
  let basedOnOrCompletes;
  let irBasedOn;
  let proposesToAmend;
  let irProposes;
  let pinnedIds;
  let pinnedIncorporates;
  let versionsByUri;
  let irLangs;
  try {
    [
      baseMeta,
      irMeta,
      consolidations,
      consolidationEnglish,
      irConsolidations,
      irConsolidationEnglish,
      amendedBy,
      irAmendedBy,
      corrected,
      irCorrected,
      basedOnOrCompletes,
      irBasedOn,
      proposesToAmend,
      irProposes,
      pinnedIds,
      pinnedIncorporates,
      versionsByUri,
      irLangs,
    ] = await Promise.all([
      sparqlRaw(M7_QUERIES.base_metadata_32022L2555, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.base_metadata_32024R2690, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.consolidations_32022L2555, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.consolidation_english_32022L2555, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.consolidations_32024R2690, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.consolidation_english_32024R2690, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.amended_by_32022L2555, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.amended_by_32024R2690, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.corrected_by_with_languages_32022L2555, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.corrected_by_with_languages_32024R2690, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.based_on_or_completes_32022L2555, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.based_on_or_completes_32024R2690, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.proposes_to_amend_32022L2555, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.proposes_to_amend_32024R2690, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.pinned_consolidation_identifiers_by_uri, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.pinned_consolidation_incorporates, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.consolidation_versions_by_base_uri_32022L2555, { timeoutMs: M7_TIMEOUT_MS }),
      sparqlRaw(M7_QUERIES.consolidation_languages_by_uri_02024R2690, { timeoutMs: M7_TIMEOUT_MS }),
    ]);
  } catch (err) {
    throw new Error(`SOURCE_UNREACHABLE: Module 7 SPARQL failed: ${String(err)}`);
  }

  const base = baseMeta[0] ?? {};
  observed.base_metadata = {
    celex: base.celex ?? null,
    date: datePrefix(base.date),
    eif: datePrefix(base.eif),
    eli: base.eli ?? null,
  };
  if (base.celex !== PIN_M7.base_celex) {
    report.ok = false;
    report.failures.push(`M7: 32022L2555 CELEX ${base.celex} !== ${PIN_M7.base_celex}`);
  }
  if (datePrefix(base.date) !== PIN_M7.document_date) {
    report.ok = false;
    report.failures.push(`M7: 32022L2555 document date ${datePrefix(base.date)} !== ${PIN_M7.document_date}`);
  }
  if (datePrefix(base.eif) !== PIN_M7.entry_into_force) {
    report.ok = false;
    report.failures.push(`M7: 32022L2555 EIF ${datePrefix(base.eif)} !== ${PIN_M7.entry_into_force}`);
  }
  if (base.eli !== PIN_M7.eli) {
    report.ok = false;
    report.failures.push(`M7: 32022L2555 ELI ${base.eli} !== ${PIN_M7.eli}`);
  }

  const ir = irMeta[0] ?? {};
  observed.ir_metadata = {
    celex: ir.celex ?? null,
    date: datePrefix(ir.date),
    eif: datePrefix(ir.eif),
    eli: ir.eli ?? null,
  };
  if (ir.celex !== PIN_M7.ir_celex) {
    report.ok = false;
    report.failures.push(`M7: 32024R2690 CELEX ${ir.celex} !== ${PIN_M7.ir_celex}`);
  }
  if (datePrefix(ir.date) !== PIN_M7.ir_document_date) {
    report.ok = false;
    report.failures.push(`M7: 32024R2690 document date ${datePrefix(ir.date)} !== ${PIN_M7.ir_document_date}`);
  }
  if (datePrefix(ir.eif) !== PIN_M7.ir_entry_into_force) {
    report.ok = false;
    report.failures.push(`M7: 32024R2690 EIF ${datePrefix(ir.eif)} !== ${PIN_M7.ir_entry_into_force}`);
  }
  if (ir.eli !== PIN_M7.ir_eli) {
    report.ok = false;
    report.failures.push(`M7: 32024R2690 ELI ${ir.eli} !== ${PIN_M7.ir_eli}`);
  }

  const consUris = [...new Set(consolidations.map((r) => r.c).filter(Boolean))].sort();
  const consIds = [...new Set(consolidations.map((r) => r.celex).filter(Boolean))].sort();
  observed.consolidations = consolidations.map((r) => ({ cellar: r.c, celex: r.celex || null }));
  const extraConsUris = consUris.filter((u) => !PIN_M7.consolidation_cellar_uris.includes(u));
  if (extraConsUris.length) {
    report.ok = false;
    report.failures.push(`M7: consolidations of 32022L2555 not in pin: ${extraConsUris.join(", ")}`);
  }
  if (!consUris.includes(PIN_M7.pinned_cellar_uri)) {
    report.ok = false;
    report.failures.push("M7: pinned cellar URI missing from consolidations_32022L2555");
  }
  const newerCons = consIds.filter(
    (id) => /^02022L2555-\d{8}$/.test(id) && id > PIN_M7.latest_consolidation,
  );
  if (newerCons.length) {
    report.ok = false;
    report.failures.push(
      `M7: CELEX consolidations newer than ${PIN_M7.latest_consolidation}: ${newerCons.join(", ")}`,
    );
  }
  if (!consIds.includes(PIN_M7.latest_consolidation)) {
    report.warnings.push(
      "M7 INFO: CELEX-literal consolidations omitted 02022L2555-20221227 (known intermittent CELLAR quirk); URI query is authoritative.",
    );
  }

  const engIds = [...new Set(consolidationEnglish.map((r) => r.celex).filter(Boolean))].sort();
  observed.consolidation_english = engIds;
  if (!engIds.includes(PIN_M7.latest_consolidation)) {
    report.ok = false;
    report.failures.push("M7: consolidation_english_32022L2555 missing 02022L2555-20221227 ENG");
  }
  const extraEng = engIds.filter((id) => id !== PIN_M7.latest_consolidation);
  if (extraEng.length) {
    report.ok = false;
    report.failures.push(`M7: unexpected English consolidations of 32022L2555: ${extraEng.join(", ")}`);
  }

  const irConsUris = [...new Set(irConsolidations.map((r) => r.c).filter(Boolean))].sort();
  const irConsIds = [...new Set(irConsolidations.map((r) => r.celex).filter(Boolean))].sort();
  observed.ir_consolidations = irConsolidations.map((r) => ({ cellar: r.c, celex: r.celex || null }));
  if (!irConsUris.includes(PIN_M7.ir_consolidation_cellar_uri)) {
    report.ok = false;
    report.failures.push("M7: IR consolidation cellar URI missing from consolidations_32024R2690");
  }
  if (!irConsIds.includes(PIN_M7.ir_consolidation_celex)) {
    report.warnings.push(
      "M7 INFO: CELEX-literal consolidations omitted 02024R2690-20241018; URI query is authoritative.",
    );
  }
  const irNewer = irConsIds.filter(
    (id) => /^02024R2690-\d{8}$/.test(id) && id > PIN_M7.ir_consolidation_celex,
  );
  if (irNewer.length) {
    report.ok = false;
    report.failures.push(
      `M7: IR CELEX consolidations newer than ${PIN_M7.ir_consolidation_celex}: ${irNewer.join(", ")}`,
    );
  }

  const irEngIds = [...new Set(irConsolidationEnglish.map((r) => r.celex).filter(Boolean))].sort();
  observed.ir_consolidation_english = irEngIds;
  if (irEngIds.length) {
    report.ok = false;
    report.failures.push(
      `M7: unexpected English consolidation of 32024R2690: ${irEngIds.join(", ")}`,
    );
  }

  const irLangIds = [...new Set(irLangs.map((r) => r.lang).filter(Boolean))].sort();
  observed.ir_consolidation_languages = irLangIds;
  for (const lang of PIN_M7.ir_consolidation_languages) {
    if (!irLangIds.includes(lang)) {
      report.ok = false;
      report.failures.push(`M7: IR consolidation language missing: ${lang}`);
    }
  }
  if (irLangIds.some(isEngLang)) {
    report.ok = false;
    report.failures.push(`M7: IR consolidation unexpectedly has English: ${irLangIds.join(", ")}`);
  }

  const amendingIds = [...new Set(amendedBy.map((r) => r.celex).filter(Boolean))].sort();
  observed.amended_by = amendedBy.map((r) => ({ celex: r.celex, date: r.date ?? null }));
  if (amendingIds.length) {
    report.ok = false;
    report.failures.push(`M7: unpinned amending acts of 32022L2555: ${amendingIds.join(", ")}`);
  }

  const irAmendingIds = [...new Set(irAmendedBy.map((r) => r.celex).filter(Boolean))].sort();
  observed.ir_amended_by = irAmendedBy.map((r) => ({ celex: r.celex, date: r.date ?? null }));
  if (irAmendingIds.length) {
    report.ok = false;
    report.failures.push(`M7: unpinned amending acts of 32024R2690: ${irAmendingIds.join(", ")}`);
  }

  const corrMap = groupCelexLangs(corrected);
  observed.corrigenda = Object.fromEntries(
    [...corrMap.entries()].map(([celex, langs]) => [celex, [...new Set(langs)].sort()]),
  );
  for (const [celex, langs] of corrMap) {
    const known = PIN_M7.corrigenda.includes(celex);
    const english = langs.some(isEngLang);
    if (!known && english) {
      report.ok = false;
      report.failures.push(`M7: new English corrigendum of 32022L2555: ${celex}`);
    } else if (!known) {
      report.warnings.push(
        `M7 INFO: new non-English corrigendum of 32022L2555: ${celex} (${langs.join(", ") || "no lang"})`,
      );
    }
  }
  for (const id of PIN_M7.corrigenda_with_english) {
    const langs = corrMap.get(id) || [];
    if (!langs.some(isEngLang)) {
      report.ok = false;
      report.failures.push(`M7: pinned English corrigendum missing ENG expression: ${id}`);
    }
  }

  const irCorrMap = groupCelexLangs(irCorrected);
  observed.ir_corrigenda = Object.fromEntries(
    [...irCorrMap.entries()].map(([celex, langs]) => [celex, [...new Set(langs)].sort()]),
  );
  for (const [celex, langs] of irCorrMap) {
    const known = PIN_M7.ir_corrigenda.includes(celex);
    const english = langs.some(isEngLang);
    if (!known && english) {
      report.ok = false;
      report.failures.push(`M7: new English corrigendum of 32024R2690: ${celex}`);
    } else if (!known) {
      report.warnings.push(
        `M7 INFO: new non-English corrigendum of 32024R2690: ${celex} (${langs.join(", ") || "no lang"})`,
      );
    } else if (english) {
      report.ok = false;
      report.failures.push(`M7: 32024R2690 corrigendum unexpectedly has English: ${celex}`);
    }
  }

  const basedIds = [...new Set(basedOnOrCompletes.map((r) => r.celex).filter(Boolean))].sort();
  observed.based_on_or_completes = basedIds;
  const extraBased = basedIds.filter((id) => !PIN_M7.based_on_or_completes.includes(id));
  if (extraBased.length) {
    report.warnings.push(`M7 INFO: based_on_or_completes CELEX not in pin: ${extraBased.join(", ")}`);
  }
  if (!basedIds.includes(PIN_M7.ir_celex)) {
    report.ok = false;
    report.failures.push("M7: based_on_or_completes_32022L2555 missing implementing act 32024R2690");
  }

  const irBasedIds = [...new Set(irBasedOn.map((r) => r.celex).filter(Boolean))].sort();
  observed.ir_based_on_or_completes = irBasedIds;
  if (irBasedIds.length) {
    report.warnings.push(`M7 INFO: 32024R2690 based_on_or_completes: ${irBasedIds.join(", ")}`);
  }

  const proposeIds = [...new Set(proposesToAmend.map((r) => r.celex).filter(Boolean))].sort();
  observed.proposes_to_amend = proposeIds;
  const extraPropose = proposeIds.filter((id) => !PIN_M7.proposes_to_amend.includes(id));
  if (extraPropose.length) {
    report.warnings.push(`M7 INFO: proposes_to_amend CELEX not in pin: ${extraPropose.join(", ")}`);
  }

  const irProposeIds = [...new Set(irProposes.map((r) => r.celex).filter(Boolean))].sort();
  observed.ir_proposes_to_amend = irProposeIds;
  if (irProposeIds.length) {
    report.warnings.push(`M7 INFO: 32024R2690 proposes_to_amend: ${irProposeIds.join(", ")}`);
  }

  const idUris = pinnedIds.map((r) => r.o).filter(Boolean);
  observed.pinned_identifiers = idUris;
  if (!idUris.some((u) => String(u).includes("celex/02022L2555-20221227"))) {
    report.ok = false;
    report.failures.push(
      "M7: pinned_consolidation_identifiers_by_uri no longer returns celex/02022L2555-20221227",
    );
  }

  const incIds = [...new Set(pinnedIncorporates.map((r) => r.celex).filter(Boolean))].sort();
  observed.pinned_incorporates = incIds;
  for (const id of PIN_M7.incorporates) {
    if (!incIds.includes(id)) {
      report.ok = false;
      report.failures.push(`M7: pinned consolidation no longer incorporates ${id}`);
    }
  }
  const extraInc = incIds.filter((id) => !PIN_M7.incorporates.includes(id));
  if (extraInc.length) {
    report.ok = false;
    report.failures.push(`M7: pinned consolidation incorporates extra acts: ${extraInc.join(", ")}`);
  }

  const versionUris = [...new Set(versionsByUri.map((r) => r.c).filter(Boolean))];
  const docids = [...new Set(versionsByUri.map((r) => r.docid).filter(Boolean))].sort();
  observed.consolidation_versions = { uris: versionUris, docids };
  if (!versionUris.includes(PIN_M7.pinned_cellar_uri)) {
    report.ok = false;
    report.failures.push("M7: consolidation_versions_by_base_uri missing pinned cellar URI");
  }
  if (!docids.includes("celex:02022L2555-20221227")) {
    report.ok = false;
    report.failures.push("M7: consolidation_versions_by_base_uri missing celex:02022L2555-20221227");
  }
  const extraVersionUris = versionUris.filter((u) => !PIN_M7.consolidation_cellar_uris.includes(u));
  if (extraVersionUris.length) {
    report.ok = false;
    report.failures.push(
      `M7: consolidation_versions_by_base_uri extra cellar URIs: ${extraVersionUris.join(", ")}`,
    );
  } else {
    const extraKnown = versionUris.filter((u) => u !== PIN_M7.pinned_cellar_uri);
    if (extraKnown.length) {
      report.warnings.push(
        `M7 INFO: consolidation_versions_by_base_uri also lists ${extraKnown.length} other pinned consolidation works (URI query is authoritative for 02022L2555-20221227).`,
      );
    }
  }

  try {
    const res = await fetch(PIN_M7.cellar_celex_url, {
      headers: {
        Accept: "application/xhtml+xml",
        "Accept-Language": "eng",
        "User-Agent": UA,
      },
      signal: AbortSignal.timeout(M7_SHA_TIMEOUT_MS),
      redirect: "follow",
    });
    if (!res.ok) {
      throw new Error(`CELLAR CELEX HTTP ${res.status}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const hash = createHash("sha256").update(buf).digest("hex");
    observed.pinned_sha256 = hash;
    if (hash !== PIN_M7.pinned_sha256) {
      report.ok = false;
      report.failures.push(
        `M7: CELLAR CELEX 02022L2555-20221227 SHA-256 ${hash} !== pin ${PIN_M7.pinned_sha256}`,
      );
    }
  } catch (err) {
    throw new Error(`SOURCE_UNREACHABLE: Module 7 CELLAR XHTML SHA-256 failed: ${String(err)}`);
  }
}

async function checkModule8(report) {
  const observed = {
    base_metadata: null,
    consolidations: [],
    consolidation_english: [],
    versions: [],
    pinned_ids: [],
    incorporates: [],
    english_expression: [],
    amended_by: [],
    corrected: [],
    based_on: [],
    proposes: [],
    repeals: [],
    secondary: {},
    secondary_corrigenda: {},
    pinned_sha256: null,
  };

  let baseMeta;
  let consolidations;
  let consolidationEnglish;
  let versionsByUri;
  let pinnedIds;
  let pinnedIncorporates;
  let englishExpr;
  let amendedBy;
  let corrected;
  let basedOnOrCompletes;
  let proposesToAmend;
  let repeals;
  let meta0002;
  let meta0296;
  let meta1778;
  let meta1736;
  let meta2779;
  let corr0002;
  let corr0296;
  try {
    [
      baseMeta,
      consolidations,
      consolidationEnglish,
      versionsByUri,
      pinnedIds,
      pinnedIncorporates,
      englishExpr,
      amendedBy,
      corrected,
      basedOnOrCompletes,
      proposesToAmend,
      repeals,
      meta0002,
      meta0296,
      meta1778,
      meta1736,
      meta2779,
      corr0002,
      corr0296,
    ] = await Promise.all([
      sparqlRaw(M8_QUERIES.base_metadata_32024R1781, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.consolidations_32024R1781, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.consolidation_english_32024R1781, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.consolidation_versions_by_base_uri_32024R1781, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.pinned_consolidation_identifiers_by_uri, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.pinned_consolidation_incorporates, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.pinned_consolidation_english_expression, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.amended_by_32024R1781, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.corrected_by_with_languages_32024R1781, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.based_on_or_completes_32024R1781, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.proposes_to_amend_32024R1781, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.repeals_32024R1781, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.base_metadata_32026R0002, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.base_metadata_32026R0296, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.base_metadata_32026R1778, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.base_metadata_32026D1736, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.base_metadata_32024D2779, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.corrected_by_with_languages_32026R0002, { timeoutMs: M8_TIMEOUT_MS }),
      sparqlRaw(M8_QUERIES.corrected_by_with_languages_32026R0296, { timeoutMs: M8_TIMEOUT_MS }),
    ]);
  } catch (err) {
    throw new Error(`SOURCE_UNREACHABLE: Module 8 SPARQL failed: ${String(err)}`);
  }

  const base = baseMeta[0] || {};
  observed.base_metadata = base;
  if (base.celex !== PIN_M8.base_celex) {
    report.ok = false;
    report.failures.push(`M8: 32024R1781 CELEX ${base.celex} !== ${PIN_M8.base_celex}`);
  }
  if (datePrefix(base.date) !== PIN_M8.document_date) {
    report.ok = false;
    report.failures.push(`M8: 32024R1781 document date ${datePrefix(base.date)} !== ${PIN_M8.document_date}`);
  }
  if (datePrefix(base.eif) !== PIN_M8.entry_into_force) {
    report.ok = false;
    report.failures.push(`M8: 32024R1781 EIF ${datePrefix(base.eif)} !== ${PIN_M8.entry_into_force}`);
  }
  if (base.eli !== PIN_M8.eli) {
    report.ok = false;
    report.failures.push(`M8: 32024R1781 ELI ${base.eli} !== ${PIN_M8.eli}`);
  }

  const consUris = [...new Set(consolidations.map((r) => r.c).filter(Boolean))];
  const consIds = consolidations.map((r) => r.celex).filter(Boolean);
  observed.consolidations = consolidations;
  const extraConsUris = consUris.filter((u) => !PIN_M8.consolidation_cellar_uris.includes(u));
  const missingConsUris = PIN_M8.consolidation_cellar_uris.filter((u) => !consUris.includes(u));
  if (extraConsUris.length) {
    report.ok = false;
    report.failures.push(`M8: consolidations of 32024R1781 not in pin: ${extraConsUris.join(", ")}`);
  }
  if (missingConsUris.length) {
    report.ok = false;
    report.failures.push(`M8: pinned consolidation URIs missing: ${missingConsUris.join(", ")}`);
  }
  if (!consUris.includes(PIN_M8.pinned_cellar_uri)) {
    report.ok = false;
    report.failures.push("M8: pinned cellar URI missing from consolidations_32024R1781");
  }
  const newerCons = consIds.filter(
    (id) => /^02024R1781-\d{8}$/.test(id) && id > PIN_M8.latest_consolidation,
  );
  if (newerCons.length) {
    report.ok = false;
    report.failures.push(
      `M8: CELEX consolidations newer than ${PIN_M8.latest_consolidation}: ${newerCons.join(", ")}`,
    );
  }
  if (!consIds.includes(PIN_M8.latest_consolidation)) {
    report.ok = false;
    report.failures.push(`M8: consolidations missing ${PIN_M8.latest_consolidation}`);
  }

  const engIds = consolidationEnglish.map((r) => r.celex).filter(Boolean);
  observed.consolidation_english = consolidationEnglish;
  if (!engIds.includes(PIN_M8.latest_consolidation)) {
    report.ok = false;
    report.failures.push("M8: consolidation_english_32024R1781 missing 02024R1781-20240628 ENG");
  }
  const extraEng = engIds.filter((id) => id !== PIN_M8.latest_consolidation);
  if (extraEng.length) {
    report.ok = false;
    report.failures.push(`M8: unexpected English consolidations of 32024R1781: ${extraEng.join(", ")}`);
  }

  observed.versions = versionsByUri;
  const versionUris = [...new Set(versionsByUri.map((r) => r.c).filter(Boolean))];
  if (!versionUris.includes(PIN_M8.pinned_cellar_uri)) {
    report.ok = false;
    report.failures.push("M8: consolidation_versions_by_base_uri missing pinned cellar URI");
  }
  const extraVersionUris = versionUris.filter((u) => !PIN_M8.consolidation_cellar_uris.includes(u));
  if (extraVersionUris.length) {
    report.ok = false;
    report.failures.push(`M8: extra consolidation version URIs: ${extraVersionUris.join(", ")}`);
  }

  observed.pinned_ids = pinnedIds.map((r) => r.o);
  for (const id of [
    "http://publications.europa.eu/resource/celex/02024R1781-20240628",
    "http://publications.europa.eu/resource/eli/reg/2024/1781/2024-06-28",
  ]) {
    if (!observed.pinned_ids.includes(id)) {
      report.ok = false;
      report.failures.push(`M8: pinned identifiers missing ${id}`);
    }
  }

  const incIds = pinnedIncorporates.map((r) => r.celex).filter(Boolean);
  observed.incorporates = incIds;
  for (const id of PIN_M8.incorporates) {
    if (!incIds.includes(id)) {
      report.ok = false;
      report.failures.push(`M8: pinned consolidation does not incorporate ${id}`);
    }
  }
  const extraInc = incIds.filter((id) => !PIN_M8.incorporates.includes(id));
  if (extraInc.length) {
    report.ok = false;
    report.failures.push(`M8: pinned consolidation incorporates extra: ${extraInc.join(", ")}`);
  }

  observed.english_expression = englishExpr.map((r) => r.lang);
  if (!observed.english_expression.includes("ENG")) {
    report.ok = false;
    report.failures.push("M8: pinned consolidation missing ENG expression");
  }

  const amendingIds = amendedBy.map((r) => r.celex).filter(Boolean);
  observed.amended_by = amendingIds;
  if (amendingIds.length) {
    report.ok = false;
    report.failures.push(`M8: unpinned amending acts of 32024R1781: ${amendingIds.join(", ")}`);
  }

  const corrByCelex = new Map();
  for (const row of corrected) {
    const celex = row.celex;
    if (!celex) continue;
    if (!corrByCelex.has(celex)) corrByCelex.set(celex, new Set());
    if (row.lang) corrByCelex.get(celex).add(row.lang);
  }
  observed.corrected = [...corrByCelex.entries()].map(([celex, langs]) => ({
    celex,
    langs: [...langs].sort(),
  }));
  for (const [celex, langs] of corrByCelex) {
    const known = PIN_M8.corrigenda.includes(celex);
    const hasEng = langs.has("ENG");
    if (!known && hasEng) {
      report.ok = false;
      report.failures.push(`M8: new English corrigendum of 32024R1781: ${celex}`);
    } else if (!known) {
      report.warnings.push(
        `M8 INFO: new non-English corrigendum of 32024R1781: ${celex} (${[...langs].join(", ") || "no lang"})`,
      );
    }
  }
  for (const id of PIN_M8.corrigenda_with_english) {
    if (!corrByCelex.has(id) || !corrByCelex.get(id).has("ENG")) {
      report.ok = false;
      report.failures.push(`M8: expected English corrigendum missing: ${id}`);
    }
  }

  const basedIds = [...new Set(basedOnOrCompletes.map((r) => r.celex).filter(Boolean))];
  observed.based_on = basedOnOrCompletes;
  const extraBased = basedIds.filter((id) => !PIN_M8.based_on_or_completes.includes(id));
  const missingBased = PIN_M8.based_on_or_completes.filter((id) => !basedIds.includes(id));
  if (extraBased.length) {
    report.ok = false;
    report.failures.push(`M8: extra based_on/completes of 32024R1781: ${extraBased.join(", ")}`);
  }
  if (missingBased.length) {
    report.ok = false;
    report.failures.push(`M8: missing based_on/completes of 32024R1781: ${missingBased.join(", ")}`);
  }

  const proposeIds = proposesToAmend.map((r) => r.celex).filter(Boolean);
  observed.proposes = proposeIds;
  const extraPropose = proposeIds.filter((id) => !PIN_M8.proposes_to_amend.includes(id));
  const missingPropose = PIN_M8.proposes_to_amend.filter((id) => !proposeIds.includes(id));
  if (extraPropose.length) {
    report.ok = false;
    report.failures.push(`M8: extra proposals to amend 32024R1781: ${extraPropose.join(", ")}`);
  }
  if (missingPropose.length) {
    report.ok = false;
    report.failures.push(`M8: missing proposals to amend 32024R1781: ${missingPropose.join(", ")}`);
  }

  const repealIds = repeals.map((r) => r.celex).filter(Boolean);
  observed.repeals = repealIds;
  if (!repealIds.includes("32009L0125")) {
    report.ok = false;
    report.failures.push("M8: repeals_32024R1781 missing 32009L0125");
  }
  const extraRepeals = repealIds.filter((id) => !PIN_M8.repeals.includes(id));
  if (extraRepeals.length) {
    report.ok = false;
    report.failures.push(`M8: extra repeals of 32024R1781: ${extraRepeals.join(", ")}`);
  }

  function checkSecondaryMeta(celex, rows) {
    const pin = PIN_M8.secondary[celex];
    observed.secondary[celex] = rows;
    if (!rows.length) {
      report.ok = false;
      report.failures.push(`M8: missing base metadata for ${celex}`);
      return;
    }
    const dates = [...new Set(rows.map((r) => datePrefix(r.date)))];
    const eifs = [...new Set(rows.map((r) => datePrefix(r.eif)))];
    const elis = [...new Set(rows.map((r) => r.eli).filter(Boolean))];
    if (!dates.includes(pin.document_date)) {
      report.ok = false;
      report.failures.push(`M8: ${celex} document date ${dates.join(",")} !== ${pin.document_date}`);
    }
    for (const eif of pin.eif) {
      if (!eifs.includes(eif)) {
        report.ok = false;
        report.failures.push(`M8: ${celex} missing EIF ${eif} (have ${eifs.join(",")})`);
      }
    }
    if (!elis.includes(pin.eli)) {
      report.ok = false;
      report.failures.push(`M8: ${celex} ELI ${elis.join(",")} !== ${pin.eli}`);
    }
  }
  checkSecondaryMeta("32026R0002", meta0002);
  checkSecondaryMeta("32026R0296", meta0296);
  checkSecondaryMeta("32026R1778", meta1778);
  checkSecondaryMeta("32026D1736", meta1736);
  checkSecondaryMeta("32024D2779", meta2779);

  function checkSecondaryCorr(celex, rows) {
    const pin = PIN_M8.secondary_corrigenda[celex] || [];
    observed.secondary_corrigenda[celex] = rows;
    const byCelex = new Map();
    for (const row of rows) {
      if (!row.celex) continue;
      if (!byCelex.has(row.celex)) byCelex.set(row.celex, new Set());
      if (row.lang) byCelex.get(row.celex).add(row.lang);
    }
    for (const expected of pin) {
      const langs = byCelex.get(expected.celex);
      if (!langs) {
        report.ok = false;
        report.failures.push(`M8: missing corrigendum ${expected.celex}`);
        continue;
      }
      for (const lang of expected.langs) {
        if (!langs.has(lang)) {
          report.ok = false;
          report.failures.push(`M8: ${expected.celex} missing language ${lang}`);
        }
      }
    }
    for (const [id, langs] of byCelex) {
      const known = pin.some((p) => p.celex === id);
      if (!known && langs.has("ENG")) {
        report.ok = false;
        report.failures.push(`M8: new English corrigendum of ${celex}: ${id}`);
      }
    }
  }
  checkSecondaryCorr("32026R0002", corr0002);
  checkSecondaryCorr("32026R0296", corr0296);

  try {
    const res = await fetch(PIN_M8.cellar_celex_url, {
      headers: {
        Accept: "application/xhtml+xml",
        "Accept-Language": "eng",
        "User-Agent": UA,
      },
      signal: AbortSignal.timeout(M8_SHA_TIMEOUT_MS),
      redirect: "follow",
    });
    if (!res.ok) {
      throw new Error(`CELLAR CELEX HTTP ${res.status}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const hash = createHash("sha256").update(buf).digest("hex");
    observed.pinned_sha256 = hash;
    if (hash !== PIN_M8.pinned_sha256) {
      report.ok = false;
      report.failures.push(
        `M8: CELLAR CELEX 02024R1781-20240628 SHA-256 ${hash} !== pin ${PIN_M8.pinned_sha256}`,
      );
    }
  } catch (err) {
    throw new Error(`SOURCE_UNREACHABLE: Module 8 CELLAR XHTML SHA-256 failed: ${String(err)}`);
  }

  report.observed.module8 = observed;
}

function m9NormalizeCell(value) {
  const s = String(value ?? "");
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  return s;
}

function m9RowKey(cells) {
  return cells.map(m9NormalizeCell).join("\t");
}

async function checkModule9(report) {
  const observed = {};
  const names = Object.keys(M9_PINS);
  let rowsByName;
  try {
    const results = await Promise.all(
      names.map((name) => sparqlRaw(M9_PINS[name].sparql, { timeoutMs: M9_TIMEOUT_MS })),
    );
    rowsByName = Object.fromEntries(names.map((name, i) => [name, results[i]]));
  } catch (err) {
    throw new Error(`SOURCE_UNREACHABLE: Module 9 SPARQL failed: ${String(err)}`);
  }

  for (const name of names) {
    const pin = M9_PINS[name];
    const rows = rowsByName[name] || [];
    observed[name] = rows;
    const expectedKeys = new Set((pin.expected_rows || []).map((r) => m9RowKey(r)));
    const observedKeys = new Set(
      rows.map((row) => m9RowKey((pin.columns || []).map((col) => row[col] ?? ""))),
    );
    const extra = [...observedKeys].filter((k) => !expectedKeys.has(k));
    const missing = [...expectedKeys].filter((k) => !observedKeys.has(k));
    if (pin.expected_row_count !== undefined && observedKeys.size !== pin.expected_row_count) {
      report.ok = false;
      report.failures.push(
        `M9: ${name} row count ${observedKeys.size} !== ${pin.expected_row_count}`,
      );
    }
    if (extra.length) {
      report.ok = false;
      report.failures.push(`M9: ${name} extra rows: ${extra.slice(0, 8).join(" | ")}`);
    }
    if (missing.length) {
      report.ok = false;
      report.failures.push(`M9: ${name} missing rows: ${missing.slice(0, 8).join(" | ")}`);
    }
  }

  const engPpwr = rowsByName.consolidation_english_32025R0040 || [];
  if (engPpwr.length) {
    report.ok = false;
    report.failures.push(
      `M9: consolidation_english_32025R0040 expected 0 English consolidations, got ${engPpwr.length}`,
    );
  }
  const amendedPpwr = rowsByName.amended_by_32025R0040 || [];
  if (amendedPpwr.length) {
    report.ok = false;
    report.failures.push(
      `M9: amended_by_32025R0040 expected 0 amending acts, got ${amendedPpwr.map((r) => r.celex).join(", ")}`,
    );
  }
  const consIds = (rowsByName.consolidations_32011L0065 || []).map((r) => r.celex).filter(Boolean);
  if (!consIds.includes(PIN_M9.pinned_consolidation)) {
    report.ok = false;
    report.failures.push(`M9: consolidations_32011L0065 missing ${PIN_M9.pinned_consolidation}`);
  }
  if (!consIds.includes(PIN_M9.future_consolidation)) {
    report.ok = false;
    report.failures.push(
      `M9: consolidations_32011L0065 missing future ${PIN_M9.future_consolidation}`,
    );
  }
  const suspending = (rowsByName.suspending_acts_by_base_uri_32025R0040 || []).map((r) => r.a);
  if (!suspending.includes(PIN_M9.suspending_cellar_uri)) {
    report.ok = false;
    report.failures.push(
      `M9: suspending_acts_by_base_uri_32025R0040 missing ${PIN_M9.suspending_cellar_uri}`,
    );
  }
  const amending = (rowsByName.amended_by_32011L0065 || []).map((r) => r.celex).filter(Boolean);
  if (!amending.includes(PIN_M9.m89)) {
    report.ok = false;
    report.failures.push(`M9: amended_by_32011L0065 missing M89 ${PIN_M9.m89}`);
  }

  report.observed.module9 = observed;
}

async function checkModule10(report) {
  const observed = {};
  const names = Object.keys(M10_PINS);
  let rowsByName;
  try {
    const results = await Promise.all(
      names.map((name) => sparqlRaw(M10_PINS[name].sparql, { timeoutMs: M10_TIMEOUT_MS })),
    );
    rowsByName = Object.fromEntries(names.map((name, i) => [name, results[i]]));
  } catch (err) {
    throw new Error(`SOURCE_UNREACHABLE: Module 10 SPARQL failed: ${String(err)}`);
  }

  for (const name of names) {
    const pin = M10_PINS[name];
    const rows = rowsByName[name] || [];
    observed[name] = rows;
    const expectedKeys = new Set((pin.expected_rows || []).map((r) => m9RowKey(r)));
    const observedKeys = new Set(
      rows.map((row) => m9RowKey((pin.columns || []).map((col) => row[col] ?? ""))),
    );
    const extra = [...observedKeys].filter((k) => !expectedKeys.has(k));
    const missing = [...expectedKeys].filter((k) => !observedKeys.has(k));
    if (pin.expected_row_count !== undefined && observedKeys.size !== pin.expected_row_count) {
      report.ok = false;
      report.failures.push(
        `M10: ${name} row count ${observedKeys.size} !== ${pin.expected_row_count}`,
      );
    }
    if (extra.length) {
      report.ok = false;
      report.failures.push(`M10: ${name} extra rows: ${extra.slice(0, 8).join(" | ")}`);
    }
    if (missing.length) {
      report.ok = false;
      report.failures.push(`M10: ${name} missing rows: ${missing.slice(0, 8).join(" | ")}`);
    }
  }

  report.warnings.push(
    "M10 INFO: consolidated_celex_incorporates_by_uri omitted (CELLAR intermittently returns only 32023R2854 instead of R(02)–R(07)); English-absence is pinned via consolidation_english_32023R2854 = 0.",
  );

  const engCons = rowsByName.consolidation_english_32023R2854 || [];
  if (engCons.length) {
    report.ok = false;
    report.failures.push(
      `M10: consolidation_english_32023R2854 expected 0 English consolidations, got ${engCons.length}`,
    );
  }
  const amended = rowsByName.amended_by_32023R2854 || [];
  if (amended.length) {
    report.ok = false;
    report.failures.push(
      `M10: amended_by_32023R2854 expected 0 amending acts, got ${amended.map((r) => r.celex).join(", ")}`,
    );
  }
  const basedOn = (rowsByName.based_on_or_completes_32023R2854 || []).map((r) => r.celex);
  if (!basedOn.includes(PIN_M10.model_terms)) {
    report.ok = false;
    report.failures.push(`M10: based_on_or_completes_32023R2854 missing ${PIN_M10.model_terms}`);
  }
  if (!basedOn.includes(PIN_M10.vehicle_guidance)) {
    report.ok = false;
    report.failures.push(
      `M10: based_on_or_completes_32023R2854 missing ${PIN_M10.vehicle_guidance}`,
    );
  }
  const proposes = (rowsByName.proposes_to_amend_32023R2854 || []).map((r) => r.celex);
  if (!proposes.includes(PIN_M10.digital_omnibus_proposal)) {
    report.ok = false;
    report.failures.push(
      `M10: proposes_to_amend_32023R2854 missing ${PIN_M10.digital_omnibus_proposal}`,
    );
  }
  const amends = (rowsByName.amends_by_32023R2854 || []).map((r) => r.celex);
  for (const celex of PIN_M10.amends) {
    if (!amends.includes(celex)) {
      report.ok = false;
      report.failures.push(`M10: amends_by_32023R2854 missing ${celex}`);
    }
  }
  const langs = (rowsByName.corrected_by_with_languages_32023R2854 || []).map(
    (r) => `${r.celex}\t${r.lang}`,
  );
  if (!langs.includes(`${PIN_M10.english_corrigendum}\tENG`)) {
    report.ok = false;
    report.failures.push(
      `M10: corrected_by_with_languages_32023R2854 missing ${PIN_M10.english_corrigendum} ENG`,
    );
  }

  report.observed.module10 = observed;
}

function m11TodayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function m11Sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function parseRssFeed(xml) {
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const guids = [];
  const pubDates = [];
  for (const block of blocks) {
    const guid = (block.match(/<guid[^>]*>([^<]*)<\/guid>/i) || [])[1];
    const pub = (block.match(/<pubDate[^>]*>([^<]*)<\/pubDate>/i) || [])[1];
    if (guid) guids.push(guid.trim());
    if (pub) pubDates.push(pub.trim());
  }
  let newest = null;
  let newestTs = Number.NEGATIVE_INFINITY;
  for (const pub of pubDates) {
    const ts = Date.parse(pub);
    if (Number.isFinite(ts) && ts > newestTs) {
      newestTs = ts;
      newest = pub;
    }
  }
  if (!newest && pubDates.length) newest = pubDates[0];
  return { items: blocks.length, guids, newest };
}

function extractNandoApiKey(bundleJs) {
  const m = bundleJs.match(/defaultCSApiKeys\s*:\s*\{[^}]*nando\s*:\s*"([^"]+)"/);
  return m ? m[1] : null;
}

function parseJsonDoc(result) {
  const raw = result?.metadata?.jsonDoc?.[0];
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function isPublishedCurrent(doc, today) {
  const flag = doc.notificationIfLatestVersion;
  if (flag !== "Y" && flag !== "X") return false;
  const end = doc.notificationEndDate;
  if (!end) return true;
  return String(end).slice(0, 10) >= today;
}

function publishedSet(docs, today) {
  const current = docs.filter((d) => isPublishedCurrent(d, today));
  const groups = new Map();
  for (const d of current) {
    const key = `${d.organizationRefeCd}|${d.bodyTypeAbbr}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(d);
  }
  const published = [];
  for (const list of groups.values()) {
    const ys = list.filter((d) => d.notificationIfLatestVersion === "Y");
    const xs = list.filter((d) => d.notificationIfLatestVersion === "X");
    if (ys.length && xs.length) published.push(...ys);
    else published.push(...list);
  }
  published.sort((a, b) => {
    const idA = Number(a.notificationId);
    const idB = Number(b.notificationId);
    if (Number.isFinite(idA) && Number.isFinite(idB) && idA !== idB) return idA - idB;
    const idCmp = String(a.notificationId).localeCompare(String(b.notificationId), "en");
    if (idCmp) return idCmp;
    return String(a.csId).localeCompare(String(b.csId), "en");
  });
  return published;
}

function fingerprintPublished(published) {
  if (published.length === 0) return m11Sha256("\n");
  const lines = published.map((d) => `${d.notificationId}\t${d.csId}\n`).join("");
  return m11Sha256(lines);
}

async function smcsSearchPage(apiKey, legislationId, pageNumber) {
  const query = {
    bool: {
      must: [
        { term: { csType: "nando_notification" } },
        { term: { notificationLegislationId: legislationId } },
      ],
    },
  };
  const fd = new FormData();
  fd.append("text", "*");
  fd.append("pageNumber", String(pageNumber));
  fd.append("pageSize", "200");
  fd.append("apiKey", apiKey);
  fd.append("query", new Blob([JSON.stringify(query)], { type: "application/json" }));
  fd.append("sort", new Blob([JSON.stringify(M11_SORT)], { type: "application/json" }));
  const res = await fetch(M11_SEARCH_API, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "User-Agent": UA,
    },
    body: fd,
    signal: AbortSignal.timeout(M11_TIMEOUT_MS),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, json };
}

async function smcsFetchAll(apiKey, legislationId) {
  const first = await smcsSearchPage(apiKey, legislationId, 1);
  if (first.status !== 200 || !first.json) {
    throw new Error(
      `SOURCE_UNREACHABLE: M11 SMCS ${legislationId} HTTP ${first.status}`,
    );
  }
  const total = Number(first.json.totalResults ?? 0);
  const pages = [first];
  const docs = (first.json.results || []).map(parseJsonDoc).filter(Boolean);
  let page = 2;
  while (docs.length < total) {
    const next = await smcsSearchPage(apiKey, legislationId, page);
    if (next.status !== 200 || !next.json) {
      throw new Error(
        `SOURCE_UNREACHABLE: M11 SMCS ${legislationId} page ${page} HTTP ${next.status}`,
      );
    }
    pages.push(next);
    docs.push(...(next.json.results || []).map(parseJsonDoc).filter(Boolean));
    page += 1;
    if (page > 50) break;
  }
  const uniqueCs = new Set(docs.map((d) => d.csId));
  return {
    httpStatuses: pages.map((p) => p.status),
    pages: pages.length,
    totalResults: total,
    fetched: docs.length,
    uniqueCsId: uniqueCs.size,
    docs,
  };
}

async function checkModule11(report) {
  const observed = { rss: {}, json: {}, bundle: {} };
  const today = m11TodayUtc();

  for (const pin of PIN_M11.rss_checks) {
    const res = await fetch(pin.url, {
      headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml, text/xml" },
      signal: AbortSignal.timeout(M11_TIMEOUT_MS),
    });
    const buf = Buffer.from(await res.arrayBuffer());
    const xml = buf.toString("utf8");
    const ctype = res.headers.get("content-type") || "";
    const sha = m11Sha256(buf);
    const parsed = parseRssFeed(xml);
    observed.rss[pin.id] = {
      status: res.status,
      contentType: ctype,
      sha256: sha,
      items: parsed.items,
      newest_pubDate: parsed.newest,
      guids: parsed.guids,
    };
    if (res.status !== (pin.expected_http_status ?? 200)) {
      report.ok = false;
      report.failures.push(`M11: ${pin.id} HTTP ${res.status}`);
    }
    if (!/application\/rss\+xml/i.test(ctype)) {
      report.ok = false;
      report.failures.push(`M11: ${pin.id} content-type ${ctype}`);
    }
    if (sha !== pin.baseline_sha256) {
      report.ok = false;
      report.failures.push(`M11: ${pin.id} SHA-256 ${sha} !== ${pin.baseline_sha256}`);
    }
    if (parsed.items !== pin.baseline_items) {
      report.ok = false;
      report.failures.push(
        `M11: ${pin.id} item count ${parsed.items} !== ${pin.baseline_items}`,
      );
    }
    const expectedNewest = pin.baseline_newest_pubDate ?? null;
    if ((parsed.newest ?? null) !== expectedNewest) {
      report.ok = false;
      report.failures.push(
        `M11: ${pin.id} newest pubDate ${parsed.newest} !== ${expectedNewest}`,
      );
    }
    const expectedGuids = pin.baseline_guids || [];
    if (JSON.stringify(parsed.guids) !== JSON.stringify(expectedGuids)) {
      report.ok = false;
      report.failures.push(`M11: ${pin.id} guid list changed`);
    }
  }

  const bundleRes = await fetch(M11_BUNDLE_URL, {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(M11_TIMEOUT_MS),
  });
  if (!bundleRes.ok) {
    throw new Error(`SOURCE_UNREACHABLE: M11 SMCS bundle HTTP ${bundleRes.status}`);
  }
  const bundleBuf = Buffer.from(await bundleRes.arrayBuffer());
  const bundleSha = m11Sha256(bundleBuf);
  const bundleJs = bundleBuf.toString("utf8");
  observed.bundle = { status: bundleRes.status, sha256: bundleSha, url: M11_BUNDLE_URL };
  if (PIN_M11.bundle?.sha256 && bundleSha !== PIN_M11.bundle.sha256) {
    report.warnings.push(
      `M11: SMCS bundle SHA-256 ${bundleSha} !== pin ${PIN_M11.bundle.sha256} (key still read at runtime)`,
    );
  }
  const apiKey = extractNandoApiKey(bundleJs);
  if (!apiKey) {
    report.ok = false;
    report.failures.push(
      "M11: could not read defaultCSApiKeys.nando from SMCS bundle; RSS checks still apply",
    );
    report.observed.module11 = observed;
    return;
  }

  for (const pin of PIN_M11.json_checks) {
    const live = await smcsFetchAll(apiKey, pin.legislation_id);
    const published = publishedSet(live.docs, today);
    const byType = {};
    for (const d of published) {
      const t = d.bodyTypeAbbr || "unknown";
      byType[t] = (byType[t] || 0) + 1;
    }
    const fp = fingerprintPublished(published);
    observed.json[pin.id] = {
      httpStatuses: live.httpStatuses,
      pages: live.pages,
      totalResults: live.totalResults,
      fetched: live.fetched,
      uniqueCsId: live.uniqueCsId,
      published: published.length,
      byType,
      fingerprint: fp,
    };
    if (live.fetched !== live.uniqueCsId || live.uniqueCsId !== live.totalResults) {
      report.ok = false;
      report.failures.push(
        `M11: ${pin.id} pagination fault fetched=${live.fetched} unique_csId=${live.uniqueCsId} totalResults=${live.totalResults}`,
      );
    }
    if (live.totalResults !== pin.baseline_total_notification_records) {
      report.ok = false;
      report.failures.push(
        `M11: ${pin.id} total records ${live.totalResults} !== ${pin.baseline_total_notification_records}`,
      );
    }
    if (published.length !== pin.baseline_published_count) {
      report.ok = false;
      report.failures.push(
        `M11: ${pin.id} published ${published.length} !== ${pin.baseline_published_count}`,
      );
    }
    const expectedTypes = pin.baseline_by_body_type || {};
    const typeKeys = new Set([...Object.keys(expectedTypes), ...Object.keys(byType)]);
    for (const t of typeKeys) {
      if ((byType[t] || 0) !== (expectedTypes[t] || 0)) {
        report.ok = false;
        report.failures.push(
          `M11: ${pin.id} body type ${t} ${byType[t] || 0} !== ${expectedTypes[t] || 0}`,
        );
      }
    }
    if (fp !== pin.baseline_fingerprint_sha256) {
      report.ok = false;
      report.failures.push(
        `M11: ${pin.id} fingerprint ${fp} !== ${pin.baseline_fingerprint_sha256}`,
      );
    }
    if (
      (pin.legislation_id === 168380 || pin.legislation_id === 167953) &&
      published.length > 0
    ) {
      report.ok = false;
      report.failures.push(
        `M11: ${pin.id} first-notification event: published_count ${published.length} > 0`,
      );
    }
    if (pin.baseline_published_count === 0 && fp !== M11_EMPTY_FP) {
      report.ok = false;
      report.failures.push(`M11: ${pin.id} empty-set fingerprint mismatch`);
    }
  }

  report.warnings.push(
    "M11 INFO: PDF_LIST is not hashed (Creation Date changes daily). RSS SHA-256 + SMCS published-set fingerprints are the change signals.",
  );
  report.observed.module11 = observed;
}

async function main() {
  const report = {
    checkedAt: new Date().toISOString(),
    endpoint: SPARQL,
    pin: { module1: PIN_M1, module2: PIN_M2, module3: PIN_M3, module4: PIN_M4, module5: PIN_M5, module6: PIN_M6, module7: PIN_M7, module8: PIN_M8, module9: PIN_M9, module10: PIN_M10, module11: { rss: PIN_M11.rss_checks.map((c) => c.id), json: PIN_M11.json_checks.map((c) => c.id) } },
    observed: {},
    ok: true,
    warnings: [],
    failures: [],
  };

  try {
    process.stderr.write("check-sources: module 1…\n");
    await checkModule1(report);
    process.stderr.write("check-sources: module 2…\n");
    await checkModule2(report);
    process.stderr.write("check-sources: module 3…\n");
    await checkModule3(report);
    process.stderr.write("check-sources: module 4…\n");
    await checkModule4(report);
    process.stderr.write("check-sources: module 5…\n");
    await checkModule5(report);
    process.stderr.write("check-sources: module 6…\n");
    await checkModule6(report);
    process.stderr.write("check-sources: module 7…\n");
    await checkModule7(report);
    process.stderr.write("check-sources: module 8…\n");
    await checkModule8(report);
    process.stderr.write("check-sources: module 9…\n");
    await checkModule9(report);
    process.stderr.write("check-sources: module 10…\n");
    await checkModule10(report);
    process.stderr.write("check-sources: module 11…\n");
    await checkModule11(report);
    process.stderr.write("check-sources: done\n");
  } catch (err) {
    const msg = String(err);
    report.failures.push(msg);
    console.error(JSON.stringify(report, null, 2));
    process.exit(1);
  }

  const out = JSON.stringify(report, null, 2);
  if (report.failures.length) {
    console.error(out);
    process.exit(2);
  }
  console.log(out);
}

main();
