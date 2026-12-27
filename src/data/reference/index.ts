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

export const referenceModules = [
  nando,
];
