// Run after the static export. The document examples are tied to the reviewed editions.
import { test } from "node:test";
import assert from "node:assert/strict";
import { partKeys, partFilter } from "../src/lib/rva/parts.mjs";
import { createDistAssets } from "./assets-fetch.mjs";
import { loadPagesMcp } from "./mcp-bundle.mjs";
const env = { ASSETS: createDistAssets(process.argv[2] || "dist") };
const { onRequest } = await loadPagesMcp();
async function call(name, args) {
  const request = new Request("https://techcodex.org/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc:"2.0", id:1, method:"tools/call", params:{ name, arguments:args } }),
  });
  const reply = await (await onRequest({request, env})).json();
  assert.ok(!reply.error, JSON.stringify(reply.error));
  return reply.result.structuredContent;
}
const eu = args => call("search_eu_accreditations", args);
const get = args => call("get_accreditation_scope", args);
test("A designation stays within a cell and includes its full part and specified edition", () => {
  const keys = partKeys(["1.", "NEN-EN-ISO 6892-2:2020", "EN-ISO3452-1", "ISO 1234-12-3", "en 200-1"]);
  const matches = text => partFilter(text).terms.every(token => keys.has(token));
  for (const text of ["ISO 6892-2", "6892-2", "iso 6892‑2:2020", "EN ISO 3452-1", "1234-12-3"]) assert.ok(matches(text), text);
  for (const text of ["ISO 6892-1", "ISO 6892-2:2021", "ISO 3452-10", "ISO 1234-12", "EN 200-1"]) assert.ok(!matches(text), text);
  assert.deepEqual([...partKeys(["ISO 1234", "-1", "100-500 kN"])], []);
  assert.deepEqual(partFilter("100-500 kN").pageTerms, ["100", "500", "kn"]);
});
test("L208 separates the part from the row number, force and temperature", async t => {
  const registration = "L208";
  const sample = await get({ registration });
  if (sample.registration?.sha256 !== "d986bc522617383c6fb5327c250a1ec8650813b3492265329d6b64d96e3e0384")
    return t.skip("Review the changed L208 edition");
  for (const [part, expected] of [[1, ["1.", "2."]], [2, ["3."]], [3, []], [5, []]]) {
    const standard = "ISO 6892-" + part;
    const result = await get({registration, standard});
    assert.deepEqual(result.results.map(r => r.values[0]), expected);
    const group = (await eu({countries:["NL"], registration, standard})).results[0];
    assert.deepEqual(group.results.map(r => r.values[0]), expected);
    for(const row of group.results) {
      assert.equal(row.referenceMatch, "exact");
      assert.equal(row.kind, "table");
      assert.ok(row.site.includes("Ridderkerk") && row.columns.length === row.values.length);
      assert.equal(row.page, 2);
    }
  }
  assert.equal((await get({ registration, query:"6892-3" })).total, 0);
  assert.equal((await get({ registration, standard:"ISO 6892-1", query:"elevated" })).total, 0);
  assert.equal((await get({ registration, standard:"ISO 6892-2", query:"elevated" })).total, 1);
  assert.equal((await get({ registration, standard:"NEN-EN-ISO 6892-1", limit:1 })).nextOffset, 1);
  assert.equal((await call("find_accredited_companies", {registration,standard:"ISO 6892-3"})).total, 0);
});
test("German keyword evidence flags unconfirmed parts, including with EU search", async t => {
  const registration = "D-PL-18304-01-01";
  const args = {country:"DE", registration};
  const page = await get({...args, query:"6892"});
  if (page.registration?.sha256 !== "ec1fd7fd5f28dd406ea19a5234f0ab523c790b84bf697c8f51c20cbb4fb066af") return t.skip("Review the changed German edition");
  for (const filter of [{standard:"ISO 6892-1"}, {query:"6892-1"}, {standard:"ISO 6892-3"}]) {
    const result = await get({...args, ...filter});
    assert.equal(result.results[0].page, 2);
    assert.equal(result.results[0].referenceMatch, "candidate");
    assert.ok(!result.results[0].matched.includes("1"));
    const group = (await eu({countries:["DE"],registration,...filter})).results[0];
    assert.equal(group.results[0].referenceMatch, "candidate");
    assert.equal(group.results[0].kind, "page_keywords");
  }
});
test("An exact lookup preserves Dutch restriction notices in the EU comparison", async t => {
  const registration = "L611";
  const sample = await get({registration});
  if (!sample.registration?.restricted || !sample.registration.events.some(e => e.label === "Schorsingen"))
    return t.skip("Review revised L611 status");
  const group = (await eu({countries:["NL"], registration})).results[0];
  assert.ok(group.results.length);
  for (const row of group.results) {
    assert.equal(row.restricted, true);
    assert.match(row.status, /Suspension recorded/);
    assert.equal(row.status, group.status);
  }
});
