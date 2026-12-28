// References in Annex I to Implementing Decision (EU) 2023/1586, with the dates
// on which each was listed. Data comes from scripts/machinery/import.py. Facts
// and official restriction texts only, no standards text. Annexes II and III
// (transitional references) and any list under (EU) 2023/1230 are not indexed.
import { data } from "./machinery-standards-data.js";

export const REVIEWED = "2026-12-28";
export const LIST_FROM = "2023-08-02"; // Publication and entry into force, Art. 4.
export const LIST_REPEALED = "2027-01-20"; // (EU) 2026/2015, Art. 2.
export const DECISIONS = ["32023D1586", "32024D1256", "32024D1329", "32024D2408", "32025D1740", "32026D0080", "32026D0546", "32026D2015"];
export const machineryStandards = data.map(r => ({ publishedWith: [], restrictions: [], ...r }));

// Consolidated versions that show a row as it stood on a given day. The version
// of 16 March 2026 omits (EU) 2026/546, which applied from 13 March. It also has
// the wording of row 622a before the correction that applies from 13 January.
const VERSIONS = [["2023-08-02", "32023D1586"], ...["2024-04-30", "2024-05-15", "2024-09-16", "2025-08-14", "2025-11-15",
  "2026-03-16", "2026-05-15", "2026-09-07"].map(d => [d, "02023D1586-" + d.replaceAll("-", "")])];
export function versionShowing(record, day) {
  const from = record.addedBy === "32026D0546" ? "2026-05-15" : record.from;
  const shown = VERSIONS.filter(([d]) => d >= from && d < record.until);
  return (shown.findLast(([d]) => d <= day) ?? shown[0])[1];
}

const REFERENCE = /^(EN (?:ISO\/IEC |ISO\/ASTM |ISO |IEC )?\d+(?:-\d+)*)(?::(\d{4}(?:\+A\d+:\d{4})*))?(?:\/((?:A|AC)\d*:\d{4}\S*))?$/;

// Accept spacing, case and hyphen variants of an EN reference. National adoptions
// can carry another year, so a DIN or NEN reference is never converted.
export function parseReference(value) {
  const text = value.trim().toUpperCase().replace(/[\u2010-\u2015]/g, "-").replace(/\s+/g, " ").replace(/ ?([:+/]) ?/g, "$1")
    .replace(/^EN[ -]?(?:(ISO\/IEC|ISO\/ASTM|ISO|IEC)[ -]?)?(?=\d)/, (_, body) => "EN " + (body ? body + " " : ""));
  const m = REFERENCE.exec(text);
  return m ? { family: m[1], edition: m[2] ?? null, amendment: m[3] ?? null } : null;
}

// "EN X:2020 with EN X:2020/A1:2024" names an edition and its amendments, in the
// same form as listedEditions.
export function parseCitation(value) {
  const parts = value.split(/\s+with\s+|\s*[,;]\s*/i).map(parseReference);
  if (parts.some((p, i) => !p || p.family !== parts[0].family || (i && !p.amendment))) return null;
  const editions = new Set(parts.map(p => p.edition).filter(Boolean));
  if (editions.size > 1) return null;
  return { family: parts[0].family, edition: [...editions][0] ?? null, amendments: parts.map(p => p.amendment).filter(Boolean) };
}
