#!/usr/bin/env node
/**
 * Compare pinned EUR-Lex / CELLAR metadata for Regulation (EU) 2023/1230
 * against the Publications Office SPARQL endpoint.
 *
 * Exit 0 if the pinned consolidation and amending CELEX ids still match.
 * Exit 2 if CELLAR reports a newer consolidation or an additional amending act.
 * Exit 1 on network / parse failure.
 */

const PIN = {
  celexBase: "32023R1230",
  consolidatedCelex: "02023R1230-20260727",
  amendments: ["32024R2748", "32026R1744"],
};

const SPARQL = "https://publications.europa.eu/webapi/rdf/sparql";
const PREFIX = `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
`;

async function sparql(query) {
  const url = new URL(SPARQL);
  url.searchParams.set("query", PREFIX + query);
  const res = await fetch(url, {
    headers: {
      Accept: "application/sparql-results+json",
      "User-Agent": "TechCodex-source-check/0.1 (+https://techcodex.org)",
    },
  });
  if (!res.ok) throw new Error(`SPARQL HTTP ${res.status}`);
  const json = await res.json();
  return json.results.bindings.map((row) => {
    const out = {};
    for (const [k, v] of Object.entries(row)) out[k] = v.value;
    return out;
  });
}

function latestConsolidation(ids) {
  return ids
    .map((id) => id.value ?? id.celex ?? id)
    .filter((id) => String(id).startsWith("02023R1230-"))
    .sort()
    .at(-1);
}

async function main() {
  const report = {
    checkedAt: new Date().toISOString(),
    endpoint: SPARQL,
    pin: PIN,
    observed: {},
    ok: true,
    warnings: [],
    failures: [],
  };

  try {
    const consolidations = await sparql(`
      SELECT DISTINCT ?celex WHERE {
        ?work cdm:resource_legal_id_celex ?celex .
        FILTER(STRSTARTS(STR(?celex), "02023R1230-"))
      } ORDER BY DESC(?celex)`);
    const amendments = await sparql(`
      SELECT DISTINCT ?celex WHERE {
        ?amending cdm:resource_legal_amends_resource_legal ?work .
        ?work cdm:resource_legal_id_celex "32023R1230"^^xsd:string .
        ?amending cdm:resource_legal_id_celex ?celex .
      }`);
    const corrigenda = await sparql(`
      SELECT DISTINCT ?celex WHERE {
        ?c cdm:resource_legal_corrects_resource_legal ?work .
        ?work cdm:resource_legal_id_celex "32023R1230"^^xsd:string .
        ?c cdm:resource_legal_id_celex ?celex .
      }`);
    const force = await sparql(`
      SELECT ?inForce ?eif WHERE {
        ?work cdm:resource_legal_id_celex "32023R1230"^^xsd:string .
        OPTIONAL { ?work cdm:resource_legal_in-force ?inForce }
        OPTIONAL { ?work cdm:resource_legal_date_entry-into-force ?eif }
      }`);

    const celexIds = consolidations.map((r) => r.celex);
    const latest = latestConsolidation(celexIds);
    const amendingIds = amendments.map((r) => r.celex).sort();
    const corrigendaIds = corrigenda.map((r) => r.celex).sort();

    report.observed = {
      latestConsolidation: latest,
      consolidations: celexIds,
      amendments: amendingIds,
      corrigenda: corrigendaIds,
      inForce: force.some((r) => r.inForce === "true" || r.inForce === "1"),
      entryIntoForceDates: [...new Set(force.map((r) => r.eif).filter(Boolean))].sort(),
    };

    if (!latest) {
      report.failures.push("No consolidated CELEX id starting 02023R1230- returned.");
    } else if (latest !== PIN.consolidatedCelex) {
      report.ok = false;
      report.failures.push(
        `Latest CELLAR consolidation is ${latest}, pin is ${PIN.consolidatedCelex}. Update the dataset.`,
      );
    }

    const extraAmendments = amendingIds.filter((id) => !PIN.amendments.includes(id));
    const missingAmendments = PIN.amendments.filter((id) => !amendingIds.includes(id));
    if (extraAmendments.length) {
      report.ok = false;
      report.failures.push(`Unpinned amending acts: ${extraAmendments.join(", ")}`);
    }
    if (missingAmendments.length) {
      report.ok = false;
      report.failures.push(`Pinned amending acts missing from CELLAR: ${missingAmendments.join(", ")}`);
    }

    if (!report.observed.inForce) {
      report.warnings.push("CELLAR in-force flag was not true.");
    }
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
