// The Combined Nomenclature has one edition per calendar year. A code can end or
// start on 1 January, so an answer states the edition and where the code stands
// today. The date is taken when the question is asked, never during the build.
const YEAR = /^CN(\d{4})$/;
const ACTS = { CN2026: "32025R1926", CN2027: "32026R2163" };
const TABLE = scheme => `Eurostat table CPA 2.2 to ${scheme.replace("CN", "CN ")}`;
const url = celex => `https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:${celex}`;
const show = d => `${d.slice(0, 4)} ${d.slice(4, 6)} ${d.slice(6, 8)}`.trim();
const has = (codes, code) => Object.hasOwn(codes, code);

export const today = (now = Date.now()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export function editionPeriod(scheme) {
  const year = YEAR.exec(scheme)?.[1];
  return year ? { appliesFrom: `${year}-01-01`, appliesUntil: `${year}-12-31` } : null;
}

export function editionStatus(scheme, date) {
  const p = editionPeriod(scheme);
  return !p ? null : date < p.appliesFrom ? "not_yet_applicable" : date > p.appliesUntil ? "expired" : "applicable";
}

const RANK = { applicable: 0, not_yet_applicable: 1, expired: 2 };
/** @template {string} T @param {readonly T[]} schemes @param {number} [now] @returns {T[]} */
export const cnOrder = (schemes, now = Date.now()) =>
  [...schemes].sort((a, b) => RANK[editionStatus(a, today(now))] - RANK[editionStatus(b, today(now))] || b.localeCompare(a));

/** Codes that start with these digits, per edition held. */
export function codesUnder(editions, digits) {
  const prefix = digits.slice(0, 6);
  if (prefix.length < 4) return [];
  return Object.entries(editions).map(([scheme, codes]) => ({ scheme, ...editionPeriod(scheme),
    codes: Object.keys(codes).filter(c => c.startsWith(prefix)).sort().map(show) })).filter(e => e.codes.length);
}

/** Validity of one eight-digit code in one edition, compared with the other editions held. */
export function cnValidity(editions, scheme, digits, now = Date.now()) {
  const date = today(now), status = editionStatus(scheme, date), period = editionPeriod(scheme);
  const others = Object.keys(editions).filter(s => s !== scheme).sort();
  const compared = others.map(other => {
    const present = has(editions[other], digits);
    return { scheme: other, ...editionPeriod(other), inEurostatTable: present,
      ...(!present && { codesUnderSameSubheading: Object.keys(editions[other]).filter(c => c.startsWith(digits.slice(0, 6))).sort().map(show) }),
      officialSource: url(ACTS[other]) };
  });
  const next = compared.find(c => c.appliesFrom > period.appliesUntil);
  const before = compared.findLast(c => c.appliesUntil < period.appliesFrom);
  const code = show(digits), warnings = [];
  const options = c => c.codesUnderSameSubheading.length
    ? ` Codes under the same six digits there: ${c.codesUnderSameSubheading.join(", ")}. This is not an official successor table. Choose by the goods description.` : "";
  if (status === "expired") warnings.push(`${scheme} ended on ${period.appliesUntil}. ` + (next
    ? next.inEurostatTable ? `The same code is in ${next.scheme}. Its goods description can differ.${date > next.appliesUntil ? ` ${next.scheme} has ended too. TechCodex holds no later edition.` : ""}` : `${code} is not in the ${TABLE(next.scheme)}. Check the regulation before you use it for a later date.${options(next)}${date > next.appliesUntil ? ` ${next.scheme} has ended too. TechCodex holds no later edition.` : ""}`
    : "TechCodex holds no later edition. Check the edition for your date."));
  else {
    if (status === "not_yet_applicable") warnings.push(`${scheme} applies from ${period.appliesFrom}, not on ${date}.` +
      (before && !before.inEurostatTable ? ` ${code} is not in the ${TABLE(before.scheme)}.${options(before)}` : ""));
    if (next && !next.inEurostatTable) warnings.push(`${code} applies until ${period.appliesUntil}. It is not in the ${TABLE(next.scheme)}, which applies from ${next.appliesFrom}.${options(next)}`);
  }
  return { evaluatedOn: date, status, ...period, otherEditions: compared, officialSource: url(ACTS[scheme]),
    ...(warnings.length && { warning: warnings.join(" ") }) };
}

export const CN_NOTE = "The heading is the CPA heading, not the text of the CN code. Two CN codes can share it. TechCodex does not hold CN goods descriptions: read them in the regulation under officialSource. Freshness says that the tables match their source, not that a code applies today. Whether a code is in an edition comes from the Eurostat tables, not from the regulation itself. See validity.";
