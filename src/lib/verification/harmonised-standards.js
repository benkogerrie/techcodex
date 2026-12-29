// Is this edition of a standard cited in the Official Journal on that day?
// Whether a product conforms, and which requirements the standard covers, are
// separate questions. One entry per law. Add a law only with reviewed data.
import { parseCitation, parseReference } from "./references.js";
import { LIST_FROM, LIST_REPEALED, machineryStandards, versionShowing } from "./machinery-standards.js";
import { data as ppe } from "./ppe-standards-data.js";
import { data as atex } from "./atex-standards-data.js";
import { data as pressure } from "./pressure-standards-data.js";

export const REVIEWED = "2026-12-28";
const evidence = (celex, citation, finding) => ({
  celex, citation, url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + celex, finding,
});
const cite = r => [r.reference, ...r.publishedWith].join(" with ");
const amendmentsOf = r => r.publishedWith.map(a => parseReference(a).amendment);

const PARTS = { A: "Annex I, Part One", B: "Annex I, Part Two, row ", C: "Annex I, Part Three, row " };
const TYPE_NOTES = {
  A: " As a type A standard it gives no full presumption on its own.",
  C: " For a series, apply the general part together with the part for this machine.",
};
const typeOn = (r, day) => r.typeCorrected && day < r.typeCorrected.from
  ? { type: r.typeCorrected.previously, row: r.typeCorrected.previousRow } : r;

// Lists whose rows record where they are printed.
const fill = data => data.map(r => ({ publishedWith: [], restrictions: [], until: null, ...r }));
const plain = {
  gaps: "", scope: "",
  place(r, day) {
    const shown = r.shown.findLast(([from]) => from <= day) ?? r.shown[0];
    return { celex: shown[1], citation: shown[2] };
  },
  details: () => ({ note: "", unchecked: [] }),
  // These annexes let an earlier list continue to apply "until the date of withdrawal".
  // Whether that day itself still counts is not settled by the act.
  transitional: r => /^Annex III?,/.test(r.shown.at(-1)[2]),
};

export const LAWS = {
  machinery: {
    law: "Directive 2006/42/EC", records: machineryStandards, from: LIST_FROM, base: "32023D1586",
    list: "Implementing Decision (EU) 2023/1586, Annex I",
    ends: { date: LIST_REPEALED, next: "Regulation (EU) 2023/1230",
      evidence: evidence("32026D2015", "Art. 2", "Repeals the Directive list, Implementing Decision (EU) 2023/1586, from " + LIST_REPEALED + "."),
      reason: "The Directive list no longer applies. No list under the Regulation was indexed on " + REVIEWED + ". Check the Official Journal for this edition and its restrictions." },
    source: evidence("02023D1586-20260907", "Annex I", "References as amended up to 2026-09-07."),
    before: "Before Implementing Decision (EU) 2023/1586. Earlier lists are not indexed.",
    gaps: "Transitional Annexes II and III are not indexed.",
    // The last reference in those annexes ended on this day.
    aloneUntil: "2025-02-02",
    place(r, day) {
      const { type, row } = typeOn(r, day);
      return { celex: versionShowing(r, day), citation: PARTS[type] + (type === "A" ? "" : row) };
    },
    details(r, day) {
      const { type } = typeOn(r, day);
      return { type, note: TYPE_NOTES[type] ?? "", unchecked: type === "C" ? [] : ["applicable type C standard"] };
    },
    scope: " A type A standard alone gives no full presumption.",
  },
  ppe: {
    law: "Regulation (EU) 2016/425", records: fill(ppe),
    from: "2023-05-11", base: "32023D0941",
    list: "Implementing Decisions (EU) 2023/941 and (EU) 2026/1279, Annexes I and II",
    source: evidence("32026D1279", "Annexes I and II", "List since 2026-06-16, as amended by (EU) 2026/1971 and corrected by (EU) 2026/2505."),
    before: "Before Implementing Decision (EU) 2023/941. Earlier lists are not indexed.", ...plain,
  },
  atex: {
    law: "Directive 2014/34/EU", records: fill(atex), from: "2022-09-29", base: "32022D1668",
    list: "Implementing Decision (EU) 2022/1668, Annexes I and II",
    source: evidence("02022D1668-20261110", "Annexes I and II", "List since 2022-09-29, as amended up to (EU) 2026/2480."),
    corrected: { "EN 14373:2021/A1:2025": { to: "EN 14373:2021+A1:2025", by: "32025D1810R(01)", from: "2025-09-12" } },
    before: "Before Implementing Decision (EU) 2022/1668. Earlier lists are not indexed.", ...plain,
  },
  pressure: {
    law: "Directive 2014/68/EU", records: fill(pressure), from: "2025-02-01", base: "32025D0165",
    list: "Implementing Decision (EU) 2025/165, Annexes I to III",
    source: evidence("32025D0165", "Annexes I to III", "List since 2025-02-01, amended by (EU) 2026/79 and (EU) 2026/2211."),
    before: "Before Implementing Decision (EU) 2025/165. Earlier lists are not indexed.", ...plain,
  },
};

