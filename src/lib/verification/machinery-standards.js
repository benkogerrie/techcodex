// Type A and B references in Annex I to Implementing Decision (EU) 2023/1586.
// Read on 2026-12-28 from the consolidated text 02023D1586-20260907, the
// amending acts and the EUR-Lex amendment table. Facts only, no standards text.
// Type C standards (Part Three) and Annexes II and III are not indexed here.
export const REVIEWED = "2026-12-28";
export const LIST_FROM = "2023-08-02"; // Publication and entry into force, Art. 4.
export const DECISIONS = ["32023D1586", "32024D1256", "32024D1329", "32024D2408", "32025D1740", "32026D0080", "32026D0546", "32026D2015"];
export const LIST_REPEALED = "2027-01-20"; // (EU) 2026/2015, Art. 2.
const BASE = "32023D1586", M2 = "32024D1329", M7 = "32026D2015";

// row, reference, amendments or corrigenda published with it
const original = [
  ["1", "EN 547-1:1996+A1:2008"], ["2", "EN 547-2:1996+A1:2008"], ["3", "EN 547-3:1996+A1:2008"],
  ["4", "EN 614-1:2006+A1:2009"], ["5", "EN 614-2:2000+A1:2008"], ["6", "EN 842:1996+A1:2008"],
  ["7", "EN 894-1:1997+A1:2008"], ["8", "EN 894-2:1997+A1:2008"], ["9", "EN 894-3:2000+A1:2008"],
  ["10", "EN 894-4:2010"], ["11", "EN 981:1996+A1:2008"], ["12", "EN 1005-1:2001+A1:2008"],
  ["13", "EN 1005-2:2003+A1:2008"], ["14", "EN 1005-3:2002+A1:2008"], ["15", "EN 1005-4:2005+A1:2008"],
  ["16", "EN 1032:2003+A1:2008"], ["17", "EN 1093-1:2008"], ["18", "EN 1093-2:2006+A1:2008"],
  ["19", "EN 1093-3:2006+A1:2008"], ["20", "EN 1093-4:1996+A1:2008"], ["21", "EN 1093-6:1998+A1:2008"],
  ["22", "EN 1093-7:1998+A1:2008"], ["23", "EN 1093-8:1998+A1:2008"], ["24", "EN 1093-9:1998+A1:2008"],
  ["25", "EN 1093-11:2001+A1:2008"], ["26", "EN 1127-1:2019"], ["27", "EN 1299:1997+A1:2008"],
  ["28", "EN 1837:2020"], ["29", "EN ISO 3741:2010"], ["30", "EN ISO 3743-1:2010"],
  ["31", "EN ISO 3743-2:2019"], ["32", "EN ISO 3744:2010"], ["33", "EN ISO 3745:2012", "A1:2017"],
  ["34", "EN ISO 3746:2010"], ["35", "EN ISO 3747:2010"], ["36", "EN ISO 4413:2010"],
  ["37", "EN ISO 4414:2010"], ["38", "EN ISO 4871:2009"], ["39", "EN ISO 5136:2009"],
  ["40", "EN ISO 7235:2009"], ["41", "EN ISO 7731:2008"], ["42", "EN ISO 9614-1:2009"],
  ["43", "EN ISO 9614-3:2009"], ["44", "EN ISO 10326-1:2016"], ["45", "EN ISO 11161:2007", "A1:2010"],
  ["46", "EN ISO 11201:2010"], ["47", "EN ISO 11202:2010", "A1:2021"], ["48", "EN ISO 11203:2009", "A1:2020"],
  ["49", "EN ISO 11204:2010"], ["50", "EN ISO 11205:2009"], ["51", "EN ISO 11546-1:2009"],
  ["52", "EN ISO 11546-2:2009"], ["53", "EN ISO 11553-1:2020", "A11:2020"], ["54", "EN ISO 11688-1:2009"],
  ["55", "EN ISO 11691:2009"], ["56", "EN ISO 11957:2009"], ["57", "EN 12198-1:2000+A1:2008"],
  ["58", "EN 12198-2:2002+A1:2008"], ["59", "EN 12198-3:2002+A1:2008"], ["60", "EN 12254:2010", "AC:2011"],
  ["61", "EN 12786:2013"], ["62", "EN 13490:2001+A1:2008"], ["63", "EN ISO 13732-1:2008"],
  ["64", "EN ISO 13732-3:2008"], ["65", "EN ISO 13753:2008"], ["66", "EN ISO 13849-1:2015"],
  ["67", "EN ISO 13849-2:2012"], ["68", "EN ISO 13850:2015"], ["69", "EN ISO 13851:2019"],
  ["70", "EN ISO 13854:2019"], ["71", "EN ISO 13855:2010"], ["72", "EN ISO 13856-1:2013"],
  ["73", "EN ISO 13856-2:2013"], ["74", "EN ISO 13856-3:2013"], ["75", "EN ISO 13857:2019"],
  ["76", "EN ISO 14118:2018"], ["77", "EN ISO 14119:2013"], ["78", "EN ISO 14120:2015"],
  ["79", "EN ISO 14122-1:2016"], ["80", "EN ISO 14122-2:2016"], ["81", "EN ISO 14122-3:2016"],
  ["82", "EN ISO 14122-4:2016"], ["83", "EN ISO 14123-1:2015"], ["84", "EN ISO 14123-2:2015"],
  ["85", "EN ISO 14159:2008"], ["86", "EN ISO 14738:2008"], ["87", "EN ISO 15536-1:2008"],
  ["88", "EN 15967:2022"], ["89", "EN 16590-1:2014"], ["90", "EN 16590-2:2014"],
  ["91", "EN 17624:2022"], ["92", "EN ISO 18497:2018"], ["93", "EN ISO 19353:2019"],
  ["94", "EN ISO 20607:2019"], ["95", "EN ISO 20643:2008", "A1:2012"], ["96", "EN 60204-1:2018"],
  ["97", "EN IEC 60204-11:2019"], ["98", "EN 60204-32:2008"], ["99", "EN 60204-33:2011"],
  ["100", "EN 61310-1:2008"], ["101", "EN 61310-2:2008"], ["102", "EN 61310-3:2008"],
  ["103", "EN 61800-5-2:2007"], ["104", "EN IEC 62061:2021"], ["105", "EN 62745:2017", "A11:2020"],
];
// Rows 26a and 53a corrected the type of references that were already listed.
// (EU) 2024/1329, recitals 12-13. They were published from the start of the list.
const moved = [
  ["26a", "EN 1127-2:2014", "A"], ["53a", "EN ISO 11554:2017", "C"],
];
const added = [
  ["66a", "EN ISO 13849-1:2023", null, "2024-05-15", M2],
  ["32a", "EN ISO 3744:2026", null, "2026-09-07", M7], ["71a", "EN ISO 13855:2024", null, "2026-09-07", M7],
  ["77a", "EN ISO 14119:2025", "A11:2026", "2026-09-07", M7],
  ["104a", "EN IEC 62061:2021", "A1:2024", "2026-09-07", M7],
];
// Deletions in Part Two. Row 66 has a later scheduled date than the repeal.
const removed = { 89: ["2025-11-15", M2], 90: ["2025-11-15", M2], 66: ["2027-05-15", M2] };

