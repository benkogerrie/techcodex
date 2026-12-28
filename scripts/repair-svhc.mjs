import {readFileSync} from "node:fs";

// Preserve stable identifiers. Apply each correction only to the reviewed record,
// member, original spelling, CAS and EC pair, including explicitly missing values.
export function applyNameRepairs(records) {
  const changes = JSON.parse(readFileSync(new URL("../src/data/reach/name-repairs.json", import.meta.url)));
  const byId = new Map(records.map(row => [row.id, row]));
  if (byId.size !== records.length) throw Error("Duplicate Candidate List identifier");
  for (const fix of changes) {
    const row = byId.get(fix.id);
    const target = fix.memberIndex === undefined ? row : row?.members?.[fix.memberIndex];
    if (!target || target.ecNumber !== fix.ecNumber || target.casNumber !== fix.casNumber ||
        ![fix.before,fix.after].includes(target.name)) throw Error("Review SVHC name repair for " + fix.id);
    target.name = fix.after;
  }
  return records;
}