// The Official Journal can replace an entry without a gap, to change its notice or
// add a corrigendum. The edition itself then stays listed.
export const continuation = (list, r) => r.until && list.records.find(o => o !== r && o.reference === r.reference && o.from === r.until &&
  r.publishedWith.every(a => o.publishedWith.includes(a)) &&
  o.publishedWith.every(a => r.publishedWith.includes(a) || a.split("/").at(-1).startsWith("AC")));

const familyIn = (list, family) => list.records.filter(r => parseReference(r.reference).family === family);

// The same edition and amendments in another notation, such as EN 60079-7:2015+A1:2018
// for EN 60079-7:2015 with its amendment A1:2018. Corrigenda do not count. This
// only points to the printed form. It never decides the answer.
const parts = (edition, amendments) => {
  const [year, ...merged] = edition.split("+");
  return [year, ...new Set([...merged, ...amendments.flatMap(a => a.split("/"))].filter(a => !a.startsWith("AC")))].sort().join(" ");
};
function printedAs(family, ref, active) {
  const same = family.filter(r => parts(parseReference(r.reference).edition, amendmentsOf(r)) === parts(ref.edition, ref.amendments));
  return same.find(active) ?? same.at(-1);
}
const numberOf = family => family.replace(/^EN (?:ISO\/IEC |ISO\/ASTM |ISO |IEC )?/, "");
const otherPrefix = (lists, family) => {
  const found = [...new Set(lists.flatMap(l => l.records.map(r => parseReference(r.reference).family)))].filter(f => numberOf(f) === numberOf(family));
  return found.length ? " The same number is listed with another prefix: " + found.join(", ") + ". That can be a different standard. Compare the titles before repeating the check with it." : "";
};

export function harmonisedStandard({ asOf, standard, law }) {
  const ref = parseCitation(standard);
  const unread = { result: "insufficient_evidence", missing: ["EN reference"],
    reason: "Supply the EN reference with its year. ISO, IEC and national references can carry a different edition." };
  const scope = "Publication of the reference only. Presumption of conformity extends to the requirements a standard covers when it is applied, subject to any published restriction.";
  if (!law) {
    const claim = "The reference " + standard.trim() + " is published in the Official Journal as a harmonised standard on this date.";
    const sources = Object.values(LAWS).map(l => l.source);
    if (!ref) return { claim, scope, evidence: sources, ...unread };
    const found = Object.keys(LAWS).filter(key => familyIn(LAWS[key], ref.family).length);
    if (!found.length) return { claim, scope, evidence: sources, result: "not_covered",
      reason: "No reference with this number in the indexed lists (" + Object.values(LAWS).map(l => l.law).join(", ") + "). Lists under other laws are not indexed, nor are lists before " +
        Object.values(LAWS).map(l => l.from + " (" + l.law + ")").join(", ") + "." + otherPrefix(Object.values(LAWS), ref.family) };
    if (found.length > 1) {
      const byLaw = found.map(key => {
        const answer = check(LAWS[key], ref, unread, scope, asOf, standard);
        const kept = ["result", "reason", "listedUntil", "restricted", "listedEditions", "listedAs", "publishedWith", "missing", "evidence"].filter(k => answer[k] !== undefined);
        return { law: key, act: LAWS[key].law, ...Object.fromEntries(kept.map(k => [k, answer[k]])) };
      });
      return { claim, scope, evidence: found.map(key => LAWS[key].source), lawsFound: found, byLaw, result: "conditional", missing: ["law"],
        reason: "This number is listed under more than one law. byLaw shows each answer with its sources." };
    }
    law = found[0];
  }
  return { indexedLaw: law, ...check(LAWS[law], ref, unread, scope, asOf, standard) };
}

