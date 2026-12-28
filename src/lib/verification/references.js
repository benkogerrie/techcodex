// Parsing of EN references, shared by all lists of harmonised standards.
const REFERENCE = /^(EN (?:ISO\/IEC |ISO\/ASTM |ISO |IEC )?\d+(?:-\d+)*)(?::(\d{4}(?:\+A\d+:\d{4})*))?(?:\/((?:A|AC)\d*:\d{4}\S*))?$/;

// Accept spacing, case and hyphen variants of an EN reference. National adoptions
// can carry another year, so a DIN or NEN reference is never converted.
export function parseReference(value) {
  const text = value.trim().toUpperCase().replace(/[\u2010-\u2015]/g, "-").replace(/\s+/g, " ").replace(/ ?([:+/]) ?/g, "$1")
    .replace(/^EN[ -]?(?:(ISO\/IEC|ISO\/ASTM|ISO|IEC)[ -]?)?(?=\d)/, (_, body) => "EN " + (body ? body + " " : ""));
  const m = REFERENCE.exec(text);
  // European adoptions of IEC standards were numbered EN 60079-0 before and
  // EN IEC 60079-0 since. The number decides from 60000 on.
  return m ? { family: m[1].replace(/^EN IEC (?=[6-9]\d{4}(?:\D|$))/, "EN "), edition: m[2] ?? null, amendment: m[3] ?? null } : null;
}

// "EN X:2020 with EN X:2020/A1:2024" names an edition and its amendments, in the
// same form as listedEditions. "EN X:2020 with A1:2024" is the short form.
export function parseCitation(value) {
  const parts = value.trim().split(/\s+with\s+|\s*[,;]\s*/i)
    .map((part, i, all) => parseReference(i && /^AC?\d*:\d{4}/i.test(part) ? (parseReference(all[0])?.family ?? "") + "/" + part : part));
  if (parts.some((p, i) => !p || p.family !== parts[0].family || (i && !p.amendment))) return null;
  const editions = new Set(parts.map(p => p.edition).filter(Boolean));
  if (editions.size > 1) return null;
  return { family: parts[0].family, edition: [...editions][0] ?? null, amendments: parts.map(p => p.amendment).filter(Boolean) };
}
