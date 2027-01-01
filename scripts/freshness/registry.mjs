// One entry per independently updated source. Adding a dataset without an entry
// here fails the tests, so no snapshot can age unnoticed.
import { candidateEvidence, nationalEvidence, inspectionEvidence } from "./independent.mjs";
import { LISTS } from "../progress/lists.mjs";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const read = p => JSON.parse(readFileSync(p, "utf8"));

const directory = read("specs/v0.5/module-13-ea-rva.json").ea_directory.bodies;
const routes = ["AT","BG","CY","EE","GR","LU","MT","PT","RO","SI"];
const food = { modules:["food", "eu-food-law"], snapshotAt:"2026-12-28", maxAgeHours:48 };
// published: a successful check replaces the snapshot. Otherwise a check only compares.
export const SOURCES = [
  { id: "nl-rva", covers: "Dutch accreditations (RvA)", country: "NL", modules: ["nl-rva-scopes"], feed: "data/rva/summary.json", maxAgeHours: 48, workflow: "rva-daily.yml", official: "https://www.rva.nl/alle-geaccrediteerden/" },
  { id: "de-dakks", covers: "German accreditations (DAkkS)", country: "DE", modules: ["de-dakks-scopes"], feed: "data/dakks/summary.json", maxAgeHours: 48, workflow: "dakks-daily.yml", official: "https://www.dakks.de/de/akkreditierte-stellen-suche.html" },
  ...[["SE", "Swedish accreditations (Swedac)", "changes.json", "https://www.swedac.se/"], ["HR", "Croatian accreditations (HAA)", "hr-changes.json", "https://akreditacija.hr/"],
    ["BE", "Belgian accreditations (BELAC)", "be-changes.json", "https://economie.fgov.be/"], ["LV", "Latvian accreditations (LATAK)", "lv-changes.json", "https://www.latak.gov.lv/lv/akreditetas-institucijas"]]
    .map(([country, covers, file, official]) => ({ id: country.toLowerCase() + "-register", covers, country, feed: "data/eu/" + file, maxAgeHours: 48, workflow: "eu-scopes.yml", official })),
  ...[["CZ", "Czech", true], ["DK", "Danish", true], ["FI", "Finnish", true], ["LT", "Lithuanian", true], ["SK", "Slovak", true],
    ["PL", "Polish", false], ["HU", "Hungarian", false], ["FR", "French", false], ["ES", "Spanish", false], ["IT", "Italian", false], ["IE", "Irish", false]]
    .map(([country, name, published]) => ({ id: country.toLowerCase() + "-register", covers: country === "PL" ? "PCA directory and three pinned method registrations" : name + " accreditation references", country, published,
      snapshot: "data/eu/official/" + country.toLowerCase() + ".json", maxAgeHours: country === "IE" ? 72 : 192 })),
  ...routes.map(country => {
    const body = directory.find(b => b.country_iso2 === country);
    return { id: country.toLowerCase() + "-directory", country, official: body.ea_annuaire_url,
      covers: body.acronym + " (" + country + ") · EA links only", snapshotAt: "2026-12-27" };
  }),
  { ...food, id:"food-editions", covers:"Food law · reviewed EN and NL documents", official:"https://eur-lex.europa.eu/eli/reg/2011/1169/oj" },
  { ...food, id:"food-publications", covers:"Food law · EU publication and correction history", official:"https://publications.europa.eu/webapi/rdf/sparql" },
  { id: "machinery", covers: "Machinery Regulation (EU) 2023/1230", check: "M1", modules: ["eu-machinery-regulation-2023-1230", "eu-machinery-2023-1230"], celex: "32023R1230" },
  { id: "reach-oel", covers: "REACH and occupational exposure limit legislation", check: "M2", modules: ["eu-reach-svhc-oel"], celex: "32006R1907" },
  { id: "reach-candidate-list", covers: "ECHA Candidate List (SVHC) · membership and edition", modules: ["eu-reach-svhc-oel"], official: "https://chem.echa.europa.eu/obligation-lists/candidateList", snapshotAt: "2026-05-09" },
  { id: "nace", covers: "NACE, CPA and CN classifications", check: "M3", modules: ["eu-nace-rev-2-1-hs-cn", "eu-nace-hs-cn"], celex: "32006R1893" },
  { id: "ai-act", covers: "AI Act (EU) 2024/1689", check: "M4", modules: ["eu-ai-act-2024-1689"], celex: "32024R1689" },
  { id: "cra", covers: "Cyber Resilience Act (EU) 2024/2847", check: "M5", modules: ["eu-cra-2024-2847"], celex: "32024R2847" },
  { id: "battery", covers: "Battery Regulation (EU) 2023/1542", check: "M6", modules: ["eu-battery-regulation-2023-1542"], celex: "32023R1542" },
  { id: "nis2", covers: "NIS 2 Directive (EU) 2022/2555", check: "M7", modules: ["eu-nis2-directive-2022-2555"], celex: "32022L2555" },
  { id: "espr", covers: "Ecodesign Regulation (EU) 2024/1781", check: "M8", modules: ["eu-espr-2024-1781"], celex: "32024R1781" },
  { id: "rohs-ppwr", covers: "RoHS 2011/65/EU and Packaging Regulation (EU) 2025/40", check: "M9", modules: ["eu-rohs-2011-65-ppwr-2025-40"], celex: "32011L0065" },
  { id: "data-act", covers: "Data Act (EU) 2023/2854", check: "M10", modules: ["eu-data-act-2023-2854"], celex: "32023R2854" },
  { id: "standards-machinery", covers: "Harmonised standards for machinery, Directive 2006/42/EC", snapshotAt: "2026-12-28", celex: "32023D1586" },
  { id: "standards-atex", covers: "Harmonised standards for explosive atmospheres, Directive 2014/34/EU", snapshotAt: "2026-12-28", celex: "32022D1668" },
  { id: "standards-pressure", covers: "Harmonised standards for pressure equipment, Directive 2014/68/EU", snapshotAt: "2026-12-28", celex: "32025D0165" },
  { id: "standards-ppe", covers: "Harmonised standards for personal protective equipment", snapshotAt: "2026-12-28", celex: "32026D1279" },
  { id: "vehicle-safety", covers: "Vehicle safety requirements, Regulation (EU) 2019/2144, Annex II", snapshotAt: "2026-12-28", celex: "32019R2144" },
  { id: "marine-equipment", covers: "Marine equipment, Implementing Regulation (EU) 2026/1434", snapshotAt: "2026-12-28", celex: "32026R1434" },
  { id: "nando", covers: "Notified bodies (NANDO) · seven RSS feeds", modules: ["eu-nando-notified-bodies"], snapshotAt: "2026-12-30", official: "https://webgate.ec.europa.eu/single-market-compliance-space/notified-bodies" },
  { id: "nl-bbl-bal", covers: "Dutch Bbl and Bal decrees", modules: ["nl-bbl-bal-eu-crosswalk"], snapshotAt: "2026-12-27", official: "https://wetten.overheid.nl/BWBR0041297" },
  { id: "ea-directory", covers: "Directory of European accreditation bodies (EA)", modules: ["eu-accreditation-ea-rva"], snapshotAt: "2026-12-27", official: "https://european-accreditation.org/ea-members/directory-of-ea-members-and-mla-signatories/" },
  { id: "workplace-inspections", covers: "Workplace inspection duties in NL and DE", modules: ["workplace-inspections"], snapshotAt: "2026-12-28", official: "https://wetten.overheid.nl/BWBR0008498/" },
  { id: "inspection-duties-eu", covers: "EU laws behind the inspection duties per country · new amendments and corrigenda", snapshotAt: "2026-12-30", official: "https://eur-lex.europa.eu/" },
  // Read by hand. No automatic comparison exists, and every answer says so.
  { id: "inspection-duties-national", covers: "National inspection intervals and the vehicle tests reported by the Commission", snapshotAt: "2026-12-30", result: "not_monitored", official: "https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=SWD:2025:96:FIN",
    note: "Read once in the sources named with each rule. Rules read after the snapshot date carry their own readOn date. Open the national source before relying on an interval." },
  ...LISTS.map(l => ({ id: l.id, covers: l.title + " · all countries", feed: "data/progress/" + l.id + ".json", maxAgeHours: 48, workflow: "country-progress.yml", official: l.official })),
];

