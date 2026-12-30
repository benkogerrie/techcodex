import { createHash } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { brief, driftOf, evaluate, sourcesFor, worst } from "../src/lib/freshness.js";
import { SOURCES, collect } from "./freshness/registry.mjs";
import { additional } from "../src/lib/national-sources.mjs";
import { ruleSchema } from "../src/lib/verification/rules.js";
import { plan, issueBody } from "./freshness/watch.mjs";

const now = Date.parse("2026-12-28T12:00:00Z");
const base = { id: "x", covers: "x", official: "https://example.org", snapshotAt: "2026-12-28", maxAgeHours: 48, result: "unchanged", checkedAt: "2026-12-27T12:00:00Z" };
test("status follows the clock, not the build", () => {
  assert.equal(evaluate(base, now).status, "current");
  assert.equal(evaluate(base, now + 24 * 3600000).status, "current");
  assert.equal(evaluate(base, now + 24 * 3600000 + 1000).status, "overdue");
  assert.equal(evaluate({ ...base, result: "changed" }, now).status, "changed_at_source");
  assert.equal(evaluate({ ...base, result: "changed" }, now + 1e10).status, "changed_at_source");
  for (const bad of [{ checkedAt: undefined }, { checkedAt: "x" }, { result: "unverified" }, { checkedAt: "2027-01-01T00:00:00Z" }])
    assert.equal(evaluate({ ...base, ...bad }, now).status, "unverified");
  assert.equal(evaluate({ ...base, result: "not_monitored", checkedAt: undefined }, now).status, "not_monitored");
  assert.equal(worst([{ status: "current" }, { status: "overdue" }, { status: "unverified" }]), "overdue");
  assert.ok(brief(evaluate(base, now + 1e9)).advice && !brief(evaluate(base, now)).advice);
});
test("every dataset has a source with an official route", () => {
  const sources = collect();
  assert.equal(new Set(SOURCES.map(s => s.id)).size, SOURCES.length);
  for (const code of ["NL", "DE", "SE", "HR", "BE", "LV", ...additional]) assert.equal(sources.filter(s => s.country === code).length, 1, code);
  for (const s of sources) {
    assert.ok(s.official?.startsWith("https://") && Number.isFinite(Date.parse(s.snapshotAt)), s.id);
    assert.ok(s.result === "not_monitored" || (s.maxAgeHours > 0 && readdirSync(".github/workflows").includes(s.workflow)), s.id);
  }
  const meta = readdirSync("src/data", { recursive: true }).filter(f => /\.ts$/.test(f)).map(f => readFileSync("src/data/" + f, "utf8")).join("\n");
  for (const s of sources) for (const m of s.modules ?? []) assert.ok(meta.includes('"' + m + '"'), m);
  const slugs = new Set(SOURCES.flatMap(s => s.modules ?? []));
  assert.ok(slugs.size >= 16);
});
test("answers cite the sources they rest on", () => {
  const all = collect(), ids = (tool, args) => sourcesFor(all, tool, args).map(s => s.id);
  for (const rule of ruleSchema.properties.rule.enum) assert.ok(ids("verify_claim", { rule }).length, rule);
  assert.deepEqual(ids("get_article", { module: "eu-ai-act-2024-1689" }), ["ai-act"]);
  assert.deepEqual(ids("get_accreditation_scope", { registration: "L208" }), ["nl-rva"]);
  assert.deepEqual(ids("verify_accreditation_scope", { country: "DE" }), ["de-dakks"]);
  assert.deepEqual(ids("verify_batch", { claims: [{ country: "NL" }, { rule: "data-act-switching" }] }).sort(), ["data-act", "nl-rva"]);
  assert.deepEqual(ids("lookup_substance", {}), ["reach-oel", "reach-candidate-list"]);
  assert.deepEqual(ids("search_codex", { query: "x" }), []);
});
test("changed registrations are recognised regardless of spacing", () => {
  const drift = { added: { count: 0, registrations: [] }, removed: { count: 1, registrations: ["AB 001"] }, changed: { count: 0, registrations: [] } };
  assert.equal(driftOf({ drift }, "ab001"), "removed");
  assert.equal(driftOf({ drift }, "AB 0011"), undefined);
  assert.equal(driftOf({}, "AB 001"), undefined);
});
test("monitor restarts late jobs once and reports real problems only", () => {
  const s = (id, extra) => ({ ...base, id, workflow: id + ".yml", ...extra });
  const late = s("late", { checkedAt: "2026-12-27T06:00:00Z" }), gone = s("gone", { checkedAt: "2026-12-20T00:00:00Z" });
  const changed = s("changed", { result: "changed", note: "New act" }), limit = s("reach-candidate-list", { result: "unverified" });
  const quiet = s("quiet", { result: "not_monitored" }), weekly = s("weekly", { maxAgeHours: 192, checkedAt: "2026-12-24T00:00:00Z" });
  const p = plan([base, late, gone, changed, limit, quiet, weekly].map(x => ({ workflow: "base.yml", ...x })), now);
  assert.deepEqual(p.restart.sort(), ["gone.yml", "late.yml"]);
  assert.deepEqual(p.problems.map(x => x.id), ["gone", "changed", "reach-candidate-list"]);
  assert.match(issueBody(p.problems), /New act/);
});
test("national comparison ignores timestamps and rejects large losses", () => {
  const out = execFileSync("python3", ["-c", `
import sys; sys.path.insert(0,"scripts/freshness"); sys.dont_write_bytecode=True
import national as n
from datetime import datetime, timezone
row=lambda r,**k: dict(reg=r,name="A",city="",link="https://x",rows=[],**k)
old={"records":[row(str(i),checkedAt="1") for i in range(100)]}
same={"records":[row(str(i),checkedAt="2") for i in range(100)]}
assert n.compare(old,same)==([],[],[])
new={"records":[row(str(i)) for i in range(1,101)]}; new["records"][0]["name"]="B"
d=n.compare(old,new); assert d==(["100"],["0"],["1"]),d
assert n.acceptable(old,d)
assert not n.acceptable(old,n.compare(old,{"records":old["records"][:90]}))
it={"records":[row("1",siteCode="A"),row("1",siteCode="B")]}
assert n.compare(it,{"records":it["records"][:1]})==([],["1 B"],[])
t=datetime(2026,12,28,tzinfo=timezone.utc)
assert n.due({},t)==["CZ","DK","ES"]
assert "CZ" not in n.due({"cz-register":{"lastError":{"at":"2026-12-27T00:00:00Z"}}},t)
print("ok")`], { encoding: "utf8" });
  assert.equal(out.trim(), "ok");
});
test("all 27 member routes, module and language coverage, including recent failures", () => {
  const sources = collect();
  assert.equal(new Set(sources.filter(s => s.country).map(s => s.country)).size,27);
  assert.equal(sources.filter(s => s.country && s.id.endsWith("-directory")).length,10);
  // National inspection intervals are read by hand. They must say so. Nothing else may.
  assert.deepEqual(sources.filter(s => !s.workflow || s.result === "not_monitored").map(s => s.id),["inspection-duties-national"]);
  const ids = (tool,args) => sourcesFor(sources,tool,args).map(s => s.id);
  for (const [tool,args] of [["lookup_food_law",{}],["get_section",{module:"eu-food-law"}]])
    assert.deepEqual(ids(tool,args),["food-editions","food-publications"]);
  assert.deepEqual(ids("lookup_inspection_requirements",{}),["workplace-inspections"]);
  for (const args of [{registration:"D-PL-12345"},{language:"DE"},{registrations:["d-pl-12345"]}])
    assert.deepEqual(ids("get_accreditation_scope",args),["de-dakks"]);
  const failed = {...base, workflow:"source-check.yml",lastError:{at:"2026-12-28T11:58:00Z",message:"Timeout"}};
  assert.equal(evaluate(failed,now).status,"unverified");
  assert.equal(evaluate({...failed,result:"changed"},now).status,"changed_at_source");
  assert.equal(evaluate({...base,maxAgeHours:undefined},now).status,"unverified");
  assert.equal(evaluate({...base,result:"unknown"},now).status,"unverified");
  const p = plan([{...failed,checkedAt:"2026-12-22T11:58:00Z"}],now);
  assert.equal(p.restart.length,0);
  assert.equal(p.problems.length,1);
});

