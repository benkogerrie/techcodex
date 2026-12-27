import type { ModuleDoc, SourceRef } from "../../lib/types";

// Only descriptors belong in the Worker. Keep snapshot imports in content.ts.
export function referenceModule(
  slug: string, title: string, summary: string, source: SourceRef,
  sections: [string, string, number, string, SourceRef?][],
): ModuleDoc {
  return {
    id: slug, slug, title, shortTitle: title, summary, status: "live",
    version: "2026-12-27", lastVerified: "2026-12-27",
    officialCitation: source.name, officialSource: source,
    effectiveDate: null, publishedDate: null,
    sections: sections.map(([key, label, itemCount, description, ref]) => ({
      id: slug + "-" + key, slug: key, title: label, summary: description,
      source: ref ?? source, citations: [(ref ?? source).name], blocks: [], itemCount,
    })),
  };
}

export const nando = referenceModule(
  "eu-nando-notified-bodies", "EU NANDO Notified Bodies Index",
  "517 published notifications across six legislation searches. A body can appear under multiple acts.",
  { name: "SMCS public search API", url: "https://webgate.ec.europa.eu/es/search-api/rest/search" },
  [
    ["overview", "Legislation and coverage", 6, "Six acts plus a separate reference dataset for Directive 2006/42/EC in JSON. Published counts include notifications beyond status 1."],
    ["notified-bodies", "Notified bodies", 517, "Body numbers, names and CELEX references. JSON includes scope items, dates and the original identifiers, including missing numbers."],
    ["cross-references", "TechCodex cross-references", 6, "Links by legislation, with reconciliation notes and anomalies in JSON."],
  ],
);

export const dutch = referenceModule(
  "nl-bbl-bal-eu-crosswalk", "NL Bbl & Bal EU-Crosswalk",
  "Explicit CELEX links in Bbl and Bal (2026-12-18/0). This is neither a transposition table nor an exhaustive index of EU references.",
  { name: "BWB-XML · BWBR0041297 and BWBR0041330", url: "https://repository.officiele-overheidspublicaties.nl" },
  [
    ["overview", "Bbl and Bal", 2, "Pinned BWB instruments. Many references use Dutch short names without CELEX links. Both source URLs and the coverage audit are in JSON."],
    ["eu-crosswalk", "Explicit EU citations", 92, "16 Bbl and 76 Bal citations. Five malformed references retain the original value alongside the normalized CELEX."],
    ["celex-summary", "Distinct EU acts", 55, "Citation counts per instrument. The section JSON includes locations and TechCodex links."],
  ],
);

export const referenceModules = [
  nando,
  dutch,
];
