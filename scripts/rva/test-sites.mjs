import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveSites } from "./sites.mjs";
import { records } from "../../src/lib/verification/records.js";
import { compactLabelKeys, compactLabelQuery } from "../../src/lib/rva/terms.mjs";

const doc = {
  reg: "I019", lang: "EN", pages: 7,
  sha256: "c01121dcd91f142a843da1a55f8e0af599d8a18df39c5c57d5a40a99ad1a1cb2",
};
const row = (codes, label = "Location") =>
  [5, ["No.", "Methods", label], ["65", "EN 10307", codes], "", []];

test("I019 matches the seven codes only in the reviewed edition", () => {
  const rows = [row("Rid, Bev, Hen, Hee, Din, Ein, HL")];
  const { byRow } = resolveSites(doc, rows);
  assert.equal(byRow.get(0).length, 7);
  assert.deepEqual(byRow.get(0)[1], { code: "Bev", place: "1948 RJ Beverwijk", page: 1 });
  for (const change of [{ reg: "I020" }, { lang: "NL" }, { sha256: "new" }])
    assert.equal(resolveSites({ ...doc, ...change }, rows).byRow.size, 0);
});

test("reviewed I019 claims agree with the independent search legend", () => {
  const entries = records.filter(r => r.registration === doc.reg && r.sha256 === doc.sha256);
  assert.ok(entries.some(r => r.standard === "EN 10307"));
  for (const entry of entries) {
    assert.equal(entry.language, doc.lang);
    const codes = entry.evidence.split(" | ").at(-1);
    const sites = resolveSites(doc, [row(codes)]).byRow.get(0);
    assert.deepEqual(sites.map(s => s.place.replace(/^\d{4} [A-Z]{2} /, "")), entry.sites);
    assert.ok(sites.every(s => s.page === entry.legendPage));
  }
});

test("compact designations keep the complete number and part together", () => {
  const keys = compactLabelKeys(["MM 38100 EN-ISO3452-1", "IEC60001-11"]);
  for (const q of ["EN ISO 3452-1", "iso 3452-1", "IEC 60001-11"])
    assert.ok(keys.has(compactLabelQuery(q)), q);
  for (const q of ["ISO 345", "ISO 3452", "ISO 3452-10", "ISO 3452-2", "IEC 60001-1", "ISO 3452-1:2020"])
    assert.ok(!keys.has(compactLabelQuery(q)), q);
  assert.equal(compactLabelKeys(["ISO", "3452-1", "ISO3452102", "ISO3452-11.2"]).size, 0);
});

test("use each new annex's own code key and component pages", () => {
  const current = {
    ...doc, reg: "I999", lang: "NL", sha256: "new",
    siteLegend: [["A", "1000 AA Eerste", 1], ["B", "2000 BB Tweede", 2]],
  };
  const entry = row("A; B", "Locatie(s)");
  const { groups, byRow } = resolveSites(current, [entry, row(""), entry]);
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].rows, [0, 2]);
  assert.deepEqual(byRow.get(2)[1], { code: "B", place: "2000 BB Tweede", page: 2 });
  assert.equal(byRow.has(1), false);
});

test("do not expand incomplete or ambiguous evidence", () => {
  const bad = ["B", "Bev1", "Bev*", "Bev, missing", "Bev…", "Bev/", ""].map(code => row(code));
  bad.push(row("Bev", "Procedure"), [1, [], [], "", ["Bev"]]);
  assert.equal(resolveSites(doc, bad).byRow.size, 0);
  const duplicate = [["Bev", "1000 AA Eerste", 1], ["Bev", "2000 BB Tweede", 2]];
  assert.equal(resolveSites({ ...doc, siteLegend: duplicate }, [row("Bev")]).groups.length, 0);
  assert.throws(() => resolveSites({ ...doc, siteLegend: [["X", "Unknown", 8]] }, [row("X")]));
});

test("spaces separate complete codes, preserving hyphens, case, page and mobile settings", () => {
  const current = {
    ...doc, reg: "I999", siteLegend: [
      ["H", "5216 TV ’s-Hertogenbosch", 1], ["Oplo", "Op locatie", 1, "on_site"],
      ["Ro", "3087 BM Rotterdam", 1], ["Gr-N", "9723 TV Groningen", 2],
      ["M", "Mobile laboratory", 2, "mobile"],
    ],
  };
  const fields = ["H Oplo", "Ro Gr-N", "Ro, Gr-N M", "Ro gr-N", "Ro Gr N",
    "H Oplo*", "Ro, missing", "Ro,,M", "Ro M M", "M / Ro", "M;", "Ro 1", ""];
  const { byRow } = resolveSites(current, fields.map(f => row(f)));
  assert.deepEqual([...byRow.keys()], [0, 1, 2]);
  assert.deepEqual(byRow.get(0)[1], { code: "Oplo", place: "Op locatie", page: 1, mode: "on_site" });
  assert.deepEqual(byRow.get(1)[1], { code: "Gr-N", place: "9723 TV Groningen", page: 2 });
  assert.equal(byRow.get(2)[2].mode, "mobile");
  assert.throws(() => resolveSites({ ...current, siteLegend: [["X", "Unknown", 2, "assumed"]] }, []));
});

test("an inherited cell or a code printed only in another edition supplies no new key", () => {
  const current = {
    ...doc, reg: "I999", siteMerged: [1],
    siteLegend: [["R", "1000 AA Eerste", 1], ["Hoe", "2000 BB Tweede", 2]],
  };
  const rows = [row("R Hoe"), [5, [], [], "", ["keywords"]], row("R Hoe"), row("")];
  assert.deepEqual([...resolveSites(current, rows).byRow.keys()], [0]);
  const other = { ...current, lang: "NL", siteLegend: [["R","1000 AA Eerste",1], ["Ter","3000 CC Derde",1]] };
  assert.equal(resolveSites(other, rows).byRow.size, 0);
});
