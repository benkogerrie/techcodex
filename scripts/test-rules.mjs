import { test } from "node:test";
import assert from "node:assert/strict";
import { ruleSchema, verifyRule } from "../src/lib/verification/rules.js";

const data = { rule: "data-act-switching", asOf: "2027-01-12" };
const standard = { ...data, switchingCharge: true, limitedTest: false, customBuilt: false };
const machine = { rule: "machinery-application", asOf: "2027-01-19" };
const check = (args, expected) => {
  const x = verifyRule(args);
  assert.equal(x.result, expected, JSON.stringify(args));
  assert.equal(x.asOf, args.asOf);
  assert.ok(x.claim && x.reason && x.checkedAt);
  if (expected !== "not_covered") {
    assert.ok(x.scope);
    assert.ok(x.evidence.length >= 2);
    for (const e of x.evidence) {
      assert.ok(e.citation && e.finding);
      assert.equal(e.url, "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + e.celex);
    }
  }
  return x;
};

test("Data Act distinguishes the scheduled ban from prior capped charges", () => {
  check({ ...standard, asOf: "2025-09-11" }, "contradicted");
  check({ ...standard, asOf: "2027-01-11" }, "contradicted");
  const x = check(standard, "verified");
  assert.equal(x.appliesFrom, data.asOf);
  assert.ok(x.evidence.some(e => e.citation === "Art. 31(3)"));
  check({ ...standard, switchingCharge: false }, "contradicted");
});

test("Data Act exceptions account for distribution and testing, even with other facts omitted", () => {
  check({ ...data, limitedTest: true }, "contradicted");
  check({ ...data, customBuilt: true, broadCatalogue: false }, "contradicted");
  check({ ...standard, customBuilt: true, broadCatalogue: true }, "verified");
  check({ ...data, switchingCharge: true, limitedTest: false, broadCatalogue: true }, "verified");
  assert.deepEqual(check({ ...standard, customBuilt: true }, "conditional").missing, ["broadCatalogue"]);
  assert.deepEqual(check(data, "insufficient_evidence").missing, ["switchingCharge", "limitedTest", "customBuilt", "broadCatalogue"]);
  assert.deepEqual(check({ ...data, switchingCharge: true, customBuilt: false }, "conditional").missing, ["limitedTest"]);
});

test("all 81 partial Data Act inputs agree with every possible completion", () => {
  const keys = ["switchingCharge", "limitedTest", "customBuilt", "broadCatalogue"];
  const inputs = keys.reduce((rows, key) => rows.flatMap(r =>
    [r, { ...r, [key]: true }, { ...r, [key]: false }]), [{}]);
  const complete = inputs.filter(row => Object.keys(row).length === keys.length);
  for (const facts of inputs) {
    const possible = complete.filter(row => Object.keys(facts).every(k => row[k] === facts[k]));
    const outcomes = possible.map(r => r.switchingCharge && !r.limitedTest && (!r.customBuilt || r.broadCatalogue));
    const x = verifyRule({ ...data, ...facts });
    assert.equal(x.result === "verified", outcomes.every(Boolean));
    assert.equal(x.result === "contradicted", !outcomes.some(Boolean));
    assert.equal(x.missing.length > 0, outcomes.includes(true) && outcomes.includes(false));
  }
});

test("Article 54 dates are inclusive, including boundaries and exceptions to the general date", () => {
  const general = check(machine, "contradicted");
  assert.equal(general.evidence.length, 6);
  for (const [date, articles] of [
    ["2023-07-19", ["6(7)", "48", "52"]],
    ["2024-01-20", Array.from({ length: 17 }, (_, i) => String(i + 26))],
    ["2024-07-20", ["6(2)", "6(3)", "6(4)", "6(5)", "6(6)", "6(8)", "6(11)", "47", "53(3)"]],
    ["2026-10-20", ["50(1)"]],
    ["2027-01-20", ["general", "1", "6(1)", "6(9)", "6(10)", "25", "43", "50(2)", "53(1)", "53(2)"]],
  ]) {
    for (const article of articles) {
      const prior = new Date(Date.parse(date) - 86400000).toISOString().slice(0, 10);
      check({ ...machine, article, asOf: prior }, "contradicted");
      assert.equal(check({ ...machine, article, asOf: date }, "verified").appliesFrom, date);
    }
  }
});

test("Article 54 asks for paragraphs and declines unsupported provisions", () => {
  for (const article of ["6", "50", "53"])
    assert.deepEqual(check({ ...machine, article }, "conditional").missing, ["article"]);
  for (const article of ["6(12)", "50(3)", "53(4)", "25b", "55", "4(1)"])
    check({ ...machine, article }, "not_covered");
  check({ ...machine, rule: "other" }, "not_covered");
});

test("strict input, real calendar dates, no implicit false, no cross-rule fields", () => {
  assert.deepEqual(ruleSchema.required, ["rule", "asOf"]);
  for (const bad of [null, [], {}, { ...data, switchingCharge: "false" }, { ...data, customBuilt: null },
    { ...data, limitedTests: false }, { ...data, article: "29" }, { ...machine, limitedTest: false },
    { ...machine, article: 50 }, { ...machine, article: "" }, { ...data, asOf: "2027-02-29" },
    { ...data, asOf: "2026-13-01" }, { ...data, asOf: "2027-01-12T00:00:00Z" }])
    assert.throws(() => verifyRule(bad));
  check({ ...standard, asOf: "2028-02-29" }, "verified");
});
