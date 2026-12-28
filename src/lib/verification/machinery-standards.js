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

const REFERENCE = /^(EN (?:ISO\/IEC |ISO\/ASTM |ISO |IEC )?\d+(?:-\d+)*)(?::(\d{4}(?:\+A\d+:\d{4})*))?(?:\/((?:A|AC)\d*:\d{4}\S*))?$/;

// Accept spacing, case and hyphen variants of an EN reference. National adoptions
// can carry another year, so a DIN or NEN reference is never converted.
export function parseReference(value) {
  const text = value.trim().toUpperCase().replace(/[\u2010-\u2015]/g, "-").replace(/\s+/g, " ")
    .replace(/^EN[ -](ISO\/IEC|ISO\/ASTM|ISO|IEC)[ -]/, "EN $1 ").replace(/^EN-(?=\d)/, "EN ").replace(/ ?([:+/]) ?/g, "$1");
  const m = REFERENCE.exec(text);
  return m ? { family: m[1], edition: m[2] ?? null, amendment: m[3] ?? null } : null;
}
