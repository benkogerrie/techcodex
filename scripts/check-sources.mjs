#!/usr/bin/env node
/**
 * Compare pinned EUR-Lex / CELLAR / ShowVoc metadata against live sources.
 *
 * Exit 0 if pins still match.
 * Exit 2 if a source changed (new consolidation, amending act, ShowVoc file, …).
 * Exit 1 on network / parse failure.
 *
 * Module 1: Regulation (EU) 2023/1230.
 * Module 3: NACE Rev. 2.1 / CPA 2.2 / CN / ShowVoc TSVs (§4 of the Module 3 spec).
 */
import { createHash } from "node:crypto";

const SPARQL = "https://publications.europa.eu/webapi/rdf/sparql";
const PREFIX = `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
`;
const UA = "TechCodex-source-check/0.1 (+https://techcodex.org)";
const TIMEOUT_MS = 20000;
const SPARQL_RETRIES = 4;
const SHOWVOC_DL =
  "https://showvoc.op.europa.eu/semanticturkey/it.uniroma2.art.semanticturkey/st-core-services/Download";

const PIN_M1 = {
  celexBase: "32023R1230",
  consolidatedCelex: "02023R1230-20260727",
  amendments: ["32024R2748", "32026R1744"],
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

function fetchOpts(extra = {}) {
  return {
    headers: { "User-Agent": UA, ...extra.headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sparql(query, { retries = SPARQL_RETRIES, timeoutMs = TIMEOUT_MS } = {}) {
  const url = new URL(SPARQL);
  url.searchParams.set("query", PREFIX + query);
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
      if (!/timeout|abort/i.test(msg) || attempt === retries) throw err;
      await sleep(1000 * attempt);
    }
  }
  throw lastErr;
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

async function main() {
  const report = {
    checkedAt: new Date().toISOString(),
    endpoint: SPARQL,
    pin: { module1: PIN_M1, module3: PIN_M3 },
    observed: {},
    ok: true,
    warnings: [],
    failures: [],
  };

  try {
    await checkModule1(report);
    await checkModule3(report);
  } catch (err) {
    report.failures.push(String(err));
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