function check(list, ref, unread, scope, asOf, standard) {
  const ended = list.ends && asOf >= list.ends.date;
  const law = ended ? list.ends.next : list.law;
  const head = list.ends ? [list.ends.evidence] : [];
  const gaps = list.gaps ? " " + list.gaps : "";
  const base = {
    claim: "The reference " + standard.trim() + " is published in the Official Journal in support of " + law + " on this date.",
    scope: scope + list.scope, law, evidence: [...head, list.source],
  };
  if (ended) return { ...base, result: "insufficient_evidence", missing: ["Official Journal list under " + list.ends.next], reason: list.ends.reason };
  if (asOf < list.from) return { ...base, result: "not_covered", reason: list.before };
  if (!ref) return { ...base, ...unread };
  const family = familyIn(list, ref.family);
  if (!family.length) return { ...base, result: "not_covered",
    reason: "No reference with this number in " + list.list + "." + gaps + " Lists before " + list.from + " are not indexed." + " Check the number and the Official Journal." + otherPrefix([list], ref.family) };
  const active = r => asOf >= r.from && (!r.until || asOf < r.until);
  const listedEditions = [...new Set(family.filter(active).map(cite))];
  const known = { ...base, listedEditions };
  const named = family.filter(r => ref.amendments.every(a => amendmentsOf(r).includes(a)));
  // The Official Journal prints some amendments without the year of the edition.
  const editions = new Set(named.map(r => parseReference(r.reference).edition));
  const edition = ref.edition ?? (ref.amendments.length && editions.size === 1 ? [...editions][0] : null);
  if (!edition && !named.length) return { ...known, result: "insufficient_evidence", missing: ["listing of this amendment"],
    reason: "No indexed edition of this number is cited with this amendment. Compare listedEditions." };
  if (!edition) return listedEditions.length
    ? { ...known, result: "conditional", missing: ["edition"], reason: "The answer depends on the edition. Compare listedEditions." }
    : { ...known, result: "insufficient_evidence", missing: ["listing on this date"], reason: "The list cites no edition of this number on this date." + gaps };
  const rows = named.filter(r => parseReference(r.reference).edition === edition);
  const misprint = list.corrected?.[ref.family + ":" + ref.edition + ref.amendments.map(a => "/" + a).join("")];
  if (misprint && asOf >= misprint.from) return { ...known, result: "insufficient_evidence", missing: ["corrected reference"], evidence: [evidence(misprint.by, "Corrigendum", "Replaces this form by " + misprint.to + "."), ...known.evidence],
    reason: "The act first printed this form. A corrigendum changed it to " + misprint.to + ". Repeat the check with that reference." };
  if (!rows.length) {
    const same = printedAs(family, ref, active);
    const corrigenda = ref.amendments.filter(a => a.startsWith("AC"));
    const years = [edition, ...ref.amendments].join(" ").match(/\d{4}/g);
    const older = years.every(y => y <= list.from.slice(0, 4));
    if (same) return { ...known, listedAs: cite(same), result: "insufficient_evidence", missing: ["reference as printed in the list"],
      reason: "The list prints this edition in another form: " + cite(same) + ", listed from " + same.from + (same.until ? " until " + same.until + " (exclusive)" : "") +
        "." + (corrigenda.length ? " It does not name corrigendum " + corrigenda.join(", ") + ", and this check does not confirm that it exists." : "") +
        " If that edition was applied, repeat the check with the printed form." };
    return { ...known, result: "insufficient_evidence", missing: ["listing of this edition"],
      reason: "This edition or amendment is not among the indexed references." + gaps + (older ? " It may have been listed before " + list.from + "." : "") + " Compare listedEditions." };
  }

  // An edition cited with an amendment is a different entry from the edition alone.
  // Corrigenda (AC), also to an amendment, do not change which edition is cited.
  const unnamed = r => amendmentsOf(r).filter(a => !ref.amendments.includes(a));
  const complete = r => unnamed(r).every(a => a.split("/").at(-1).startsWith("AC"));
  const now = rows.filter(active);
  const full = now.filter(complete);
  // The edition as named may have ended while a version with an amendment goes on.
  const past = !full.length && now.length ? rows.filter(r => complete(r) && r.until && r.until <= asOf).sort((a, b) => a.until < b.until ? 1 : -1)[0] : null;
  const shown = full.length ? full : now.length ? [...now, ...(past ? [past] : [])] : rows;
  known.evidence = [...head, ...shown.flatMap(r => {
    const { celex, citation } = list.place(r, asOf);
    const found = [{ ...evidence(celex, citation, cite(r) + ". Listed from " + r.from + (r.until ? " until " + r.until + (list.transitional?.(r) ? ", the printed date of withdrawal." : " (exclusive).") : ". No end date published.")),
      ...(r.restrictions.length ? { restrictions: r.restrictions } : {}) }];
    if (r.addedBy !== list.base && r.addedBy !== celex) found.push(evidence(r.addedBy, "Annex", "Added this entry on " + r.from + "."));
    if (r.typeCorrected) found.push(evidence(r.typeCorrected.by, "Annex II", "Type corrected from " + r.typeCorrected.previously + " to " + r.type + " on " + r.typeCorrected.from + ". The reference was already listed."));
    if (r.until && r.until !== list.ends?.date && r.endedBy !== celex) found.push(evidence(r.endedBy, "End date", continuation(list, r) ? "This entry was replaced on " + r.until + ". The edition stays listed." : "This entry ends on " + r.until + "."));
    if (r.supersededDeletion) found.push(evidence(r.supersededDeletion.by, "Art. 3", "Scheduled deletion on " + r.supersededDeletion.date + ". The earlier repeal of the whole list on " + list.ends.date + " comes first."));
    return found;
  })];
  const details = list.details(shown[0], asOf);
  if (details.type) known.type = details.type;
  known.unchecked = ["requirements covered by the standard", "suitability for this product", ...details.unchecked, "full application of the standard"];
  const ending = list.transitional && !full.length ? rows.filter(r => r.until === asOf && list.transitional(r)) : [];
  const lastDay = ending.find(complete) ?? (now.length ? null : ending[0]);
  const recheck = asOf > REVIEWED ? " Projected from acts reviewed on " + REVIEWED + ". Recheck later amendments." : "";
  if (lastDay) return { ...known, evidence: [...known.evidence, evidence("31971R1182", "Art. 4(3)", "Application that ceases at a given date ends with the last hour of that day.")],
    listedUntil: asOf, restricted: lastDay.restrictions.length > 0, result: "conditional", missing: ["whether the date of withdrawal itself still counts", ...(complete(lastDay) ? [] : ["amendments applied"])],
    ...(complete(lastDay) ? {} : { publishedWith: unnamed(lastDay) }),
    reason: "This is the printed date of withdrawal. The earlier list applies until that date, which can be read as including this day. The day before it was listed, the day after it is not." +
      (complete(lastDay) ? "" : " It was cited only together with an amendment: " + cite(lastDay) + ".") +
      (lastDay.restrictions.length ? " An official restriction applied. Read restrictions in the evidence." : "") + (listedEditions.length ? " Also listed on this date: " + listedEditions.join("; ") + "." : "") + recheck };
  if (!now.length) {
    const next = rows.filter(r => asOf < r.from).map(r => r.from).sort()[0];
    const last = rows.map(r => r.until).sort().at(-1);
    return { ...known, result: "contradicted", reason: (next ? "Not listed until " + next + "." : "Removed from the list on " + last + ".") +
      (listedEditions.length ? " Listed on this date: " + listedEditions.join("; ") + "." : "") };
  }
  // Entries can be replaced without a gap, for example to add a restriction.
  const chain = full.length ? rows.filter(complete) : rows;
  let listedUntil = asOf;
  for (let r; listedUntil && (r = chain.find(x => x.from <= listedUntil && (!x.until || x.until > listedUntil)));) listedUntil = r.until;
  const restricted = now.some(r => shown.includes(r) && r.restrictions.length);
  const later = chain.find(r => r.from > asOf && r.restrictions.length);
  const corrected = full.length && !full.some(r => r.until === listedUntil) && chain.find(r => r.from > asOf && unnamed(r).some(a => !full.some(f => amendmentsOf(f).includes(a))));
  const publishedWith = [...new Set(shown.filter(r => r !== past).flatMap(unnamed))];
  const notes = (listedUntil ? (chain.some(r => r.until === listedUntil && list.transitional?.(r)) ? " Printed date of withdrawal: " + listedUntil + ". Rely on it only up to the day before." : " Last day: the day before " + listedUntil + ".") : " No end date is published.") +
    (restricted ? " An official restriction applies. Read restrictions in the evidence before relying on it." : "") +
    (later && !restricted ? " A restriction applies from " + later.from + "." : "") +
    (corrected ? " From " + corrected.from + " the entry also names " + unnamed(corrected).filter(a => !publishedWith.includes(a)).join(", ") + "." : "") +
    recheck + details.note;
  const result = { ...known, listedUntil, restricted, publishedWith };
  if (!full.length) return { ...result, result: "conditional", missing: ["amendments applied"],
    reason: "On this date the list cites this edition only together with an amendment. Confirm that one of the listedEditions is applied in full." +
      (past ? " Without the amendment it ended on " + past.until + "." : "") +
      (list.aloneUntil && asOf <= list.aloneUntil ? " Transitional Annexes II and III may still cite the edition alone. They are not indexed." : "") + notes };
  return { ...result, result: "verified", reason: "This edition is listed on the date" +
    (publishedWith.length ? ", with corrigendum " + publishedWith.join(", ") : "") + "." + notes };
}