const record = (type, [row, reference, amendment, from = LIST_FROM, addedBy = BASE]) => {
  const [deletion, removedBy] = removed[row] ?? [];
  const early = deletion && deletion < LIST_REPEALED;
  return {
    type, row, reference, publishedWith: amendment ? [amendment] : [], from, addedBy,
    until: early ? deletion : LIST_REPEALED, endedBy: early ? removedBy : M7,
    ...(deletion && !early ? { supersededDeletion: { date: deletion, by: removedBy } } : {}),
  };
};
export const machineryStandards = [
  record("A", ["Part One", "EN ISO 12100:2010"]),
  ...[...original, ...added].map(row => record("B", row)),
  ...moved.map(([row, reference, listedAs]) => ({
    ...record("B", [row, reference]), typeCorrected: { from: "2024-05-15", previously: listedAs, by: M2 },
  })),
];

// Accept spacing, case and hyphen variants of an EN reference. National adoptions
// can carry another year, so a DIN or NEN reference is never converted.
export function parseReference(value) {
  const text = value.trim().toUpperCase().replace(/[\u2010-\u2015]/g, "-").replace(/\s+/g, " ")
    .replace(/^EN[ -](ISO|IEC)(?:[ -])/, "EN $1 ").replace(/^EN-(?=\d)/, "EN ").replace(/ ?([:+/]) ?/g, "$1");
  const m = /^(EN (?:ISO |IEC )?\d+(?:-\d+)*)(?::(\d{4}(?:\+A\d+:\d{4})*))?(?:\/((?:A|AC)\d*:\d{4}))?$/.exec(text);
  return m && !(m[3] && !m[2]) ? { family: m[1], edition: m[2] ?? null, amendment: m[3] ?? null } : null;
}
