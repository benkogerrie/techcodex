import monitoring from "../../../data/rva/summary.json";
import type { ModuleDoc, SourceRef } from "../../lib/types";

// Only descriptors belong in the Worker. Keep snapshot imports in content.ts.
export function referenceModule(
  slug: string, title: string, summary: string, source: SourceRef,
  sections: [string, string, number, string, SourceRef?][],
): ModuleDoc {
  return {
    id: slug, slug, title, shortTitle: title, summary, status: "live",
    version: slug === "eu-nando-notified-bodies" ? "2026-12-30" : "2026-12-27",
    lastVerified: "2026-12-27",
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
  "523 notifications across six acts, including six additions under the Machinery Regulation checked on 28 and 30 December 2026. A body can appear under multiple acts.",
  { name: "SMCS public search API", url: "https://webgate.ec.europa.eu/es/search-api/rest/search" },
  [
    ["overview", "Legislation and coverage", 6, "Six acts plus a separate reference dataset for Directive 2006/42/EC in JSON. Published counts include notifications beyond status 1."],
    ["notified-bodies", "Notified bodies", 523, "Body numbers, names and CELEX references. JSON includes scope items, dates and the original identifiers, including missing numbers."],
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

const rva = { name: "RvA registration sitemap", url: "https://www.rva.nl/scopes-sitemap.xml" };

export const ea = referenceModule(
  "eu-accreditation-ea-rva", "European Accreditation Bodies (EA) & NL RvA Index",
  "National accreditation bodies, Dutch registrations and name-based links to NANDO. Search the separate Dutch RvA accreditation scopes module for annex records.",
  { name: "EA directory", url: "https://european-accreditation.org/ea-members/directory-of-ea-members-and-mla-signatories/" },
  [
    ["overview", "Coverage and limitations", 4, "Source boundaries. See JSON for registry access and verification notes."],
    ["ea-directory", "National accreditation bodies", 47, "45 directory cards have the MLA signatory label. The EA directory lists national bodies only."],
    ["rva-index", "NL RvA registrations", 819, "Listing state and discipline by registration number. Consult detail pages for current scope and status.", rva],
    ["nl-nando-rva-crosswalk", "NANDO and RvA name matches", 21, "22 Dutch notifications across 21 names. Match confidence describes name similarity and does not establish accreditation scope.", rva],
  ],
);

export const scopes = referenceModule(
  "nl-rva-scopes", "Dutch RvA accreditation scopes",
  "Search scope annexes by registration, activity, method or site. Results are leads for verification. Check the original annex for conditions, exclusions and struck text.",
  { name: "Raad voor Accreditatie (RvA)", url: "https://www.rva.nl/alle-geaccrediteerden/" },
  [
    ["changes", "Daily changes and status notices", monitoring.recent + monitoring.notices.length, `Checked ${monitoring.checkedAt}. Latest scan: ${monitoring.newEvents} new events. Current notices: ${monitoring.notices.length}. A new listing is not necessarily a new accreditation decision.`],
    ["overview", "Scope register", monitoring.withAnnex, "One entry per registration with an annex. Use the linked RvA pages to confirm current status. Module 13 is a historical snapshot."],
    ["method", "Coverage and interpretation", 4, "How to read extracted rows, page keywords, language editions, dates and comparison results."],
  ],
);
scopes.version = scopes.lastVerified = monitoring.date;

import de from "../../../data/dakks/summary.json";
export const dakks = referenceModule(
  "de-dakks-scopes", "German DAkkS accreditation scopes",
  "Search active DAkkS registrations worldwide by page keyword, organisation or registered location. Use an exact registration to check suspended or withdrawn records. Confirm scope and conditions in the original annex.",
  {name:"Deutsche Akkreditierungsstelle (DAkkS)",url:"https://www.dakks.de/de/akkreditierte-stellen-suche.html"},
  [
    ["changes","Daily changes and status notices",de.notices+de.recent,`Checked ${de.checkedAt}. Latest scan recorded ${de.newEvents} new events.`],
    ["overview","Coverage and sources",2,`${de.registrations} registrations, ${de.indexed} indexed PDF editions and ${de.pages} pages.`],
    ["method","How to read results",3,"Page evidence, registration status and limitations."],
  ],
);
dakks.version=dakks.lastVerified=de.checkedAt.slice(0,10);

export const referenceModules = [
  nando,
  dutch,
  ea,
  scopes,
  dakks,
];
