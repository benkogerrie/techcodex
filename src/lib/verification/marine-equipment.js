// May marine equipment certified to a row of the Annex to Implementing Regulation
// (EU) 2026/1434 be placed on board an EU ship on that day? One row is one set of
// approval rules and testing standards. The dates belong to the row, not the item.
import { FORMER, SECTIONS, SECTION_NOTES, items } from "./marine-equipment-data.js";

export const REVIEWED = "2026-12-28";
export const ACT = "32026R1434";
export const COVERAGE_FROM = "2026-08-31"; // Fortieth day after publication on 22 July 2026.
export { FORMER, SECTIONS, SECTION_NOTES, items };
export const PLACING = {
  i: "first installation of the equipment in its functional position on board an EU ship",
  ii: "first installation or stowing of the equipment in its functional position on board an EU ship",
  iii: "delivery to the shipyard, if it takes place within 30 months before the first installation in the functional position",
};
// Article 3: national approvals for items that recent acts added.
const NATIONAL = [["2024/1975", "2024-09-04", "2027-09-04"], ["2025/1533", "2025-09-23", "2028-09-23"]];

// Printed dates that contradict the rest of the item and the previous act with the same
// testing standards. The rule reports both and does not decide on them.
export const DOUBTS = {
  "MED/1.20a": { row: 3, status: "ended", note: "Row 3 is the last row of this item, yet it prints an end date of 2027-09-04. The previous act, (EU) 2025/1533, printed none for the same testing standards." },
  "MED/4.23": { row: 2, status: "not yet", note: "Row 2 prints 2028-09-23 as its first date. The previous act, (EU) 2025/1533, printed 2025-09-23 for the same testing standards." },
};
const cite = (citation, finding) => ({ celex: ACT, citation, url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + ACT, finding });
const words = text => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();
export const sectionOf = code => code.split("/")[1][0];
const plain = i => words(i.name.replace(/\((?:pyrotechnics|davits)\)/gi, ""));
const singular = text => text.replace(/s$/, "");

const formerVariants = code => Object.keys(FORMER).filter(c => c !== code && c.replace(/[a-z]$/, "") === code);

/** Items for a number or name. Only a full number or a full name is sure. */
export function findItems(text) {
  const code = /^(?:MED\s*[\/-]?\s*)?((?:9\/)?\d\.\d{1,2}[a-z]?)$/i.exec(text.trim())?.[1].toLowerCase();
  if (code) {
    const full = "MED/" + code;
    const exact = items.filter(i => i.code === full);
    if (exact.length || FORMER[full]) return { items: exact, sure: true, former: exact.length ? null : full };
    // MED/1.17 stands for MED/1.17a to c, and MED/4.38 for former items 4.38a to d.
    const variants = items.filter(i => i.code.replace(/[a-z]$/, "") === full);
    const old = variants.length ? [] : formerVariants(full);
    return { items: old.length ? [...new Set(old.flatMap(c => successors(c)))].map(c => items.find(i => i.code === c)) : variants, sure: false, moved: old.length > 0 };
  }
  const wanted = words(text);
  const exact = items.filter(i => singular(plain(i)) === singular(wanted) || [i.name, ...i.rows.map(r => r.name ?? i.name)].some(n => singular(words(n)) === singular(wanted)));
  if (exact.length === 1) return { items: exact, sure: true };
  const tokens = wanted.split(" ").filter(Boolean).map(singular);
  return { sure: false, items: exact.length ? exact : tokens.length ? items.filter(i => { const have = words(i.name).split(" ").map(singular); return tokens.every(t => have.includes(t)); }) : [] };
}

/** Follow "moved to" until items that are still listed. */
export function successors(code, seen = new Set()) {
  if (seen.has(code)) return [];
  seen.add(code);
  const now = items.filter(i => i.code === code || i.code.replace(/[a-z]$/, "") === code).map(i => i.code);
  return now.length ? now : [...new Set((FORMER[code]?.to ?? formerVariants(code)).flatMap(c => successors(c, seen)))];
}