/** Static facts only. Status is computed when the file is read. */
// First verified checks until the scheduled publisher writes the new keys.
// Expiry is tied to the original comparison, never to the build time.
export function collect(state = { ...read("data/freshness/initial-checks.json"), ...read("data/freshness/status.json") },
                        receipts = read("data/freshness/rechecks.json"),
                        measurements = read("data/freshness/independent.json")) {
  return SOURCES.map(({ feed, snapshot, published, check, celex, workflow, ...s }) => {
    if (s.result === "not_monitored") return s;
    let seen = state[s.id] ?? {};
    if (s.id === "reach-candidate-list") seen = candidateEvidence(seen, measurements.ECHA);
    if (s.id === "workplace-inspections") seen = inspectionEvidence(seen, measurements.WORK);
    if (feed) {
      const { checkedAt, lastError } = read(feed);
      return { ...s, workflow, snapshotAt: checkedAt, checkedAt, result: "published", ...(lastError && { lastError }) };
    }
    if (snapshot) {
      const raw = readFileSync(snapshot);
      const data = JSON.parse(raw);
      // A diagnostic receipt belongs only to its exact snapshot and failure.
      // Keep the schedule, age calculation and warning for the failed job.
      const independent = receipts[s.country];
      if (seen.result === "unverified" && independent?.result === "unchanged" &&
          independent.records === data.records.length &&
          Date.parse(independent.checkedAt) > Date.parse(seen.lastError?.at) &&
          Date.parse(independent.checkedAt) <= Date.now() &&
          createHash("sha256").update(raw).digest("hex") === independent.snapshotSha256) {
        s.note = `A separate check on ${independent.checkedAt} matched ${independent.records} records. The scheduled check failed.`;
      }
      seen = nationalEvidence(s.country, raw, seen, measurements[s.country]);
      s.snapshotAt = data.checkedAt;
      s.official = data.source;
    }
    return { maxAgeHours: 72, official: celex && "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + celex,
      workflow: "source-check.yml",
      snapshotAt: "2026-12-27", ...s, result: "unverified", ...seen };
  });
}