test("independent comparisons are evidence for the same failed snapshot only", () => {
  const state = { "fr-register": {result:"unverified", lastError:{at:"2025-12-28T15:34:00Z",message:"HTTP 403"}} };
  const entry = (receipt, result = state) => collect(result, {FR:receipt}, {}).find(s => s.id === "fr-register");
  const receipt = {result:"unchanged", checkedAt:"2025-12-28T15:40:00Z"};
  const raw = readFileSync("data/eu/official/fr.json");
  const matching = {...receipt, records:JSON.parse(raw).records.length, snapshotSha256:createHash("sha256").update(raw).digest("hex")};
  const item = entry(matching);
  assert.match(item.note,/separate check/);
  assert.equal(evaluate(item).status, "unverified");
  assert.equal(item.checkedAt, undefined);
  for (const bad of [{result:"changed"}, {records:0}, {snapshotSha256:"bad"}, {checkedAt:"2025-12-27T00:00:00Z"}, {checkedAt:"2099-01-01T00:00:00Z"}])
    assert.equal(entry({...matching,...bad}).note,undefined);
  assert.equal(entry(matching,{"fr-register":{result:"unchanged"}}).note,undefined);
});

test("official comparison receipts require all inputs and an exact candidate", async () => {
  const {nationalEvidence,frame,nationalCoverage} = await import("./freshness/independent.mjs");

  for (const code of ["FR","IT","LT"]) {
    const raw=readFileSync("data/eu/official/"+code.toLowerCase()+".json");
    const data=JSON.parse(raw);
    const hash=frame(code,data);
    const report={result:"unchanged",startedAt:"2026-01-01T10:01:00Z",checkedAt:"2026-01-01T10:02:00Z",
      records:data.records.length,coverage:nationalCoverage(code,data),
      frameSha256:hash,candidateFrameSha256:hash,candidateSha256:shaFile("data/eu/official/"+code.toLowerCase()+".json"),
      snapshotSha256:shaFile("data/eu/official/"+code.toLowerCase()+".json"),
      checkerSha256:shaFile("scripts/freshness/secondary.py"),
      validatorSha256:shaFile("src/lib/national-sources.mjs"),
      helperSha256:shaFile("scripts/eu/official/fetch_public.py"),
      importerSha256:shaFile("scripts/eu/official/"+code.toLowerCase()+".py"),
      noticesSha256:shaFile("data/eu/review/notices.json")};
    const end=Date.parse(report.checkedAt || report.attemptedAt);
    const bad={result:"unverified",maxAgeHours:192,lastError:{at:"2026-01-01T10:00:00Z",message:"HTTP 500"}};
    const run=(r=report,prior=bad,t=end)=>nationalEvidence(code,raw,prior,r,t);
    const good=run();
    assert.equal(evaluate(good,end).status,"current",code);
    assert.deepEqual(good.lastError,bad.lastError);
    assert.equal(evaluate(good,end+193*3600000).status,"overdue");
    assert.equal(run(report,bad,end-1),bad);
    for(const field of ["frameSha256","candidateFrameSha256","helperSha256","checkerSha256","importerSha256",
                       "validatorSha256","snapshotSha256",...(code==="LT"?["noticesSha256"]:[])])
      assert.equal(run({...report,[field]:"f".repeat(64)}),bad,field);
    for(const prior of [{...bad,result:"changed"},{...bad,lastError:{at:report.checkedAt,message:"Timeout"}},
                        {...bad,lastError:{...bad.lastError,message:"Review changed document"}}])
      assert.equal(run(report,prior),prior);
    const changed=run({...report,result:"changed",candidateFrameSha256:"f".repeat(64)});
    assert.equal(evaluate(changed,end).status,"changed_at_source");
    assert.equal(run({...report,coverage:{}}),bad);
    assert.equal(run({...report,lastError:bad.lastError}),bad);
    const error={result:"unverified",startedAt:report.startedAt,attemptedAt:report.checkedAt,lastError:{at:report.checkedAt,message:"timeout"}};
    assert.equal(evaluate(run(error),end).status,"unverified");
  }
});