const printed = (row, day) => row.refer ? "pointer" : row.first && day < row.first ? "not yet" : row.last && day > row.last ? "ended" : "open";
export function statusOn(row, day, code) {
  const status = printed(row, day), doubt = DOUBTS[code];
  return doubt?.row === row.n && doubt.status === status ? "unclear" : status;
}
const SPARE = /products used as spare parts of existing installations the relevant standards at the time of placing on board can still be applied/;
const CERTIFICATION = /certification purposes until (\d{1,2}) January (\d{4})/;
export const noteOf = (item, row) => row.note ?? item.note;
export const nameOf = (item, row) => row.name ?? item.name;
/** Printed text that can change what the dates alone suggest. */
export function conditionOf(item, row, day, status) {
  const note = noteOf(item, row);
  if (status === "ended") {
    const found = [];
    // Note (c)(iii): delivery to the shipyard counts, within 30 months before installation.
    const limit = new Date(row.last + "T00:00:00Z");
    const dayOfMonth = limit.getUTCDate();
    limit.setUTCMonth(limit.getUTCMonth() + 30);
    if (limit.getUTCDate() !== dayOfMonth) limit.setUTCDate(0); // 31 August plus 30 months is the end of February.
    if (row.meaning === "iii" && day <= limit.toISOString().slice(0, 10)) found.push({ missing: "delivery date to the shipyard", text: "allowed if delivered to the shipyard by " + row.last + " and first installed within 30 months of that delivery" });
    if (SPARE.test(note)) found.push({ missing: "spare part of an existing installation", text: "item note allows the earlier standards for spare parts of existing installations" });
    return found;
  }
  const [, d, y] = CERTIFICATION.exec(note) ?? [];
  if (status === "open" && y && day > y + "-01-" + d.padStart(2, "0")) return [{ missing: "effect of the certification limit in the item note", text: "item note accepts an earlier IMO resolution for certification only until " + y + "-01-" + d.padStart(2, "0") }];
  return [];
}

/** Other rows with the same standards. Their approval or carriage rules or notes differ. */
export const twins = (item, row) => row.refer ? [] : item.rows.filter(r => r !== row && words(r.tests).replaceAll(" ", "") === words(row.tests).replaceAll(" ", "")).map(r => r.n);

