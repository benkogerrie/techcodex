// Keep numbered parts together. Never join a row number, temperature,
// postcode or other number to a standard in a different cell.
import { words } from "./terms.mjs";

const designation = /\b((?:(?:NEN|DIN|EN|ISO|IEC|SS|SFS|NBN|HRN|LVS)[\s/-]*){0,6})(\d{3,6})((?:\s*-\s*\d{1,5}){1,4})(?!\w|\s*-\s*\d|\.\d)(?::\s*(\d{4})(?!\d))?/g;
// A number alone is useful as a query (6892-1). Never index a date, range or
// internal ID as a bare designation. Source prefixes are case sensitive to
// distinguish EN from the Dutch conjunction "en".
const label = new RegExp(designation.source, "gi");
const clean = text => text.replace(/[‐‑‒–−]/g, "-");
const prefixParts = prefix => prefix.toUpperCase().match(/NEN|DIN|EN|ISO|IEC|SS|SFS|NBN|HRN|LVS/g) || [];
const key = (prefix, number, part, year) =>
  "part:" + prefix.join("") + number + part.replace(/\s/g,"") + (year ? ":" + year : "");

export function partKeys(cells) {
  const keys = new Set();
  for (const cell of cells)
    for (const [,prefix,number,part,year] of clean(cell).matchAll(designation)) {
      if (!prefix) continue;
      const names = prefixParts(prefix);
      for (let i=0; i<=names.length; i++) {
        const suffix = names.slice(i);
        keys.add(key(suffix,number,part));
        if(year) keys.add(key(suffix,number,part,year));
      }
    }
  return keys;
}

// DAkkS retains unordered page vocabulary. Only search the base number there,
// and signal to callers that the requested part could not be checked.
export function partFilter(text="") {
  const references = [];
  const pageWords = [];
  const remaining = clean(text).replace(label, (match,prefix,number,part,year) => {
    if (!prefix && (!/^-\d{1,2}(?:-\d{1,5})*$/.test(part) || /^\d{4}-\d{2}-\d{2}$/.test(match))) return match;
    const names = prefixParts(prefix);
    references.push(key(names,number,part,year));
    pageWords.push(...names.map(p=>p.toLowerCase()),number);
    return " ";
  });
  const other = words(remaining);
  return { terms:[...other,...references], pageTerms:[...other,...pageWords], hasPart:!!references.length };
}