test("ECHA membership needs complete source evidence and cannot clear an open difference", async () => {
  const {candidateEvidence,publications} = await import("./freshness/independent.mjs");
  const inputs={snapshot:shaFile("src/data/reach/generated/svhc.json")};
  for (const name of ["candidate.py","svhc_edition.py","swiss_svhc.py","swiss-svhc-pins.json","supplement.py"])
    inputs[name]=shaFile("scripts/freshness/"+name);
  const review=JSON.parse(readFileSync("src/data/reach/reason-evidence.json"));
  const at="2026-01-01T10:02:00Z";
  const report={result:"unchanged",checkedAt:at,attemptedAt:at,comparison:{
    inputs,publications,method:"authority_crosscheck",startedAt:"2026-01-01T10:01:00Z",directEchaTable:"unverified",
    edition:"edition_match",swiss:"unchanged",coverage:{identities:253,reasonsCompared:253,
      rowsWithAdditionalReasons:review.records.length,
      additionalSwissReasons:review.records.flatMap(row=>row.confirmed.flatMap(x=>x.grounds)).length}
  }};
  const prior={result:"unverified",lastError:{at:"2026-01-01T10:00:00Z",message:"HTTP 403"}};
  const verified=candidateEvidence(prior,report);

  assert.equal(verified.result,"unchanged");
  assert.equal(verified.comparison.directEchaTable,"unverified");
  assert.equal(verified.comparison.coverage.identities,253);
  assert.equal(verified.comparison.coverage.rowsWithAdditionalReasons,37);
  assert.equal(verified.comparison.coverage.additionalSwissReasons,59);
  for(const delta of [{coverage:{}},{publications:[]},{swiss:"unverified"},{edition:"changed"},{directEchaTable:"verified"}, {inputs:{}}])
    assert.equal(candidateEvidence(prior,{...report,comparison:{...report.comparison,...delta}}),prior);
  assert.equal(candidateEvidence(report,null).result,"unchanged");
  assert.equal(candidateEvidence({...report,comparison:{}},null).result,"unverified");
  const old={...prior,result:"changed"};
  assert.equal(candidateEvidence(old,report),old);
  const failure={...prior,attemptedAt:report.checkedAt};
  assert.equal(candidateEvidence(failure,report),failure);
});

function shaFile(path){return createHash("sha256").update(readFileSync(path)).digest("hex");}

test("only complete, later inspection checks can recover from timeouts", async () => {
  const {inspectionEvidence,inspectionFiles} = await import("./freshness/independent.mjs");
  const prior={result:"unverified",transientFailuresOnly:true,lastError:{at:"2026-01-01T10:00:00Z"}};
  const at="2026-01-01T10:02:00Z";
  const report={result:"unchanged",checkedAt:at,attemptedAt:at,startedAt:"2026-01-01T10:01:00Z",
    inputs:Object.fromEntries(inspectionFiles.map(path => [path,shaFile(path)])),counts:{unchanged:24}};
  assert.equal(inspectionEvidence(prior,report).result,"unchanged");
  for (const change of [{inputs:{}},{counts:{unchanged:19}},{checkedAt:null},{startedAt:"2026-01-01T09:00:00Z"}])
    assert.equal(inspectionEvidence(prior,{...report,...change}),prior);
  for (const change of [{transientFailuresOnly:false},{result:"changed"}])
    assert.equal(inspectionEvidence({...prior,...change},report).result,change.result ?? "unverified");
});