export function marineEquipment({ asOf, item: wanted, row }) {
  const claim = (what, n) => "Equipment certified to " + (n ? "row " + n + " of " : "the requirements for ") + what + " may be placed on board an EU ship on this date under Implementing Regulation (EU) 2026/1434.";
  const base = {
    claim: claim(wanted.trim(), row),
    scope: "asOf is the day of first installation on board, or of stowing where the row says so. Dates and notes in the Annex only, under Directive 2014/90/EU. Equipment already on board is outside this test.",
    evidence: [cite("Annex, general notes (c) to (f)", "How to read rows and dates, and what placing on board means."), cite("Arts. 2 and 4", "Repeals Implementing Regulation (EU) 2025/1533. In force from " + COVERAGE_FROM + ".")],
  };
  if (asOf < COVERAGE_FROM) return { ...base, result: "not_covered", reason: "The current act applies from " + COVERAGE_FROM + ". Earlier acts are not indexed." };
  const match = findItems(wanted);
  if (match.former) {
    const to = successors(match.former);
    const text = FORMER[match.former].text;
    return { ...base, evidence: [cite("Annex, " + match.former, text), ...base.evidence],
      ...(to.length ? { candidates: to.map(c => ({ code: c, name: items.find(i => i.code === c).name })) } : {}),
      result: to.length ? "conditional" : "insufficient_evidence", missing: [to.length ? "item" : "requirements for this item"],
      reason: "The current Annex has no requirements under this number. " + (to.length ? "It moved. Repeat the check with a code from candidates." : "It was deleted, left blank or moved to a number that no longer exists. Check the quoted entry.") };
  }
  if (!match.items.length) return { ...base, result: "not_covered", reason: "No item of the Annex matches. Use a number such as MED/1.4 or a name from https://techcodex.org/marine/equipment." };
  if (!match.sure || match.items.length > 1) return { ...base, result: "conditional", missing: ["item"],
    candidates: match.items.slice(0, 20).map(i => ({ code: i.code, name: i.name })), ...(match.items.length > 20 ? { candidatesTotal: match.items.length } : {}),
    reason: (match.moved ? "This number was replaced." : match.items.length > 1 ? "Several items match." : "The text matches an item only in part.") + " Repeat the check with a code from candidates." };
  const [found] = match.items;
  const name = row && found.rows[row - 1] ? nameOf(found, found.rows[row - 1]) : found.name;
  const related = match.items[0].code && !/\d/.test(wanted) ? items.filter(i => i !== found && plain(i).startsWith(plain(found) + " ")).map(i => ({ code: i.code, name: i.name })) : [];
  const known = { ...base, claim: claim(found.code + " (" + name + ")", row), item: { code: found.code, name, section: SECTIONS[sectionOf(found.code)] },
    ...(related.length ? { relatedItems: related } : {}),
    ...(SECTION_NOTES[sectionOf(found.code)] ? { sectionNotes: SECTION_NOTES[sectionOf(found.code)] } : {}) };
  known.evidence = [cite("Annex, " + found.code, name + ". " + found.rows.length + (found.rows.length === 1 ? " row." : " rows.")), ...base.evidence];
  if (sectionOf(found.code) === "9") return { ...known, result: "not_covered", testingStandards: found.rows[0].tests,
    reason: "The Annex lists this item in section 9, equipment not subject to MED certification. It prints no dates or conformity modules. Check the rules of the flag State." };
  if (row && !found.rows[row - 1]) return { ...known, result: "insufficient_evidence", missing: ["existing row"], reason: found.code + " has " + found.rows.length + " rows." };
  const rows = (row ? [found.rows[row - 1]] : found.rows).map(r => ({
    row: r.n, status: statusOn(r, asOf, found.code), ...(r.name ? { name: r.name } : {}), ...(noteOf(found, r) ? { note: noteOf(found, r) } : {}),
    conditions: conditionOf(found, r, asOf, statusOn(r, asOf, found.code)),
    ...(twins(found, r).length ? { sameTestingStandardsAs: twins(found, r) } : {}), firstPlacingOnMarket: r.first ?? null, lastPlacingOnBoard: r.last ?? null,
    ...(r.meaning ? { placingOnBoard: PLACING[r.meaning] } : {}), modules: r.modules, testingStandards: r.tests,
    ...(r.refer ? { newCertificates: r.refer } : {}), ...(r.remark ? { remark: r.remark } : {}),
  }));
  known.rows = rows;
  const text = [found.name, found.note, ...found.rows.flatMap(r => [r.name ?? "", r.remark ?? ""])].join(" ");
  const national = NATIONAL.filter(([act]) => new RegExp("new item inserted by Implementing Regulation \\(EU\\) " + act, "i").test(text));
  if (national.length) known.transitional = national.map(([act, from, until]) => "Article 3: for the part marked as new by (EU) " + act + ", equipment that met national approval rules in force before " + from + " may be placed on the market and on board until " + until + ".");
  const doubt = DOUBTS[found.code];
  if (doubt && (!row || row === doubt.row)) {
    known.discrepancy = doubt.note;
    known.evidence.push({ ...cite("Annex, " + found.code, "Previous act, dates for the same row."), celex: "32025R1533", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025R1533" });
  }
  known.unchecked = ["valid certificate and declaration of conformity", "whether the ship must carry this equipment", "transition dates inside instruments cited as amended", "placing on the market under an older row"];
  const usable = rows.filter(r => r.status !== "pointer");
  const open = usable.filter(r => r.status === "open");
  const pointer = found.rows.find(r => r.refer)?.refer;
  const say = r => "Row " + r.row + ": " + (r.status === "pointer" ? "refers to " + r.newCertificates + " for new certificates" : r.lastPlacingOnBoard
    ? (r.status === "unclear" ? "doubtful end date " : r.status === "ended" ? "ended after " : "until and including ") + r.lastPlacingOnBoard : r.status === "unclear" ? "doubtful first date " + r.firstPlacingOnMarket : r.status === "not yet" ? "from " + r.firstPlacingOnMarket : "no end date printed") + r.conditions.map(c => ", " + c.text).join("");
  const tail = " " + rows.map(say).join(". ") + "." + (pointer && row ? " New certificates refer to " + pointer + "." : "") +
    (found.rows.every(r => r.last) && !doubt ? " Every row of this item prints an end date. Check for a newer act." : "") +
    (asOf > REVIEWED ? " Projected from the act reviewed on " + REVIEWED + ". A new act usually follows each year." : "");
  if (!usable.length) return { ...known, result: "conditional", missing: ["item"], candidates: [{ code: pointer, name: items.find(i => i.code === pointer).name }], reason: "This row holds no requirements." + tail };
  if (usable.some(r => r.status === "unclear") && (row || !open.length)) return { ...known, result: "insufficient_evidence", missing: ["confirmed date for this row"],
    reason: "The printed date is doubtful. " + doubt.note + " Ask a notified body or the flag State." };
  const twin = row && rows[0].sameTestingStandardsAs?.length ? " Row " + rows[0].sameTestingStandardsAs.join(" and ") + " lists the same testing standards. Check which row the certificate names." : "";
  const maybe = usable.filter(r => r.conditions.length);
  const missing = [...new Set(maybe.flatMap(r => r.conditions.map(c => c.missing)))];
  // One certain row does not settle the others.
  if (maybe.length) return { ...known, result: "conditional", missing: [...(usable.length > 1 ? ["row"] : []), ...missing],
    reason: "A note or definition in the Annex can change the answer." + tail + twin };
  if (open.length && open.length < usable.length) return { ...known, result: "conditional", missing: ["row"], reason: "The answer depends on the row the equipment was certified to." + tail };
  return { ...known, result: open.length ? "verified" : "contradicted",
    reason: (open.length ? (usable.length > 1 ? "All rows are open on this date." : "This row is open on this date.") : usable.some(r => r.status === "not yet") ? "This row is not open yet." : usable.length > 1 ? "All rows have ended." : "This row has ended.") + tail + twin };
}
