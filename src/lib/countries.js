// Country names and codes used by the official EU lists. No dependencies, so the
// monitor, the site and the MCP server share one table.
const NAMES = { AT: "Austria", BE: "Belgium", BG: "Bulgaria", HR: "Croatia", CY: "Cyprus", CZ: "Czechia", DK: "Denmark", EE: "Estonia",
  FI: "Finland", FR: "France", DE: "Germany", GR: "Greece", HU: "Hungary", IE: "Ireland", IT: "Italy", LV: "Latvia", LT: "Lithuania",
  LU: "Luxembourg", MT: "Malta", NL: "Netherlands", PL: "Poland", PT: "Portugal", RO: "Romania", SK: "Slovakia", SI: "Slovenia",
  ES: "Spain", SE: "Sweden", IS: "Iceland", LI: "Liechtenstein", NO: "Norway", CH: "Switzerland", TR: "Türkiye" };
export const EU27 = Object.keys(NAMES).slice(0, 27);
export const countryName = code => NAMES[code] ?? code;
const codes = { ...Object.fromEntries(Object.entries(NAMES).map(([c, n]) => [n.toLowerCase(), c])), "czech republic": "CZ", "the netherlands": "NL", turkey: "TR", "türkiye": "TR" };
export function countryCode(value) {
  const v = String(value ?? "").trim();
  const code = v.toUpperCase() === "EL" ? "GR" : Object.hasOwn(NAMES, v.toUpperCase()) ? v.toUpperCase() : Object.hasOwn(codes, v.toLowerCase()) ? codes[v.toLowerCase()] : undefined;
  if (!code) throw Error("Unknown country: " + v.slice(0, 60));
  return code;
}
