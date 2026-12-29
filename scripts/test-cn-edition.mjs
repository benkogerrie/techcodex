import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { cnOrder, cnValidity, codesUnder, editionStatus, today } from "../src/lib/cn-edition.js";
import { loadMcpHandler } from "./mcp-bundle.mjs";

const raw = JSON.parse(readFileSync(new URL("../src/data/nace/generated/lookup.json", import.meta.url)));
const editions = { CN2026: raw.cn2026, CN2027: raw.cn2027 };
const at = iso => Date.parse(iso);
const DEC = at("2026-12-29T12:00:00Z"), JAN = at("2027-01-02T12:00:00Z");

test("the edition changes at midnight in Brussels, not in UTC", () => {
  assert.equal(today(at("2026-12-31T22:59:00Z")), "2026-12-31");
  assert.equal(today(at("2026-12-31T23:00:00Z")), "2027-01-01");
  assert.equal(editionStatus("CN2026", "2026-12-31"), "applicable");
  assert.equal(editionStatus("CN2026", "2027-01-01"), "expired");
  assert.equal(editionStatus("CN2027", "2026-12-31"), "not_yet_applicable");
  assert.equal(editionStatus("CN2027", "2028-01-01"), "expired");
});

test("a code that ends says so before and after the change, and names the codes to choose from", () => {
  const before = cnValidity(editions, "CN2026", "85076000", DEC), after = cnValidity(editions, "CN2026", "85076000", JAN);
  assert.equal(before.status, "applicable");
  assert.match(before.warning, /until 2026-12-31.*8507 60 10, 8507 60 90.*not an official successor/);
  assert.equal(after.status, "expired");
  assert.match(after.warning, /ended on 2026-12-31. 8507 60 00 is not in.*Check the regulation.*8507 60 10, 8507 60 90/);
});

test("a new code is not presented as valid before 1 January", () => {
  const before = cnValidity(editions, "CN2027", "85076010", DEC), after = cnValidity(editions, "CN2027", "85076010", JAN);
  assert.equal(before.status, "not_yet_applicable");
  assert.match(before.warning, /applies from 2027-01-01, not on 2026-12-29.*8507 60 00/);
  assert.equal(after.status, "applicable");
  assert.equal(after.warning, undefined);
});

test("an unchanged code carries no false alarm", () => {
  assert.equal(cnValidity(editions, "CN2026", "01012100", DEC).warning, undefined);
  assert.match(cnValidity(editions, "CN2026", "01012100", JAN).warning, /same code is in CN2027/);
  assert.match(cnValidity(editions, "CN2027", "01012100", at("2028-01-05T12:00:00Z")).warning, /holds no later edition/);
});

test("every code that ends has a warning with codes to choose from", () => {
  const gone = Object.keys(raw.cn2026).filter(c => !(c in raw.cn2027));
  assert.ok(gone.length > 0);
  for (const code of gone) {
    const v = cnValidity(editions, "CN2026", code, DEC);
    assert.ok(v.warning && v.otherEditions[0].codesUnderSameSubheading.length, code);
  }
});

test("the applicable edition comes first, and short input is not expanded", () => {
  assert.deepEqual(cnOrder(["CN2026", "CN2027"], DEC), ["CN2026", "CN2027"]);
  assert.deepEqual(cnOrder(["CN2026", "CN2027"], JAN), ["CN2027", "CN2026"]);
  assert.deepEqual(cnOrder(["CN2026", "CN2027"], at("2028-01-05T12:00:00Z")), ["CN2027", "CN2026"]);
  assert.match(cnValidity(editions, "CN2026", "85076000", at("2028-01-05T12:00:00Z")).warning, /CN2027 has ended too/);
  assert.deepEqual(codesUnder(editions, "85"), []);
});

const { handleMcpRequest } = await loadMcpHandler();
async function call(args) {
  const r = await handleMcpRequest(new Request("https://techcodex.org/mcp", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "lookup_classification", arguments: args } }) }));
  return (await r.json()).result;
}
test("the tool passes validity on and explains a missing code", async () => {
  const hit = (await call({ code: "8507 60 00", scheme: "CN2026" })).structuredContent;
  assert.equal(hit.hits[0].validity.appliesUntil, "2026-12-31");
  assert.match(hit.cnNote, /not the text of the CN code/);
  const miss = await call({ code: "8507 60", scheme: "CN2027" });
  assert.equal(miss.isError, true);
  assert.match(JSON.stringify(miss), /8507 60 10, 8507 60 90/);
  assert.equal((await call({ code: "01.11", scheme: "NACE21" })).structuredContent.cnNote, undefined);
});
