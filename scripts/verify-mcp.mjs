#!/usr/bin/env node
/**
 * Verify the TechCodex MCP server: JSON-RPC lifecycle, tools, error cases.
 * Bundles the Pages Function handler (no Node fs) and exercises it in-process
 * plus over HTTP. Pass a base URL to also hit a live/preview host:
 *   node scripts/verify-mcp.mjs [baseUrl]
 */
import { readFileSync } from "node:fs";
import http from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createDistAssets } from "./assets-fetch.mjs";
import { bundleMcp, loadMcpHandler, loadPagesMcp } from "./mcp-bundle.mjs";
import { runMetricsSuite } from "./verify-mcp-metrics.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = createDistAssets(join(ROOT, "dist"));
const MCP_ENV = { ASSETS };

const LIVE = process.argv[2] ? process.argv[2].replace(/\/$/, "") : "";

let failed = 0;
function fail(msg, extra) {
  failed++;
  console.error("FAIL", msg, extra ?? "");
}
function ok(msg) {
  console.log("OK", msg);
}

function rpc(method, params, id = 1) {
  const body = { jsonrpc: "2.0", method };
  if (id !== undefined) body.id = id;
  if (params !== undefined) body.params = params;
  return body;
}

async function postHandler(handler, payload, headers = {}) {
  const res = await handler(
    new Request("https://techcodex.org/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: typeof payload === "string" ? payload : JSON.stringify(payload),
    }),
    MCP_ENV,
  );
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { _raw: text };
  }
  return { status: res.status, headers: res.headers, json, text };
}

async function postHttp(url, payload, extraHeaders = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...extraHeaders },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { _raw: text };
  }
  return { status: res.status, headers: res.headers, json, text };
}

function expect(cond, msg, extra) {
  if (cond) ok(msg);
  else fail(msg, extra);
}

function toolPayload(result) {
  if (!result?.structuredContent) {
    const text = result?.content?.[0]?.text;
    if (typeof text === "string") return JSON.parse(text);
    return null;
  }
  return result.structuredContent;
}

async function runSuite(call, label) {
  console.log(`\n== ${label} ==`);

  const init = await call(rpc("initialize", {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "techcodex-verify", version: "0.1.0" },
  }));
  expect(init.status === 200, `${label} initialize HTTP 200`, init.status);
  expect(init.json?.result?.protocolVersion === "2025-03-26", `${label} initialize protocolVersion`);
  expect(init.json?.result?.capabilities?.tools, `${label} initialize tools capability`);
  expect(init.json?.result?.serverInfo?.name === "techcodex", `${label} initialize serverInfo`);
  expect(init.json?.result?.serverInfo?.version === "0.5.0", `${label} initialize serverInfo.version`, init.json?.result?.serverInfo?.version);
  console.log("initialize result:", JSON.stringify(init.json?.result, null, 2));

  const noted = await call({ jsonrpc: "2.0", method: "notifications/initialized", params: {} });
  expect(noted.status === 202 || noted.status === 200, `${label} notifications/initialized`, noted.status);

  const ping = await call(rpc("ping"));
  expect(ping.status === 200 && ping.json?.result && typeof ping.json.result === "object", `${label} ping`);

  const listed = await call(rpc("tools/list"));
  const tools = listed.json?.result?.tools ?? [];
  // The food tool has a separate schema and a dedicated endpoint smoke test.
  const foodTools = tools.filter(t => t.name === "lookup_food_law");
  expect(foodTools.length === 1 && foodTools[0].inputSchema.properties.topic.enum.length === 25,
    `${label} food tool with 25 topics`);
  const names = tools.map((t) => t.name).filter(name => name !== "lookup_food_law").sort();
  expect(listed.status === 200, `${label} tools/list HTTP 200`);
  expect(
    names.join(",") === "compare_accreditation_scopes,find_accredited_companies,find_inspection_duties,get_accreditation_changes,get_accreditation_scope,get_accreditation_status,get_article,get_country_progress,get_data_freshness,get_definition,get_module,get_section,get_verification_coverage,list_modules,lookup_classification,lookup_inspection_requirements,lookup_substance,search_accredited_activities,search_codex,search_eu_accreditations,verify_accreditation_scope,verify_batch,verify_claim",
    `${label} tools/list names`,
    names,
  );
  for (const t of tools) {
    const a = t.annotations || {};
    expect(
      a.readOnlyHint === true &&
        a.destructiveHint === false &&
        a.idempotentHint === true &&
        a.openWorldHint === false,
      `${label} ${t.name} read-only annotations`,
      a,
    );
  }
  const getArticleTool = tools.find((t) => t.name === "get_article");
  expect(/249/.test(getArticleTool?.description || ""), `${label} get_article description 249 articles`);
  expect(/4a/.test(getArticleTool?.description || ""), `${label} get_article description AI Act 4a`);
  expect(/32025R0327/.test(getArticleTool?.description || ""), `${label} get_article description EHDS 32025R0327`);
  console.log("tools/list:", JSON.stringify(tools.map((t) => ({
    name: t.name,
    description: t.description,
    annotations: t.annotations,
  })), null, 2));

  const modules = await call(rpc("tools/call", {
    name: "list_modules",
    arguments: { status: "all" },
  }));
  const moduleData = toolPayload(modules.json?.result);
  expect(!modules.json?.result?.isError, `${label} list_modules not isError`);
  expect(moduleData?.count === 17, `${label} list_modules count`, moduleData?.count);
  expect(moduleData?.techcodex?.version === "0.5.0", `${label} list_modules techcodex.version`, moduleData?.techcodex?.version);
  for (const [slug, section, key, count] of [
    ["eu-nando-notified-bodies", "notified-bodies", "notified_bodies", 523],
    ["nl-bbl-bal-eu-crosswalk", "eu-crosswalk", "eu_crosswalk", 92],
    ["eu-accreditation-ea-rva", "rva-index", "registrations", 819],
  ]) {
    const response = await call(rpc("tools/call", {
      name: "get_section", arguments: { module: slug, section },
    }));
    const payload = toolPayload(response.json?.result);
    expect(payload?.items?.length === count, `${label} ${slug} items`);
    expect(payload?.dataset?.[key]?.length === count, `${label} ${slug} source records`);
    if (key === "notified_bodies") {
      const current = payload.dataset[key].filter(r=>r.legislation_id===162400);
      expect(new Set(current.map(r=>r.nb_number)).size === 66, label + " NANDO machinery entries");
      expect(current.find(r=>r.notification_id===1029553)?.evidence?.warning?.includes("Expired"), label + " conflicting RSS retained");
    }
  }
  const scopeCall = async (name, args) => {
    const reply = await call(rpc("tools/call", {name, arguments: args}));
    expect(!reply.json?.result?.isError, label + " " + name);
    return toolPayload(reply.json?.result);
  };
  for (const country of ["NL", "DE"]) {
    for (const equipment of ["lift", "forklift", "air-receiver", "work-equipment", "crane", "electrical", "fire-protection", "mewp", "fall-protection"]) {
      const {dataset} = await scopeCall("lookup_inspection_requirements", {country, equipment});
      expect(dataset.country === country && dataset.equipment === equipment &&
        dataset.timing && dataset.inspector && dataset.url, label + " inspection " + country + equipment);
    }
  }
  const review = await scopeCall("get_verification_coverage",{});
  expect(review.records.length>=22 && review.rules.includes("data-act-switching"),label+" coverage");
  const pair = await scopeCall("get_article",{module:"eu-data-act-2023-2854",article:"29"});
  expect(pair.relatedArticle.article_number==="31" && pair.article.kind==="section_excerpt",label+" linked exception");
  const switchArgs={rule:"data-act-switching",asOf:"2027-01-12",limitedTest:false,switchingCharge:true};
  const checkRule = await scopeCall("verify_claim",switchArgs);
  expect(checkRule.result==="conditional" && checkRule.evidence[0].celex===pair.consolidationId,label+" Data Act version + missing exception facts");
  const checks=await scopeCall("verify_batch",{claims:[{...switchArgs,customBuilt:false},{...switchArgs,limitedTest:true}]});
  expect(checks.results.map(x=>x.result).join(",")==="verified,contradicted",label+" exception batch");
  const cited=await scopeCall("verify_batch",{claims:["2027-01-19","2027-01-20"].map(asOf=>({rule:"machinery-standard",standard:"EN ISO 13849-1:2015",asOf}))});
  expect(cited.results.map(x=>x.result).join(",")==="verified,insufficient_evidence",label+" machinery standard before and after repeal");
  const shoes=await scopeCall("verify_batch",{claims:["2024-11-10","2024-11-11","2024-11-12"].map(asOf=>({rule:"harmonised-standard",standard:"EN ISO 20345:2011",asOf}))});
  expect(shoes.results.map(x=>x.result).join(",")==="verified,conditional,contradicted",label+" safety footwear standard before, on and after withdrawal");
  const truck={rule:"vehicle-safety",requirement:"event data recorder",category:"N3",stage:"registration"};
  const recorder=await scopeCall("verify_batch",{claims:["2029-01-06","2029-01-07"].map(asOf=>({...truck,asOf}))});
  expect(recorder.results.map(x=>x.result).join(",")==="contradicted,verified",label+" truck event data recorder before and after the registration date");
  const vest={rule:"marine-equipment",item:"lifejackets",row:1};
  const vests=await scopeCall("verify_batch",{claims:["2026-10-10","2026-10-11"].map(asOf=>({...vest,asOf}))});
  expect(vests.results.map(x=>x.result).join(",")==="verified,contradicted",label+" older lifejacket row before and after the last day");
  const outstanding=await scopeCall("verify_accreditation_scope",{country:"NL",registration:"I019",standard:"EN 10307",asOf:"2000-01-01"});
  expect(outstanding.result==="not_covered",label+" no inferred history");
  const fresh=await scopeCall("get_data_freshness",{});
  expect(fresh.count>=30 && fresh.sources.every(s=>s.status && s.official && s.snapshotAt),label+" freshness per source",fresh.sources?.filter(s=>!s.official||!s.snapshotAt));
  const states=await scopeCall("get_country_progress",{});
  expect(states.countries.length===27 && states.lists.length===5 && states.freshness.length===5,label+" country progress for 27 countries");
  const named=states.entries["cra-notifying-authorities"];
  expect(!named || named.total===0 || named.shown.every(e=>e.country && e.name),label+" overview names its entries");
  const ban=(await scopeCall("get_article",{module:"eu-cra-2024-2847",article:"39",compact:true})).article;
  expect(ban.key_points.find(p=>p.paragraph==="4").truncated===true && ban.key_points.find(p=>p.paragraph==="2").truncated===false && /truncated/.test(ban.key_points_note) && /consultancy/.test(ban.verbatim_text),label+" shortened paragraphs are marked");
  expect(!/^None/.test(ban.exemptions_or_carve_outs) && ban.exception_passages.some(p=>p.paragraph==="4" && p.text.includes("shall not preclude the use of assessed products")) && /never concludes/.test(ban.exception_passages_note),label+" exceptions are quoted and never denied");
  const pendingBattery=await scopeCall("get_section",{module:"eu-battery-regulation-2023-1542",section:"conformity-operators"});
  expect(pendingBattery.pendingAmendments?.acts.some(a=>a.celex==="32026R2835" && a.changes[0].appliesFrom==="2027-01-18"),label+" battery answers carry the new turnover limit");
  const pendingEcodesign=await scopeCall("get_section",{module:"eu-espr-2024-1781",section:"timeline"});
  expect(/31 December 2028/.test(pendingEcodesign.pendingAmendments?.acts[0].changes[0].effect),label+" ecodesign dates carry the extension");
  const notifiedBody=(await scopeCall("get_article",{module:"eu-machinery-regulation-2023-1230",article:"25"})).article;
  expect(notifiedBody.unconsolidated_amendment?.amending_act_celex==="32026R2810",label+" machinery article carries the published amendment");
  const czech=await scopeCall("get_country_progress",{country:"cz"});
  expect(czech.country==="CZ" && czech.lists.every(l=>["listed","listed_other_status","no_entry_found","not_verified"].includes(l.outcome) && l.checkedAt && l.official),label+" country progress with outcome, date and source",czech);
  const liftCZ=await scopeCall("find_inspection_duties",{country:"cz",asset:"lift"});
  expect(liftCZ.level==="national_partial" && liftCZ.national[0].source.url.startsWith("https://") && liftCZ.freshness.some(f=>f.source==="inspection-duties-national" && f.status==="not_monitored"),label+" Czech lift duty with source and hand-read label",liftCZ);
  const gapMT=await scopeCall("find_inspection_duties",{country:"MT",asset:"fire-protection"});
  expect(gapMT.level==="not_researched" && gapMT.national.length===0 && /does not mean/.test(gapMT.levels.not_researched),label+" no recorded rule is not a negative finding");
  const liftNL=await scopeCall("find_inspection_duties",{country:"NL",asset:"lift"});
  expect(liftNL.national[0]?.details?.tool==="lookup_inspection_requirements",label+" existing Dutch lift rule is joined");
  const cars=await scopeCall("find_inspection_duties",{asset:"apk"});
  expect(cars.countries.length===27 && cars.countries.every(c=>c.level==="reported"),label+" vehicle tests for 27 countries");
  const law=await scopeCall("get_module",{module:"eu-ai-act-2024-1689"});
  expect(law.freshness?.[0]?.source==="ai-act",label+" module freshness");
  const history=await scopeCall("get_accreditation_changes",{country:"NL"});
  expect(!!history.checkedAt && !!history.retention,label+" change observations");
  const register=await scopeCall("get_accreditation_status",{country:"DE",registration:"D-PL-14119-01-02"});
  expect(register.checkedAt===review.checkedAt.DE,label+" status date");
  const directoryEU=await scopeCall("search_eu_accreditations",{});
  expect(directoryEU.countries.length===27,label+" EU authority directory");
  const across=await scopeCall("search_eu_accreditations",{standard:"ISO 17025",limit:1});
  expect(across.results.length===17 && across.notSearched.length===10 && across.results.every(g=>!g.error && (g.extent || g.total>0 && g.results[0].link.startsWith("https://"))),label+" EU search across indexed authorities");
  const singleEU=await scopeCall("search_eu_accreditations",{countries:["AT"],standard:"17025"});
  const added=await scopeCall("search_eu_accreditations",{countries:["IT","FR","ES","PL"],standard:"ISO 6892-1",limit:1});
  expect(added.results.length===4 && added.results.every(g=>g.recordsSearched>0 && g.scope && g.lookup?.checkedLive===false && g.results[0]?.link.startsWith("https://")),label+" evidence and authority lookups");
  const limited=await scopeCall("search_eu_accreditations",{countries:["IT"],standard:"ISO 6892-3"});
  expect(limited.results[0].total===0 && limited.results[0].extent==="sample" && limited.results[0].warning.includes("inconclusive"),label+" sample no-match safeguard");
  expect(singleEU.results.length===0&&singleEU.notSearched.length===1,label+" coverage is explicit");
  for(const country of ['BE','LV']){
    const sample=await scopeCall("search_eu_accreditations",{countries:[country],registration:country==='LV'?'I-124':'681-PT'});
    expect(sample.results[0].results[0]?.link.startsWith("https://"),label+" register ID source "+country);
  }
  const topic=await scopeCall("search_eu_accreditations",{concept:"water",countries:["DE","LV"],limit:1});
  expect(topic.results.every(g=>g.freshness?.status && g.freshness.checkedAt),label+" register freshness");
  expect(topic.results.some(g=>g.localTerm==="Wasser")&&topic.results.some(g=>g.localTerm==="ūdens"&&g.total>0),label+" translated topic");
  const german = await scopeCall("get_section",{module:"de-dakks-scopes",section:"changes"});
  expect(german?.dataset?.indexed>7000,label+" German scope coverage");
  const deCompanies = await scopeCall("find_accredited_companies",{country:"DE",standard:"ISO 17025",limit:2});
  const registrations=deCompanies.results.map(x=>x.registration.reg);
  expect(registrations.length===2&&deCompanies.results.every(x=>x.registration.status==="A"),label+" active German companies");
  const dePage=await scopeCall("get_accreditation_scope",{country:"DE",registration:registrations[0],limit:1});
  expect(dePage.results[0].link.includes("#page=1")&&dePage.checkedAt===german.dataset.checkedAt,label+" DAkkS evidence");
  const deSearch=await scopeCall("search_accredited_activities",{country:"DE",query:"ISO",standard:"17025",limit:1});
  expect(deSearch.total>0&&deSearch.results[0].link.startsWith("https://www.dakks.de/"),label+" DAkkS method");
  const deCompare=await scopeCall("compare_accreditation_scopes",{country:"DE",registrations,limit:1});
  expect(deCompare.scopes.length===2&&deCompare.sharedNumbers.includes("17025"),label+" DAkkS shared references");
  const changes = await scopeCall("get_section",{module:"nl-rva-scopes",section:"changes"});
  expect(changes?.dataset?.checkedAt && changes.dataset.editions>0,label+" RvA update");
  const directory = await scopeCall("get_section",{module:"nl-rva-scopes",section:"overview"});
  const [reg1,reg2]=directory.items.slice(0,2).map(row=>row.id);
  const lab = await scopeCall("get_accreditation_scope", {registration:reg1, limit:1});
  expect(lab?.registration?.reg===reg1 && lab?.results?.length===1,label+" scope page");
  const activities=await scopeCall("search_accredited_activities",{registration:reg1,limit:1});
  expect(activities?.results?.[0]?.link.includes("#page="),label+" scope source");
  const companies=await scopeCall("find_accredited_companies",{registration:reg1});
  expect(companies?.results?.[0]?.registration.reg===reg1,label+" scope company");
  const compare=await scopeCall("compare_accreditation_scopes",{registrations:[reg1,reg2]});
  expect(compare?.scopes?.length===2,label+" scope comparison");
  for (const [name,args] of [["get_accreditation_scope",{registration:"../L106"}],
      ["search_accredited_activities",{}],["find_accredited_companies",{query:"a",limit:999}],
      ["compare_accreditation_scopes",{registrations:["L106","L 106"]}]]) {
    const bad=await call(rpc("tools/call",{name,arguments:args}));
    expect(bad.json?.error?.code===-32602,label+" invalid "+name);
  }
  const machinery = moduleData?.modules?.find((m) => m.slug === "eu-machinery-regulation-2023-1230");
  expect(machinery?.status === "live", `${label} list_modules machinery live`);
  expect(machinery?.celex === "32023R1230", `${label} list_modules CELEX`, machinery?.celex);
  expect(
    machinery?.consolidationId === "02023R1230-20260727",
    `${label} list_modules consolidation`,
    machinery?.consolidationId,
  );
  expect(machinery?.effectiveDate === "2027-01-20", `${label} list_modules effectiveDate`);
  expect(typeof machinery?.html === "string" && machinery.html.endsWith("/modules/eu-machinery-regulation-2023-1230"), `${label} list_modules html`);
  expect(machinery?.md?.endsWith(".md") && machinery?.json?.endsWith(".json"), `${label} list_modules md/json`);
  const planned = moduleData?.modules?.filter((m) => m.status === "planned") ?? [];
  expect(planned.length === 0, `${label} list_modules planned count`, planned.length);
  const reach = moduleData?.modules?.find((m) => m.slug === "eu-reach-svhc-oel");
  expect(reach?.status === "live", `${label} list_modules reach live`);
  expect(reach?.id === "eu-reach-svhc-oel", `${label} list_modules reach id`);
  expect(reach?.celex === "32006R1907", `${label} list_modules reach celex`, reach?.celex);
  expect(reach?.consolidationId === "02006R1907-20260622", `${label} list_modules reach consolidation`, reach?.consolidationId);
  const nace = moduleData?.modules?.find((m) => m.slug === "eu-nace-rev-2-1-hs-cn");
  expect(nace?.status === "live", `${label} list_modules nace live`);
  expect(nace?.id === "eu-nace-hs-cn", `${label} list_modules nace id`);
  const aiAct = moduleData?.modules?.find((m) => m.slug === "eu-ai-act-2024-1689");
  expect(aiAct?.status === "live", `${label} list_modules ai-act live`);
  expect(aiAct?.id === "eu-ai-act-2024-1689", `${label} list_modules ai-act id`);
  expect(aiAct?.celex === "32024R1689", `${label} list_modules ai-act celex`, aiAct?.celex);
  expect(
    aiAct?.consolidationId === "02024R1689-20260727",
    `${label} list_modules ai-act consolidation`,
    aiAct?.consolidationId,
  );
  const cra = moduleData?.modules?.find((m) => m.slug === "eu-cra-2024-2847");
  expect(cra?.status === "live", `${label} list_modules cra live`);
  expect(cra?.id === "eu-cra-2024-2847", `${label} list_modules cra id`);
  expect(cra?.celex === "32024R2847", `${label} list_modules cra celex`, cra?.celex);
  expect(
    cra?.consolidationId === "02024R2847-20241120",
    `${label} list_modules cra consolidation`,
    cra?.consolidationId,
  );
  expect(cra?.effectiveDate === "2027-12-11", `${label} list_modules cra effectiveDate`);
  const battery = moduleData?.modules?.find((m) => m.slug === "eu-battery-regulation-2023-1542");
  expect(battery?.status === "live", `${label} list_modules battery live`);
  expect(battery?.id === "eu-battery-regulation-2023-1542", `${label} list_modules battery id`);
  expect(battery?.celex === "32023R1542", `${label} list_modules battery celex`, battery?.celex);
  expect(
    battery?.consolidationId === "02023R1542-20261111",
    `${label} list_modules battery consolidation`,
    battery?.consolidationId,
  );
  expect(battery?.effectiveDate === "2024-02-18", `${label} list_modules battery effectiveDate`);
  const nis2 = moduleData?.modules?.find((m) => m.slug === "eu-nis2-directive-2022-2555");
  expect(nis2?.status === "live", `${label} list_modules nis2 live`);
  expect(nis2?.id === "eu-nis2-directive-2022-2555", `${label} list_modules nis2 id`);
  expect(nis2?.celex === "32022L2555", `${label} list_modules nis2 celex`, nis2?.celex);
  expect(
    nis2?.consolidationId === "02022L2555-20221227",
    `${label} list_modules nis2 consolidation`,
    nis2?.consolidationId,
  );
  expect(nis2?.effectiveDate === "2024-10-18", `${label} list_modules nis2 effectiveDate`);
  const espr = moduleData?.modules?.find((m) => m.slug === "eu-espr-2024-1781");
  expect(espr?.status === "live", `${label} list_modules espr live`);
  expect(espr?.id === "eu-espr-2024-1781", `${label} list_modules espr id`);
  expect(espr?.celex === "32024R1781", `${label} list_modules espr celex`, espr?.celex);
  expect(
    espr?.consolidationId === "02024R1781-20240628",
    `${label} list_modules espr consolidation`,
    espr?.consolidationId,
  );
  expect(espr?.effectiveDate === "2024-07-18", `${label} list_modules espr effectiveDate`);
  const rohsPpwr = moduleData?.modules?.find((m) => m.slug === "eu-rohs-2011-65-ppwr-2025-40");
  expect(rohsPpwr?.status === "live", `${label} list_modules rohs-ppwr live`);
  expect(rohsPpwr?.id === "eu-rohs-2011-65-ppwr-2025-40", `${label} list_modules rohs-ppwr id`);
  expect(rohsPpwr?.celex === "32011L0065", `${label} list_modules rohs-ppwr celex`, rohsPpwr?.celex);
  expect(
    rohsPpwr?.consolidationId === "02011L0065-20260701",
    `${label} list_modules rohs-ppwr consolidation`,
    rohsPpwr?.consolidationId,
  );
  expect(rohsPpwr?.effectiveDate === "2011-07-21", `${label} list_modules rohs-ppwr effectiveDate`);
  const dataAct = moduleData?.modules?.find((m) => m.slug === "eu-data-act-2023-2854");
  expect(dataAct?.status === "live", `${label} list_modules data-act live`);
  expect(dataAct?.id === "eu-data-act-2023-2854", `${label} list_modules data-act id`);
  expect(dataAct?.celex === "32023R2854", `${label} list_modules data-act celex`, dataAct?.celex);
  expect(
    dataAct?.consolidationId === "32023R2854",
    `${label} list_modules data-act consolidation`,
    dataAct?.consolidationId,
  );
  expect(dataAct?.effectiveDate === "2024-01-11", `${label} list_modules data-act effectiveDate`);
  console.log("list_modules:", JSON.stringify({
    count: moduleData?.count,
    modules: moduleData?.modules?.map((m) => ({
      slug: m.slug,
      status: m.status,
      version: m.version,
      celex: m.celex,
      consolidationId: m.consolidationId,
      effectiveDate: m.effectiveDate,
      html: m.html,
      md: m.md,
      json: m.json,
    })),
  }, null, 2));

  const liveOnly = await call(rpc("tools/call", {
    name: "list_modules",
    arguments: { status: "live" },
  }));
  const liveData = toolPayload(liveOnly.json?.result);
  expect(liveData?.modules?.every((m) => m.status === "live"), `${label} list_modules status=live`);

  const got = await call(rpc("tools/call", {
    name: "get_module",
    arguments: { module: "eu-machinery-regulation-2023-1230" },
  }));
  const gotData = toolPayload(got.json?.result);
  expect(gotData?.module?.title?.includes("2023/1230"), `${label} get_module title`);
  expect(Array.isArray(gotData?.module?.sections) && gotData.module.sections.length >= 9, `${label} get_module sections`);
  expect(gotData?.module?.sections?.some((s) => s.slug === "articles"), `${label} get_module has articles section`);
  expect(Array.isArray(gotData?.module?.articles) && gotData.module.articles.length === 59, `${label} get_module 59 articles`);
  expect(gotData?.module?.consolidationId === "02023R1230-20260727", `${label} get_module consolidationId`);
  console.log("get_module:", JSON.stringify({
    id: gotData?.module?.id,
    slug: gotData?.module?.slug,
    status: gotData?.module?.status,
    version: gotData?.module?.version,
    celex: gotData?.module?.celex,
    consolidationId: gotData?.module?.consolidationId,
    effectiveDate: gotData?.module?.effectiveDate,
    sectionCount: gotData?.module?.sections?.length,
    sections: gotData?.module?.sections?.map((s) => s.slug),
  }, null, 2));

  const section = await call(rpc("tools/call", {
    name: "get_section",
    arguments: {
      module: "eu-machinery-regulation-2023-1230",
      section: "definitions",
    },
  }));
  const sectionData = toolPayload(section.json?.result);
  expect(sectionData?.section?.slug === "definitions", `${label} get_section slug`);
  expect(sectionData?.section?.citations?.includes("Article 3"), `${label} get_section citation`);
  expect(
    sectionData?.section?.consolidationId === "02023R1230-20260727",
    `${label} get_section consolidationId`,
  );
  expect(
    sectionData?.section?.officialSource?.url?.includes("CELEX:02023R1230-20260727"),
    `${label} get_section official source`,
  );
  expect(sectionData?.section?.canonical?.includes("/definitions"), `${label} get_section canonical`);
  expect(Array.isArray(sectionData?.items) && sectionData.items.length === 38, `${label} get_section 38 definitions`);
  console.log("get_section:", JSON.stringify({
    title: sectionData?.section?.title,
    citations: sectionData?.section?.citations,
    consolidationId: sectionData?.section?.consolidationId,
    officialSource: sectionData?.section?.officialSource,
    canonical: sectionData?.section?.canonical,
    html: sectionData?.section?.html,
    md: sectionData?.section?.md,
    json: sectionData?.section?.json,
    itemCount: sectionData?.items?.length,
    blockCount: sectionData?.blocks?.length,
  }, null, 2));

  const search = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "self-evolving", limit: 8 },
  }));
  const searchData = toolPayload(search.json?.result);
  expect(searchData?.count >= 1, `${label} search_codex hits`, searchData?.count);
  const annexHit = searchData?.hits?.find((h) => h.kind === "annex" || h.section?.slug === "annex-i");
  expect(Boolean(annexHit), `${label} search_codex finds annex I`);
  expect(annexHit?.officialSource?.url, `${label} search_codex official source`);
  expect(annexHit?.consolidationId === "02023R1230-20260727", `${label} search_codex consolidationId`);
  console.log("search_codex:", JSON.stringify({
    query: searchData?.query,
    count: searchData?.count,
    hits: searchData?.hits?.map((h) => ({
      kind: h.kind,
      score: h.score,
      title: h.title,
      citation: h.citation,
      consolidationId: h.consolidationId,
      snippet: h.snippet,
      html: h.html,
    })),
  }, null, 2));

  const defSearch = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "substantial modification" },
  }));
  const defData = toolPayload(defSearch.json?.result);
  const defHit = defData?.hits?.find((h) => /substantial modification/i.test(h.title) || /substantial modification/i.test(h.snippet));
  expect(Boolean(defHit), `${label} search_codex finds substantial modification`);

  const artSearch = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "25a", limit: 10 },
  }));
  const artSearchData = toolPayload(artSearch.json?.result);
  const art25aHit = artSearchData?.hits?.find((h) => h.kind === "article" && /25a/i.test(h.title + h.citation + (h.html || "")));
  expect(Boolean(art25aHit), `${label} search_codex finds Article 25a`, artSearchData?.hits?.slice(0, 3));
  expect(art25aHit?.html?.includes("/articles/article-25a"), `${label} search_codex Article 25a URL`);
  expect(art25aHit?.consolidationId === "02023R1230-20260727", `${label} search_codex article consolidationId`);

  const crisisSearch = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "crisis-relevant goods", limit: 8 },
  }));
  const crisisData = toolPayload(crisisSearch.json?.result);
  const crisisHit = crisisData?.hits?.find((h) => h.kind === "definition" && /crisis-relevant/i.test(h.title));
  expect(Boolean(crisisHit), `${label} search_codex finds crisis-relevant goods`);

  const article3 = await call(rpc("tools/call", {
    name: "get_article",
    arguments: { module: "eu-machinery-regulation-2023-1230", article: "3" },
  }));
  const article3Data = toolPayload(article3.json?.result);
  expect(!article3.json?.result?.isError, `${label} get_article 3 not isError`);
  expect(article3Data?.article?.article_number === "3", `${label} get_article 3 number`);
  expect(typeof article3Data?.article?.verbatim_text === "string" && article3Data.article.verbatim_text.includes("machinery"), `${label} get_article 3 verbatim`);
  expect(article3Data?.consolidationId === "02023R1230-20260727" || article3Data?.article?.consolidationId === "02023R1230-20260727", `${label} get_article 3 consolidationId`);
  expect(String(article3Data?.officialSource?.url || article3Data?.article?.officialSource?.url || "").includes("02023R1230-20260727"), `${label} get_article 3 EUR-Lex`);
  expect(article3Data?.html?.includes("/articles/article-3") || article3Data?.article?.html?.includes("/articles/article-3"), `${label} get_article 3 canonical URL`);

  const article25a = await call(rpc("tools/call", {
    name: "get_article",
    arguments: { module: "eu-machinery-regulation-2023-1230", article: "25a" },
  }));
  const article25aData = toolPayload(article25a.json?.result);
  expect(article25aData?.article?.article_number === "25a", `${label} get_article 25a`);
  expect(article25aData?.article?.inserted_by === "M1" || /M1/.test(JSON.stringify(article25aData?.article ?? {})), `${label} get_article 25a inserted_by`);

  const article54 = await call(rpc("tools/call", {
    name: "get_article",
    arguments: { module: "eu-machinery-regulation-2023-1230", article: "54" },
  }));
  const article54Data = toolPayload(article54.json?.result);
  const staged=await scopeCall("verify_claim",{rule:"machinery-application",article:"50(1)",asOf:"2026-10-20"});
  expect(staged.result==="verified" && staged.evidence[0].celex===article54Data.article.consolidationId,label+" Machinery schedule pin");
  expect(article54Data?.article?.article_number === "54", `${label} get_article 54`);
  expect(String(article54Data?.article?.verbatim_text || "").includes("20 January 2027"), `${label} get_article 54 date`);

  const article4a = await call(rpc("tools/call", {
    name: "get_article",
    arguments: { module: "eu-ai-act-2024-1689", article: "4a" },
  }));
  const article4aData = toolPayload(article4a.json?.result);
  expect(!article4a.json?.result?.isError, `${label} get_article AI Act 4a not isError`, article4a.json?.result);
  expect(article4aData?.article?.article_number === "4a", `${label} get_article AI Act 4a number`);
  expect(
    String(article4aData?.article?.inserted_by || "").includes("32026R1744") ||
      /32026R1744/.test(JSON.stringify(article4aData?.article?.amended_by ?? [])),
    `${label} get_article AI Act 4a Digital Omnibus 32026R1744`,
    article4aData?.article?.inserted_by,
  );
  expect(
    article4aData?.article?.preceding_consolidation_marker === "M1" ||
      /M1/.test(JSON.stringify(article4aData?.article ?? {})),
    `${label} get_article AI Act 4a M1 marker`,
  );
  expect(
    String(article4aData?.article?.verbatim_text || "").includes("bias detection"),
    `${label} get_article AI Act 4a verbatim`,
  );
  expect(
    article4aData?.consolidationId === "02024R1689-20260727" ||
      article4aData?.article?.consolidationId === "02024R1689-20260727",
    `${label} get_article AI Act 4a consolidation`,
  );

  const article4aAlias = await call(rpc("tools/call", {
    name: "get_article",
    arguments: { module: "eu-ai-act-2024-1689", article: "Article 4a" },
  }));
  expect(
    toolPayload(article4aAlias.json?.result)?.article?.article_number === "4a",
    `${label} get_article AI Act "Article 4a" alias`,
  );

  const article75a = await call(rpc("tools/call", {
    name: "get_article",
    arguments: { module: "eu-ai-act-2024-1689", article: "75a" },
  }));
  const article75aData = toolPayload(article75a.json?.result);
  expect(article75aData?.article?.article_number === "75a", `${label} get_article AI Act 75a`);
  expect(
    String(article75aData?.article?.inserted_by || "").includes("32026R1744") ||
      /32026R1744/.test(JSON.stringify(article75aData?.article?.amended_by ?? [])),
    `${label} get_article AI Act 75a 32026R1744`,
  );
  expect(
    String(article75aData?.article?.verbatim_text || "").includes("AI Office"),
    `${label} get_article AI Act 75a verbatim`,
  );

  const articleAi5 = await call(rpc("tools/call", {
    name: "get_article",
    arguments: { module: "eu-ai-act-2024-1689", article: "5" },
  }));
  const articleAi5Data = toolPayload(articleAi5.json?.result);
  expect(articleAi5Data?.article?.article_number === "5", `${label} get_article AI Act 5`);
  expect(
    /32026R1744/.test(JSON.stringify(articleAi5Data?.article ?? {})),
    `${label} get_article AI Act 5 Digital Omnibus markers`,
  );
  expect(
    String(articleAi5Data?.article?.verbatim_text || "").includes("prohibited"),
    `${label} get_article AI Act 5 verbatim`,
  );
  const art5App = JSON.stringify(articleAi5Data?.article?.application_dates ?? {});
  expect(/2026-12-02/.test(art5App) || /ba/.test(art5App), `${label} get_article AI Act 5 application exceptions`);

  const cra13 = await call(rpc("tools/call", {
    name: "get_article",
    arguments: { module: "eu-cra-2024-2847", article: "13" },
  }));
  const cra13Data = toolPayload(cra13.json?.result);
  expect(!cra13.json?.result?.isError, `${label} get_article CRA 13 not isError`);
  expect(cra13Data?.article?.article_number === "13", `${label} get_article CRA 13 number`);
  const cra13Ua = cra13Data?.article?.unconsolidated_amendment;
  expect(cra13Ua?.amending_act_celex === "32025R0327", `${label} get_article CRA 13 EHDS celex`, cra13Ua);
  expect(/104/.test(String(cra13Ua?.amending_provision || "")), `${label} get_article CRA 13 Art. 104`);
  expect(/13\(4\)/.test(String(cra13Ua?.effect || "")), `${label} get_article CRA 13 replaces 13(4)`);
  expect(
    typeof cra13Ua?.replacement_text_verbatim === "string" && cra13Ua.replacement_text_verbatim.length > 20,
    `${label} get_article CRA 13 replacement_text_verbatim`,
  );
  expect(
    typeof cra13Data?.article?.verbatim_text === "string" &&
      cra13Data.article.verbatim_text !== cra13Ua?.replacement_text_verbatim,
    `${label} get_article CRA 13 pinned verbatim distinct from EHDS replacement`,
  );
  expect(/interpretation/i.test(String(cra13Ua?.amending_act_application || "")), `${label} get_article CRA 13 interpretation note`);
  expect(
    cra13Data?.consolidationId === "02024R2847-20241120" ||
      cra13Data?.article?.consolidationId === "02024R2847-20241120",
    `${label} get_article CRA 13 consolidation`,
  );

  const cra31 = await call(rpc("tools/call", {
    name: "get_article",
    arguments: { module: "eu-cra-2024-2847", article: "31" },
  }));
  const cra31Data = toolPayload(cra31.json?.result);
  const cra31Ua = cra31Data?.article?.unconsolidated_amendment;
  expect(cra31Data?.article?.article_number === "31", `${label} get_article CRA 31`);
  expect(cra31Ua?.amending_act_celex === "32025R0327", `${label} get_article CRA 31 EHDS celex`);
  expect(/31\(3\)/.test(String(cra31Ua?.effect || "")), `${label} get_article CRA 31 replaces 31(3)`);
  expect(typeof cra31Ua?.replacement_text_verbatim === "string", `${label} get_article CRA 31 replacement_text_verbatim`);

  const cra32 = await call(rpc("tools/call", {
    name: "get_article",
    arguments: { module: "eu-cra-2024-2847", article: "32" },
  }));
  const cra32Data = toolPayload(cra32.json?.result);
  const cra32Ua = cra32Data?.article?.unconsolidated_amendment;
  expect(cra32Data?.article?.article_number === "32", `${label} get_article CRA 32`);
  expect(cra32Ua?.amending_act_celex === "32025R0327", `${label} get_article CRA 32 EHDS celex`);
  expect(/32\(5a\)/.test(String(cra32Ua?.effect || "")), `${label} get_article CRA 32 inserts 32(5a)`);
  expect(
    typeof cra32Ua?.inserted_text_verbatim === "string" && /5a/.test(cra32Ua.inserted_text_verbatim),
    `${label} get_article CRA 32 inserted_text_verbatim`,
  );
  expect(/interpretation/i.test(String(cra32Ua?.amending_act_application || "")), `${label} get_article CRA 32 interpretation note`);

  const def1 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-machinery-regulation-2023-1230", definition: "1" },
  }));
  const def1Data = toolPayload(def1.json?.result);
  expect(!def1.json?.result?.isError, `${label} get_definition 1 not isError`);
  expect(def1Data?.definition?.term === "machinery", `${label} get_definition 1 term`);
  expect(typeof def1Data?.definition?.verbatim === "string" && def1Data.definition.verbatim.includes("drive system"), `${label} get_definition 1 verbatim`);
  expect(def1Data?.consolidationId === "02023R1230-20260727", `${label} get_definition 1 consolidationId`);
  expect(String(def1Data?.officialSource?.url || "").includes("02023R1230-20260727"), `${label} get_definition 1 EUR-Lex`);
  expect(def1Data?.canonical?.includes("/definitions"), `${label} get_definition 1 URL`);

  const defTerm = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-machinery-regulation-2023-1230", definition: "machinery" },
  }));
  expect(toolPayload(defTerm.json?.result)?.definition?.number === 1, `${label} get_definition by term`);

  const defSlug = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-machinery-regulation-2023-1230", definition: "crisis-relevant-goods" },
  }));
  const defSlugData = toolPayload(defSlug.json?.result);
  expect(defSlugData?.definition?.number === 37, `${label} get_definition by slug`);
  expect(defSlugData?.definition?.inserted_by === "M1", `${label} get_definition 37 M1`);

  const naceModule = await call(rpc("tools/call", {
    name: "get_module",
    arguments: { module: "eu-nace-rev-2-1-hs-cn" },
  }));
  const naceMod = toolPayload(naceModule.json?.result);
  expect(naceMod?.module?.status === "live", `${label} get_module nace live`);
  expect(naceMod?.module?.derivedCrosswalk === true, `${label} get_module nace derivedCrosswalk`);
  expect(naceMod?.module?.classifications?.nace21?.total === 1047, `${label} get_module nace 1047 codes`);
  const naceSections = (naceMod?.module?.sections ?? []).map((s) => s.slug);
  expect(
    ["overview", "nace-rev-2-1", "nace-correspondence", "cn-hs-crosswalk"].every((s) => naceSections.includes(s)),
    `${label} get_module nace sections`,
    naceSections,
  );

  const naceHier = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-nace-rev-2-1-hs-cn", section: "nace-rev-2-1" },
  }));
  const naceHierData = toolPayload(naceHier.json?.result);
  expect(naceHierData?.items?.length === 1047, `${label} get_section nace hierarchy 1047`, naceHierData?.items?.length);
  expect(naceHierData?.section?.source?.url?.includes("CELEX:02006R1893-20250101"), `${label} get_section nace EUR-Lex`);

  const naceSearch = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "01.11", module: "eu-nace-rev-2-1-hs-cn", limit: 8 },
  }));
  const naceSearchData = toolPayload(naceSearch.json?.result);
  expect(naceSearchData?.count >= 1, `${label} search_codex nace 01.11`, naceSearchData?.count);
  const naceHit = naceSearchData?.hits?.find((h) => h.module?.slug === "eu-nace-rev-2-1-hs-cn");
  expect(Boolean(naceHit), `${label} search_codex hits Module 3`);

  const lookCn = await call(rpc("tools/call", {
    name: "lookup_classification",
    arguments: { code: "0101 21 00", scheme: "CN2026" },
  }));
  const lookCnData = toolPayload(lookCn.json?.result);
  expect(!lookCn.json?.result?.isError, `${label} lookup CN 2026 not isError`);
  const cnHit = lookCnData?.hits?.[0];
  const cnGoods = cnHit?.goods?.[0] ?? cnHit;
  expect(cnGoods?.cpa22Code === "01.43.01" || cnHit?.goods?.[0]?.cpa22Code === "01.43.01", `${label} lookup CN 0101 21 00 CPA`, JSON.stringify(cnHit)?.slice(0, 400));
  expect(
    lookCnData?.hits?.some((h) => h.goods?.some((g) => g.nace21Class === "01.43" && g.derived === true && g.naceLinkMethod === "structural_class_identity")),
    `${label} lookup CN derived NACE 01.43`,
  );

  const lookNace = await call(rpc("tools/call", {
    name: "lookup_classification",
    arguments: { code: "01.11", scheme: "NACE21" },
  }));
  const lookNaceData = toolPayload(lookNace.json?.result);
  expect(lookNaceData?.hits?.[0]?.code === "01.11", `${label} lookup NACE 01.11`);
  expect(/cereals/i.test(lookNaceData?.hits?.[0]?.heading || ""), `${label} lookup NACE 01.11 heading`);

  const lookFallback = await call(rpc("tools/call", {
    name: "lookup_classification",
    arguments: { code: "03.00.11", scheme: "CPA22" },
  }));
  const lookFb = toolPayload(lookFallback.json?.result);
  const fbLink = lookFb?.hits?.[0]?.naceLink;
  expect(fbLink?.naceLinkMethod === "structural_ancestor", `${label} lookup 03.00.11 structural_ancestor`, fbLink);
  expect(fbLink?.nace21Nearest === "03", `${label} lookup 03.00.11 nearest 03`);

  const look72 = await call(rpc("tools/call", {
    name: "lookup_classification",
    arguments: { code: "72.30.00", scheme: "CPA22" },
  }));
  const look72Data = toolPayload(look72.json?.result);
  expect(look72Data?.hits?.[0]?.naceLink?.nace21Nearest === "72", `${label} lookup 72.30.00 nearest 72`);
  expect(look72Data?.hits?.[0]?.naceLink?.naceLinkMethod === "structural_ancestor", `${label} lookup 72.30.00 ancestor`);

  const lookUnmapped = await call(rpc("tools/call", {
    name: "lookup_classification",
    arguments: { code: "46.89", scheme: "NACE21" },
  }));
  const lookU = toolPayload(lookUnmapped.json?.result);
  const uCorr = lookU?.hits?.[0]?.correspondence ?? [];
  expect(uCorr.some((r) => r.flags?.unmapped || r.cardinalityRev21ToRev2 === "1:0"), `${label} lookup 46.89 unmapped`);

  const missingLookup = await call(rpc("tools/call", {
    name: "lookup_classification",
    arguments: {},
  }));
  expect(missingLookup.json?.error?.code === -32602, `${label} lookup missing code -32602`);

  const unknownLookup = await call(rpc("tools/call", {
    name: "lookup_classification",
    arguments: { code: "not-a-code", scheme: "NACE21" },
  }));
  expect(unknownLookup.json?.result?.isError === true, `${label} lookup unknown code isError`);

  const reachMod = await call(rpc("tools/call", {
    name: "get_module",
    arguments: { module: "eu-reach-svhc-oel" },
  }));
  const reachModData = toolPayload(reachMod.json?.result);
  expect(reachModData?.module?.status === "live", `${label} get_module reach live`);
  expect(reachModData?.module?.svhc?.entries === 253, `${label} get_module reach 253 SVHC`, reachModData?.module?.svhc);
  expect(reachModData?.module?.svhc?.latestInclusionDate === "2026-02-04", `${label} get_module reach latest inclusion`);
  expect(reachModData?.module?.svhc?.latestDecision === "D(2025)7771-DC", `${label} get_module reach decision`);
  const reachSections = (reachModData?.module?.sections ?? []).map((s) => s.slug);
  expect(
    ["overview", "svhc-candidate-list", "occupational-exposure-limits"].every((s) => reachSections.includes(s)),
    `${label} get_module reach sections`,
    reachSections,
  );

  const reachSvhc = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-reach-svhc-oel", section: "svhc-candidate-list" },
  }));
  const reachSvhcData = toolPayload(reachSvhc.json?.result);
  expect(reachSvhcData?.items?.length === 253, `${label} get_section SVHC 253`, reachSvhcData?.items?.length);
  expect(reachSvhcData?.section?.source?.url?.includes("CELEX:02006R1907-20260622"), `${label} get_section SVHC EUR-Lex`);

  const reachOel = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-reach-svhc-oel", section: "occupational-exposure-limits" },
  }));
  const reachOelData = toolPayload(reachOel.json?.result);
  expect(reachOelData?.items?.length === 202, `${label} get_section OEL 202`, reachOelData?.items?.length);

  const hexSearch = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "n-hexane", module: "eu-reach-svhc-oel", limit: 8 },
  }));
  const hexSearchData = toolPayload(hexSearch.json?.result);
  expect(hexSearchData?.count >= 1, `${label} search_codex n-hexane`, hexSearchData?.count);
  expect(hexSearchData?.hits?.some((h) => /n-hexane/i.test(h.title || "") || /110-54-3/.test(h.title || h.snippet || "")), `${label} search_codex n-hexane hit`);

  const lookHex = await call(rpc("tools/call", {
    name: "lookup_substance",
    arguments: { cas: "110-54-3" },
  }));
  const lookHexData = toolPayload(lookHex.json?.result);
  expect(!lookHex.json?.result?.isError, `${label} lookup_substance n-hexane not isError`);
  expect(lookHexData?.hits?.some((h) => h.kind === "svhc" && (h.casNumber === "110-54-3" || h.record?.casNumber === "110-54-3")), `${label} lookup_substance CAS 110-54-3`, JSON.stringify(lookHexData?.hits?.[0])?.slice(0, 300));
  expect(/D\(2025\)7771-DC/.test(JSON.stringify(lookHexData)), `${label} lookup_substance decision`);

  const lookEc = await call(rpc("tools/call", {
    name: "lookup_substance",
    arguments: { ec: "203-777-6" },
  }));
  const lookEcData = toolPayload(lookEc.json?.result);
  expect(lookEcData?.count >= 1, `${label} lookup_substance EC 203-777-6`, lookEcData?.count);

  const lookCobalt = await call(rpc("tools/call", {
    name: "lookup_substance",
    arguments: { query: "cobalt" },
  }));
  const lookCobaltData = toolPayload(lookCobalt.json?.result);
  expect(lookCobaltData?.hits?.some((h) => h.kind === "oel"), `${label} lookup_substance cobalt OEL`);

  const missingSub = await call(rpc("tools/call", {
    name: "lookup_substance",
    arguments: {},
  }));
  expect(missingSub.json?.error?.code === -32602, `${label} lookup_substance missing -32602`);

  const unknownSub = await call(rpc("tools/call", {
    name: "lookup_substance",
    arguments: { cas: "000-00-0" },
  }));
  expect(unknownSub.json?.result?.isError === true, `${label} lookup_substance unknown CAS isError`);

  const aiActMod = await call(rpc("tools/call", {
    name: "get_module",
    arguments: { module: "eu-ai-act-2024-1689" },
  }));
  const aiActModData = toolPayload(aiActMod.json?.result);
  expect(aiActModData?.module?.status === "live", `${label} get_module ai-act live`);
  expect(aiActModData?.module?.aiAct?.definitions === 70, `${label} get_module ai-act 70 definitions`, aiActModData?.module?.aiAct);
  expect(aiActModData?.module?.aiAct?.timelineEntries === 20, `${label} get_module ai-act 20 timeline`);
  expect(aiActModData?.module?.aiAct?.article5Points === 10, `${label} get_module ai-act 10 Art. 5 points`);
  expect(aiActModData?.module?.aiAct?.annexIiiCategories === 8, `${label} get_module ai-act 8 Annex III cats`);
  expect(aiActModData?.module?.aiAct?.annexIiiSubitems === 24, `${label} get_module ai-act 24 Annex III sub`);
  expect(aiActModData?.module?.aiAct?.annexIActs === 20, `${label} get_module ai-act 20 Annex I acts`);
  const aiActSections = (aiActModData?.module?.sections ?? []).map((s) => s.slug);
  expect(
    ["overview", "articles", "timeline", "definitions", "article-5", "annex-iii", "annex-i", "gpai"].every((s) => aiActSections.includes(s)),
    `${label} get_module ai-act sections`,
    aiActSections,
  );
  expect(Array.isArray(aiActModData?.module?.articles) && aiActModData.module.articles.length === 119, `${label} get_module ai-act 119 articles`, aiActModData?.module?.articles?.length);
  expect(aiActModData?.module?.aiAct?.articles === 119, `${label} get_module ai-act article count object`);

  const aiDefs = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-ai-act-2024-1689", section: "definitions" },
  }));
  const aiDefsData = toolPayload(aiDefs.json?.result);
  expect(aiDefsData?.items?.length === 70, `${label} get_section ai-act 70 definitions`, aiDefsData?.items?.length);
  expect(aiDefsData?.section?.consolidationId === "02024R1689-20260727", `${label} get_section ai-act definitions consolidation`);
  expect(aiDefsData?.section?.officialSource?.url?.includes("CELEX:02024R1689-20260727"), `${label} get_section ai-act EUR-Lex`);

  const aiArt5 = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-ai-act-2024-1689", section: "article-5" },
  }));
  const aiArt5Data = toolPayload(aiArt5.json?.result);
  expect(aiArt5Data?.items?.length === 10, `${label} get_section Art. 5 10 points`, aiArt5Data?.items?.length);
  expect(aiArt5Data?.items?.some((it) => /ba/.test(it.id) || /\(ba\)/.test(it.citation)), `${label} get_section Art. 5 has (ba)`);
  expect(aiArt5Data?.items?.some((it) => /bb/.test(it.id) || /\(bb\)/.test(it.citation)), `${label} get_section Art. 5 has (bb)`);

  const aiAnn3 = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-ai-act-2024-1689", section: "annex-iii" },
  }));
  const aiAnn3Data = toolPayload(aiAnn3.json?.result);
  const ann3Cats = (aiAnn3Data?.items ?? []).filter((it) => it.part === "category");
  const ann3Subs = (aiAnn3Data?.items ?? []).filter((it) => it.part === "sub-item");
  expect(ann3Cats.length === 8, `${label} get_section Annex III 8 categories`, ann3Cats.length);
  expect(ann3Subs.length === 24, `${label} get_section Annex III 24 sub-items`, ann3Subs.length);

  const aiAnn1 = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-ai-act-2024-1689", section: "annex-i" },
  }));
  const aiAnn1Data = toolPayload(aiAnn1.json?.result);
  expect(aiAnn1Data?.items?.length === 20, `${label} get_section Annex I 20 acts`, aiAnn1Data?.items?.length);
  const point21 = aiAnn1Data?.items?.find((it) => it.id === "annex-i-b-21" || /point 21/.test(it.citation));
  expect(Boolean(point21), `${label} get_section Annex I point 21`);
  expect(/2023\/1230/.test(point21?.title || point21?.text || ""), `${label} get_section Annex I point 21 Machinery`);
  expect(String(point21?.href || "").includes("eu-machinery-regulation-2023-1230"), `${label} get_section Annex I point 21 Module 1 link`);

  const aiTl = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-ai-act-2024-1689", section: "timeline" },
  }));
  const aiTlData = toolPayload(aiTl.json?.result);
  expect(aiTlData?.items?.length === 20, `${label} get_section timeline 20`, aiTlData?.items?.length);
  const tlText = JSON.stringify(aiTlData);
  for (const d of ["2026-12-02", "2027-12-02", "2028-08-02", "2030-08-02"]) {
    expect(tlText.includes(d), `${label} get_section timeline has ${d}`);
  }

  const aiGpai = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-ai-act-2024-1689", section: "gpai" },
  }));
  const aiGpaiData = toolPayload(aiGpai.json?.result);
  expect(aiGpaiData?.items?.length === 6, `${label} get_section GPAI 6 articles`, aiGpaiData?.items?.length);
  expect(/10\^25/.test(JSON.stringify(aiGpaiData)), `${label} get_section GPAI 10^25`);

  const aiDef1 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-ai-act-2024-1689", definition: "1" },
  }));
  const aiDef1Data = toolPayload(aiDef1.json?.result);
  expect(!aiDef1.json?.result?.isError, `${label} get_definition AI Act 1 not isError`);
  expect(aiDef1Data?.definition?.term === "AI system", `${label} get_definition AI Act 1 term`);
  expect(typeof aiDef1Data?.definition?.verbatim === "string" && aiDef1Data.definition.verbatim.includes("machine-based system"), `${label} get_definition AI Act 1 verbatim`);
  expect(aiDef1Data?.consolidationId === "02024R1689-20260727", `${label} get_definition AI Act 1 consolidation`);
  expect(String(aiDef1Data?.officialSource?.url || "").includes("02024R1689-20260727"), `${label} get_definition AI Act 1 EUR-Lex`);

  const aiDefSme = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-ai-act-2024-1689", definition: "14a" },
  }));
  const aiDefSmeData = toolPayload(aiDefSme.json?.result);
  expect(aiDefSmeData?.definition?.number === "14a", `${label} get_definition 14a number`);
  expect(/SME/i.test(`${aiDefSmeData?.definition?.term ?? ""} ${aiDefSmeData?.definition?.verbatim ?? ""}`), `${label} get_definition 14a SME`);
  expect(aiDefSmeData?.definition?.inserted_by === "M1", `${label} get_definition 14a inserted_by`);

  const aiDefSmeAlias = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-ai-act-2024-1689", definition: "SME" },
  }));
  expect(toolPayload(aiDefSmeAlias.json?.result)?.definition?.number === "14a", `${label} get_definition SME alias`);

  const aiDefGpai = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-ai-act-2024-1689", definition: "63" },
  }));
  expect(toolPayload(aiDefGpai.json?.result)?.definition?.term === "general-purpose AI model", `${label} get_definition 63 GPAI`);

  const aiSearch = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "general-purpose AI model", module: "eu-ai-act-2024-1689", limit: 8 },
  }));
  const aiSearchData = toolPayload(aiSearch.json?.result);
  expect(aiSearchData?.count >= 1, `${label} search_codex GPAI`, aiSearchData?.count);
  expect(aiSearchData?.hits?.some((h) => h.module?.slug === "eu-ai-act-2024-1689"), `${label} search_codex hits Module 4`);
  expect(aiSearchData?.hits?.some((h) => h.kind === "definition" && /general-purpose AI model/i.test(h.title)), `${label} search_codex GPAI definition`);

  const aiSearchTl = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "2 December 2027", module: "eu-ai-act-2024-1689", limit: 8 },
  }));
  const aiSearchTlData = toolPayload(aiSearchTl.json?.result);
  expect(aiSearchTlData?.count >= 1, `${label} search_codex 2 December 2027`, aiSearchTlData?.count);

  const aiSearchAnn = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "2023/1230", module: "eu-ai-act-2024-1689", limit: 8 },
  }));
  const aiSearchAnnData = toolPayload(aiSearchAnn.json?.result);
  expect(aiSearchAnnData?.hits?.some((h) => /annex/i.test(h.kind + h.title + (h.citation || "")) && /2023\/1230/.test(h.title + h.snippet + (h.citation || ""))), `${label} search_codex Annex I Machinery`);

  const aiSearch4a = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "4a", module: "eu-ai-act-2024-1689", limit: 10 },
  }));
  const aiSearch4aData = toolPayload(aiSearch4a.json?.result);
  const art4aHit = aiSearch4aData?.hits?.find((h) => h.kind === "article" && /4a/i.test(h.title + h.citation + (h.html || "")));
  expect(Boolean(art4aHit), `${label} search_codex finds AI Act Article 4a`, aiSearch4aData?.hits?.slice(0, 3));
  expect(art4aHit?.html?.includes("/articles/article-4a"), `${label} search_codex AI Act 4a URL`);

  const craMod = await call(rpc("tools/call", {
    name: "get_module",
    arguments: { module: "eu-cra-2024-2847" },
  }));
  const craModData = toolPayload(craMod.json?.result);
  expect(craModData?.module?.status === "live", `${label} get_module cra live`);
  expect(craModData?.module?.cra?.definitions === 51, `${label} get_module cra 51 definitions`, craModData?.module?.cra);
  expect(craModData?.module?.cra?.timelineEntries === 21, `${label} get_module cra 21 timeline`);
  expect(craModData?.module?.cra?.annexIiiClassI === 19, `${label} get_module cra 19 Annex III Class I`);
  expect(craModData?.module?.cra?.annexIiiClassII === 4, `${label} get_module cra 4 Annex III Class II`);
  expect(craModData?.module?.cra?.annexIvItems === 3, `${label} get_module cra 3 Annex IV`);
  expect(craModData?.module?.cra?.annexIPartIPoints === 2, `${label} get_module cra Annex I Part I`);
  expect(craModData?.module?.cra?.annexIPartIPoint2Requirements === 13, `${label} get_module cra Annex I (2)(a)-(m)`);
  expect(craModData?.module?.cra?.annexIPartIIPoints === 8, `${label} get_module cra Annex I Part II`);
  const craSections = (craModData?.module?.sections ?? []).map((s) => s.slug);
  expect(
    ["overview", "articles", "timeline", "definitions", "annex-iii", "annex-iv", "annex-i", "article-13", "article-14", "article-24"].every((s) => craSections.includes(s)),
    `${label} get_module cra sections`,
    craSections,
  );
  expect(Array.isArray(craModData?.module?.articles) && craModData.module.articles.length === 71, `${label} get_module cra 71 articles`, craModData?.module?.articles?.length);
  expect(craModData?.module?.cra?.articles === 71, `${label} get_module cra article count object`);

  const craDefs = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-cra-2024-2847", section: "definitions" },
  }));
  const craDefsData = toolPayload(craDefs.json?.result);
  expect(craDefsData?.items?.length === 51, `${label} get_section cra 51 definitions`, craDefsData?.items?.length);
  expect(craDefsData?.section?.consolidationId === "02024R2847-20241120", `${label} get_section cra definitions consolidation`);
  expect(craDefsData?.section?.officialSource?.url?.includes("CELEX:02024R2847-20241120"), `${label} get_section cra EUR-Lex`);

  const craTl = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-cra-2024-2847", section: "timeline" },
  }));
  const craTlData = toolPayload(craTl.json?.result);
  expect(craTlData?.items?.length === 21, `${label} get_section cra timeline 21`, craTlData?.items?.length);
  const craTlText = JSON.stringify(craTlData);
  expect(craTlText.includes("2026-09-11"), `${label} get_section cra timeline 2026-09-11`);
  expect(craTlText.includes("2027-12-11"), `${label} get_section cra timeline 2027-12-11`);

  const craAnn3 = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-cra-2024-2847", section: "annex-iii" },
  }));
  const craAnn3Data = toolPayload(craAnn3.json?.result);
  const craClassI = (craAnn3Data?.items ?? []).filter((it) => it.part === "Class I");
  const craClassII = (craAnn3Data?.items ?? []).filter((it) => it.part === "Class II");
  expect(craClassI.length === 19, `${label} get_section Annex III 19 Class I`, craClassI.length);
  expect(craClassII.length === 4, `${label} get_section Annex III 4 Class II`, craClassII.length);

  const craAnn4 = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-cra-2024-2847", section: "annex-iv" },
  }));
  const craAnn4Data = toolPayload(craAnn4.json?.result);
  expect(craAnn4Data?.items?.length === 3, `${label} get_section Annex IV 3`, craAnn4Data?.items?.length);

  const craAnn1 = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-cra-2024-2847", section: "annex-i" },
  }));
  const craAnn1Data = toolPayload(craAnn1.json?.result);
  const partI = (craAnn1Data?.items ?? []).filter((it) => it.part === "Part I");
  const partI2 = (craAnn1Data?.items ?? []).filter((it) => it.part === "Part I point (2)");
  const partII = (craAnn1Data?.items ?? []).filter((it) => it.part === "Part II");
  expect(partI.length === 2, `${label} get_section Annex I Part I 2`, partI.length);
  expect(partI2.length === 13, `${label} get_section Annex I Part I (2) 13`, partI2.length);
  expect(partII.length === 8, `${label} get_section Annex I Part II 8`, partII.length);

  const craArt13 = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-cra-2024-2847", section: "article-13" },
  }));
  const craArt13Data = toolPayload(craArt13.json?.result);
  const art13Text = JSON.stringify(craArt13Data);
  expect(/32025R0327/.test(art13Text), `${label} get_section Art. 13 EHDS 32025R0327`);
  expect(/Article 104/.test(art13Text), `${label} get_section Art. 13 EHDS Art. 104`);
  expect(/Article 32\(5a\)/.test(art13Text) || /32\(5a\)/.test(art13Text), `${label} get_section Art. 13 Art. 32(5a)`);
  expect(/not reflected|not yet reflected|unconsolidated|does not incorporate/i.test(art13Text), `${label} get_section Art. 13 unconsolidated flag`);

  const craArt14 = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-cra-2024-2847", section: "article-14" },
  }));
  const craArt14Data = toolPayload(craArt14.json?.result);
  expect(/actively exploited vulnerability/i.test(JSON.stringify(craArt14Data)), `${label} get_section Art. 14 actively exploited`);
  expect(/11 September 2026/.test(JSON.stringify(craArt14Data)), `${label} get_section Art. 14 11 September 2026`);

  const craArt24 = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-cra-2024-2847", section: "article-24" },
  }));
  const craArt24Data = toolPayload(craArt24.json?.result);
  expect(/open-source software steward/i.test(JSON.stringify(craArt24Data)), `${label} get_section Art. 24 steward`);

  const craDef1 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-cra-2024-2847", definition: "1" },
  }));
  const craDef1Data = toolPayload(craDef1.json?.result);
  expect(!craDef1.json?.result?.isError, `${label} get_definition CRA 1 not isError`);
  expect(craDef1Data?.definition?.term === "product with digital elements", `${label} get_definition CRA 1 term`);
  expect(typeof craDef1Data?.definition?.verbatim === "string" && craDef1Data.definition.verbatim.includes("remote data processing"), `${label} get_definition CRA 1 verbatim`);
  expect(craDef1Data?.consolidationId === "02024R2847-20241120", `${label} get_definition CRA 1 consolidation`);
  expect(String(craDef1Data?.officialSource?.url || "").includes("02024R2847-20241120"), `${label} get_definition CRA 1 EUR-Lex`);

  const craDef14 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-cra-2024-2847", definition: "open-source software steward" },
  }));
  expect(toolPayload(craDef14.json?.result)?.definition?.number === "14", `${label} get_definition CRA steward by term`);

  const craDefSbom = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-cra-2024-2847", definition: "SBOM" },
  }));
  expect(toolPayload(craDefSbom.json?.result)?.definition?.number === "39", `${label} get_definition CRA SBOM alias`);

  const craDef42 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-cra-2024-2847", definition: "42" },
  }));
  expect(toolPayload(craDef42.json?.result)?.definition?.term === "actively exploited vulnerability", `${label} get_definition CRA 42`);

  const craSearch = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "open-source software steward", module: "eu-cra-2024-2847", limit: 8 },
  }));
  const craSearchData = toolPayload(craSearch.json?.result);
  expect(craSearchData?.count >= 1, `${label} search_codex CRA steward`, craSearchData?.count);
  expect(craSearchData?.hits?.some((h) => h.module?.slug === "eu-cra-2024-2847"), `${label} search_codex hits Module 5`);
  expect(craSearchData?.hits?.some((h) => h.kind === "definition" && /open-source software steward/i.test(h.title)), `${label} search_codex CRA steward definition`);

  const craSearchTl = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "11 September 2026", module: "eu-cra-2024-2847", limit: 8 },
  }));
  const craSearchTlData = toolPayload(craSearchTl.json?.result);
  expect(craSearchTlData?.count >= 1, `${label} search_codex 11 September 2026`, craSearchTlData?.count);

  const craSearchEhds = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "32025R0327", module: "eu-cra-2024-2847", limit: 20 },
  }));
  const craSearchEhdsData = toolPayload(craSearchEhds.json?.result);
  expect(craSearchEhdsData?.count >= 1, `${label} search_codex EHDS 32025R0327`, craSearchEhdsData?.count);
  expect(
    craSearchEhdsData?.hits?.some(
      (h) => h.kind === "article" && /article-(13|31|32)/.test(String(h.html || h.slug || "")),
    ),
    `${label} search_codex EHDS hits CRA articles 13/31/32`,
    craSearchEhdsData?.hits?.slice(0, 8).map((h) => ({ kind: h.kind, title: h.title, html: h.html })),
  );

  const craSearchAnn4 = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "Hardware Devices with Security Boxes", module: "eu-cra-2024-2847", limit: 8 },
  }));
  const craSearchAnn4Data = toolPayload(craSearchAnn4.json?.result);
  expect(craSearchAnn4Data?.hits?.some((h) => /Hardware Devices with Security Boxes/i.test(h.title + h.snippet)), `${label} search_codex Annex IV`);

  const batteryMod = await call(rpc("tools/call", {
    name: "get_module",
    arguments: { module: "eu-battery-regulation-2023-1542" },
  }));
  const batteryModData = toolPayload(batteryMod.json?.result);
  expect(batteryModData?.module?.status === "live", `${label} get_module battery live`);
  expect(batteryModData?.module?.battery?.definitions === 68, `${label} get_module battery 68 definitions`, batteryModData?.module?.battery);
  expect(batteryModData?.module?.battery?.art32Groups === 3, `${label} get_module battery 3 Art. 3(2) groups`);
  expect(batteryModData?.module?.battery?.timelineEntries === 102, `${label} get_module battery 102 timeline`);
  expect(batteryModData?.module?.battery?.annexISubstances === 4, `${label} get_module battery 4 Annex I substances`);
  expect(batteryModData?.module?.battery?.annexXiiiItems === 28, `${label} get_module battery 28 Annex XIII items`);
  expect(batteryModData?.module?.battery?.amendingActs === 6, `${label} get_module battery 6 amending acts`);
  expect(batteryModData?.module?.consolidationId === "02023R1542-20261111", `${label} get_module battery consolidationId`);
  const batterySections = (batteryModData?.module?.sections ?? []).map((s) => s.slug);
  expect(
    ["overview", "timeline", "scope-categories", "definitions", "substances-recycled-content", "collection-recycling", "battery-passport", "conformity-operators"].every((s) => batterySections.includes(s)),
    `${label} get_module battery sections`,
    batterySections,
  );

  const batDefs = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-battery-regulation-2023-1542", section: "definitions" },
  }));
  const batDefsData = toolPayload(batDefs.json?.result);
  const batArt31 = (batDefsData?.items ?? []).filter((it) => it.part === "art-3-1");
  const batArt32 = (batDefsData?.items ?? []).filter((it) => it.part === "art-3-2");
  expect(batArt31.length === 68, `${label} get_section battery 68 Art. 3(1)`, batArt31.length);
  expect(batArt32.length === 3, `${label} get_section battery 3 Art. 3(2) groups`, batArt32.length);
  expect(batDefsData?.section?.consolidationId === "02023R1542-20261111", `${label} get_section battery definitions consolidation`);
  expect(batDefsData?.section?.officialSource?.url?.includes("CELEX:02023R1542-20261111"), `${label} get_section battery EUR-Lex`);

  const batTl = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-battery-regulation-2023-1542", section: "timeline" },
  }));
  const batTlData = toolPayload(batTl.json?.result);
  expect(batTlData?.items?.length === 102, `${label} get_section battery timeline 102`, batTlData?.items?.length);
  const batTlText = JSON.stringify(batTlData);
  expect(batTlText.includes("2027-02-18"), `${label} get_section battery timeline 2027-02-18`);
  expect(batTlText.includes("2027-08-18"), `${label} get_section battery timeline 2027-08-18`);
  expect(/32025R1561/.test(batTlText) || /18 August 2027/.test(batTlText), `${label} get_section battery due diligence deferral`);

  const batSub = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-battery-regulation-2023-1542", section: "substances-recycled-content" },
  }));
  const batSubData = toolPayload(batSub.json?.result);
  const annexIItems = (batSubData?.items ?? []).filter((it) => it.part === "annex-i");
  expect(annexIItems.length === 4, `${label} get_section battery 4 Annex I substances`, annexIItems.length);
  expect(/hexavalent chromium/i.test(JSON.stringify(batSubData)), `${label} get_section battery hexavalent chromium`);
  expect(/32026R1738/.test(JSON.stringify(batSubData)), `${label} get_section battery 32026R1738`);

  const batCol = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-battery-regulation-2023-1542", section: "collection-recycling" },
  }));
  const batColData = toolPayload(batCol.json?.result);
  expect((batColData?.items ?? []).filter((it) => it.part === "collection").length === 5, `${label} get_section battery 5 collection targets`);
  expect((batColData?.items ?? []).filter((it) => it.part === "annex-xii-b").length === 6, `${label} get_section battery Annex XII Part B`);
  expect((batColData?.items ?? []).filter((it) => it.part === "annex-xii-c").length === 10, `${label} get_section battery Annex XII Part C`);

  const batPass = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-battery-regulation-2023-1542", section: "battery-passport" },
  }));
  const batPassData = toolPayload(batPass.json?.result);
  expect(batPassData?.items?.length === 28, `${label} get_section battery 28 Annex XIII items`, batPassData?.items?.length);

  const batDef1 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-battery-regulation-2023-1542", definition: "1" },
  }));
  const batDef1Data = toolPayload(batDef1.json?.result);
  expect(!batDef1.json?.result?.isError, `${label} get_definition battery 1 not isError`);
  expect(batDef1Data?.definition?.term === "battery", `${label} get_definition battery 1 term`);
  expect(typeof batDef1Data?.definition?.verbatim === "string" && batDef1Data.definition.verbatim.includes("chemical energy"), `${label} get_definition battery 1 verbatim`);
  expect(batDef1Data?.consolidationId === "02023R1542-20261111", `${label} get_definition battery 1 consolidation`);
  expect(String(batDef1Data?.officialSource?.url || "").includes("02023R1542-20261111"), `${label} get_definition battery 1 EUR-Lex`);

  const batDefSli = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-battery-regulation-2023-1542", definition: "SLI" },
  }));
  expect(toolPayload(batDefSli.json?.result)?.definition?.number === "12", `${label} get_definition battery SLI alias`);

  const batDefLmt = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-battery-regulation-2023-1542", definition: "LMT battery" },
  }));
  expect(toolPayload(batDefLmt.json?.result)?.definition?.number === "11", `${label} get_definition battery LMT alias`);

  const batDef68 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-battery-regulation-2023-1542", definition: "68" },
  }));
  expect(toolPayload(batDef68.json?.result)?.definition?.term === "market participant", `${label} get_definition battery 68`);

  const batSearch = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "hexavalent chromium", module: "eu-battery-regulation-2023-1542", limit: 8 },
  }));
  const batSearchData = toolPayload(batSearch.json?.result);
  expect(batSearchData?.count >= 1, `${label} search_codex hexavalent chromium`, batSearchData?.count);
  expect(batSearchData?.hits?.some((h) => h.module?.slug === "eu-battery-regulation-2023-1542"), `${label} search_codex hits Module 6`);

  const batSearchPass = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "battery passport", module: "eu-battery-regulation-2023-1542", limit: 8 },
  }));
  const batSearchPassData = toolPayload(batSearchPass.json?.result);
  expect(batSearchPassData?.count >= 1, `${label} search_codex battery passport`, batSearchPassData?.count);

  const batSearchDd = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "18 August 2027", module: "eu-battery-regulation-2023-1542", limit: 8 },
  }));
  const batSearchDdData = toolPayload(batSearchDd.json?.result);
  expect(batSearchDdData?.count >= 1, `${label} search_codex 18 August 2027`, batSearchDdData?.count);

  const nis2Mod = await call(rpc("tools/call", {
    name: "get_module",
    arguments: { module: "eu-nis2-directive-2022-2555" },
  }));
  const nis2ModData = toolPayload(nis2Mod.json?.result);
  expect(!nis2Mod.json?.result?.isError, `${label} get_module nis2 not isError`);
  expect(nis2ModData?.module?.slug === "eu-nis2-directive-2022-2555", `${label} get_module nis2 slug`);
  expect(nis2ModData?.module?.status === "live", `${label} get_module nis2 live`);
  expect(nis2ModData?.module?.nis2?.definitions === 41, `${label} get_module nis2 41 definitions`, nis2ModData?.module?.nis2);
  expect(nis2ModData?.module?.nis2?.timelineEntries === 28, `${label} get_module nis2 28 timeline`);
  expect(nis2ModData?.module?.nis2?.relativeDeadlines === 14, `${label} get_module nis2 14 relative deadlines`);
  expect(nis2ModData?.module?.nis2?.annexISectors === 11, `${label} get_module nis2 Annex I 11 sectors`);
  expect(nis2ModData?.module?.nis2?.annexIRows === 48, `${label} get_module nis2 Annex I 48 rows`);
  expect(nis2ModData?.module?.nis2?.annexIEntityTypes === 53, `${label} get_module nis2 Annex I 53 entity types`);
  expect(nis2ModData?.module?.nis2?.annexIISectors === 7, `${label} get_module nis2 Annex II 7 sectors`);
  expect(nis2ModData?.module?.nis2?.annexIIRows === 14, `${label} get_module nis2 Annex II 14 rows`);
  expect(nis2ModData?.module?.nis2?.annexIIEntityTypes === 14, `${label} get_module nis2 Annex II 14 entity types`);
  expect(nis2ModData?.module?.nis2?.article21Measures === 10, `${label} get_module nis2 Art. 21 10 measures`);
  expect(nis2ModData?.module?.nis2?.implementingRegulation === "32024R2690", `${label} get_module nis2 32024R2690`);
  expect(nis2ModData?.module?.nis2?.amendingActs === 0, `${label} get_module nis2 0 amending acts`);
  expect(nis2ModData?.module?.consolidationId === "02022L2555-20221227", `${label} get_module nis2 consolidationId`);
  const nis2Sections = (nis2ModData?.module?.sections ?? []).map((s) => s.slug);
  expect(
    ["overview", "timeline", "scope-entities", "annex-i-sectors", "annex-ii-sectors", "definitions", "risk-management-reporting", "enforcement-fines"].every((s) => nis2Sections.includes(s)),
    `${label} get_module nis2 sections`,
    nis2Sections,
  );

  const nis2DefsSec = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-nis2-directive-2022-2555", section: "definitions" },
  }));
  const nis2DefsSecData = toolPayload(nis2DefsSec.json?.result);
  expect(!nis2DefsSec.json?.result?.isError, `${label} get_section nis2 definitions not isError`);
  expect(nis2DefsSecData?.items?.length === 41, `${label} get_section nis2 41 definitions`, nis2DefsSecData?.items?.length);

  const nis2TlSec = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-nis2-directive-2022-2555", section: "timeline" },
  }));
  const nis2TlSecData = toolPayload(nis2TlSec.json?.result);
  expect(nis2TlSecData?.items?.length === 28, `${label} get_section nis2 28 timeline`, nis2TlSecData?.items?.length);
  const nis2TlBlob = JSON.stringify(nis2TlSecData);
  expect(nis2TlBlob.includes("2024-10-18"), `${label} get_section nis2 timeline 2024-10-18`);

  const nis2Ann1Sec = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-nis2-directive-2022-2555", section: "annex-i-sectors" },
  }));
  const nis2Ann1Data = toolPayload(nis2Ann1Sec.json?.result);
  expect(nis2Ann1Data?.items?.length === 53, `${label} get_section nis2 Annex I 53 entities`, nis2Ann1Data?.items?.length);

  const nis2Ann2Sec = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-nis2-directive-2022-2555", section: "annex-ii-sectors" },
  }));
  const nis2Ann2Data = toolPayload(nis2Ann2Sec.json?.result);
  expect(nis2Ann2Data?.items?.length === 14, `${label} get_section nis2 Annex II 14 entities`, nis2Ann2Data?.items?.length);

  const nis2RiskSec = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-nis2-directive-2022-2555", section: "risk-management-reporting" },
  }));
  const nis2RiskData = toolPayload(nis2RiskSec.json?.result);
  const nis2RiskBlob = JSON.stringify(nis2RiskData);
  expect(nis2RiskBlob.includes("32024R2690"), `${label} get_section nis2 32024R2690`);
  const nis2Art21 = (nis2RiskData?.items ?? []).filter((it) => it.part === "art-21");
  expect(nis2Art21.length === 10, `${label} get_section nis2 Art. 21 10 measures`, nis2Art21.length);

  const nis2FinesSec = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-nis2-directive-2022-2555", section: "enforcement-fines" },
  }));
  const nis2FinesBlob = JSON.stringify(toolPayload(nis2FinesSec.json?.result));
  expect(nis2FinesBlob.includes("EUR 10 000 000") && nis2FinesBlob.includes("2 %"), `${label} get_section nis2 Art. 34 essential fine`);
  expect(nis2FinesBlob.includes("EUR 7 000 000") && nis2FinesBlob.includes("1,4 %"), `${label} get_section nis2 Art. 34 important fine`);

  const nis2Def1 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-nis2-directive-2022-2555", definition: "1" },
  }));
  const nis2Def1Data = toolPayload(nis2Def1.json?.result);
  expect(!nis2Def1.json?.result?.isError, `${label} get_definition nis2 1 not isError`);
  expect(nis2Def1Data?.definition?.term === "network and information system", `${label} get_definition nis2 1 term`);
  expect(typeof nis2Def1Data?.definition?.verbatim === "string" && nis2Def1Data.definition.verbatim.includes("electronic communications network"), `${label} get_definition nis2 1 verbatim`);
  expect(nis2Def1Data?.consolidationId === "02022L2555-20221227", `${label} get_definition nis2 1 consolidation`);
  expect(String(nis2Def1Data?.officialSource?.url || "").includes("02022L2555-20221227"), `${label} get_definition nis2 1 EUR-Lex`);
  expect(nis2Def1Data?.definition?.citation?.includes("Article 6"), `${label} get_definition nis2 1 citation Art. 6`);

  const nis2DefDns = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-nis2-directive-2022-2555", definition: "DNS" },
  }));
  expect(toolPayload(nis2DefDns.json?.result)?.definition?.number === "19", `${label} get_definition nis2 DNS alias`);

  const nis2DefMsp = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-nis2-directive-2022-2555", definition: "MSP" },
  }));
  expect(toolPayload(nis2DefMsp.json?.result)?.definition?.number === "39", `${label} get_definition nis2 MSP alias`);

  const nis2Def41 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-nis2-directive-2022-2555", definition: "41" },
  }));
  expect(toolPayload(nis2Def41.json?.result)?.definition?.term === "research organisation", `${label} get_definition nis2 41`);

  const nis2Search = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "32024R2690", module: "eu-nis2-directive-2022-2555", limit: 8 },
  }));
  const nis2SearchData = toolPayload(nis2Search.json?.result);
  expect(nis2SearchData?.count >= 1, `${label} search_codex 32024R2690`, nis2SearchData?.count);
  expect(nis2SearchData?.hits?.some((h) => h.module?.slug === "eu-nis2-directive-2022-2555"), `${label} search_codex hits Module 7`);

  const nis2SearchFine = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "EUR 10 000 000", module: "eu-nis2-directive-2022-2555", limit: 8 },
  }));
  expect(toolPayload(nis2SearchFine.json?.result)?.count >= 1, `${label} search_codex EUR 10 000 000`);

  const nis2SearchDns = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "DNS service provider", module: "eu-nis2-directive-2022-2555", limit: 8 },
  }));
  expect(toolPayload(nis2SearchDns.json?.result)?.count >= 1, `${label} search_codex DNS service provider`);

  const esprMod = await call(rpc("tools/call", {
    name: "get_module",
    arguments: { module: "eu-espr-2024-1781" },
  }));
  const esprModData = toolPayload(esprMod.json?.result);
  expect(!esprMod.json?.result?.isError, `${label} get_module espr not isError`);
  expect(esprModData?.module?.slug === "eu-espr-2024-1781", `${label} get_module espr slug`);
  expect(esprModData?.module?.status === "live", `${label} get_module espr live`);
  expect(esprModData?.module?.espr?.definitions === 58, `${label} get_module espr 58 definitions`, esprModData?.module?.espr);
  expect(esprModData?.module?.espr?.timelineEntries === 41, `${label} get_module espr 41 timeline`);
  expect(esprModData?.module?.espr?.relativeDeadlines === 10, `${label} get_module espr 10 relative deadlines`);
  expect(esprModData?.module?.espr?.annexIParameters === 20, `${label} get_module espr Annex I 20`);
  expect(esprModData?.module?.espr?.annexIiiDataElements === 12, `${label} get_module espr Annex III 12`);
  expect(esprModData?.module?.espr?.annexViiCnEntries === 10, `${label} get_module espr Annex VII 10 CN`);
  expect(esprModData?.module?.espr?.dppRegistry === "32026R1778", `${label} get_module espr 32026R1778`);
  expect(esprModData?.module?.espr?.dppStandardsDecision === "32026D1736", `${label} get_module espr 32026D1736`);
  expect(esprModData?.module?.espr?.workingPlan === "52025DC0187", `${label} get_module espr 52025DC0187`);
  expect(esprModData?.module?.espr?.amendingActs === 1, `${label} get_module espr 1 amending acts`);
  expect(esprModData?.module?.consolidationId === "02024R1781-20240628", `${label} get_module espr consolidationId`);
  const esprSections = (esprModData?.module?.sections ?? []).map((s) => s.slug);
  expect(
    ["overview", "timeline", "definitions", "ecodesign-parameters", "digital-product-passport", "unsold-goods-destruction", "working-plan-enforcement"].every((s) => esprSections.includes(s)),
    `${label} get_module espr sections`,
    esprSections,
  );

  const esprDefsSec = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-espr-2024-1781", section: "definitions" },
  }));
  const esprDefsSecData = toolPayload(esprDefsSec.json?.result);
  expect(!esprDefsSec.json?.result?.isError, `${label} get_section espr definitions not isError`);
  expect(esprDefsSecData?.items?.length === 58, `${label} get_section espr 58 definitions`, esprDefsSecData?.items?.length);
  expect(esprDefsSecData?.section?.consolidationId === "02024R1781-20240628", `${label} get_section espr definitions consolidation`);

  const esprTlSec = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-espr-2024-1781", section: "timeline" },
  }));
  const esprTlSecData = toolPayload(esprTlSec.json?.result);
  expect(esprTlSecData?.items?.length === 51, `${label} get_section espr 51 timeline items`, esprTlSecData?.items?.length);
  const esprTlBlob = JSON.stringify(esprTlSecData);
  expect(esprTlBlob.includes("2024-07-18"), `${label} get_section espr timeline 2024-07-18`);
  expect(esprTlBlob.includes("2026-07-19"), `${label} get_section espr timeline 2026-07-19`);

  const esprDppSec = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-espr-2024-1781", section: "digital-product-passport" },
  }));
  const esprDppData = toolPayload(esprDppSec.json?.result);
  const esprDppBlob = JSON.stringify(esprDppData);
  expect(esprDppBlob.includes("32026R1778"), `${label} get_section espr 32026R1778`);
  expect(esprDppBlob.includes("32026D1736"), `${label} get_section espr 32026D1736`);
  expect(esprDppBlob.includes("EN 18216"), `${label} get_section espr EN 18216`);
  const esprAnn3 = (esprDppData?.items ?? []).filter((it) => it.part === "annex-iii");
  expect(esprAnn3.length === 12, `${label} get_section espr Annex III 12`, esprAnn3.length);

  const esprEcoSec = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-espr-2024-1781", section: "ecodesign-parameters" },
  }));
  const esprEcoData = toolPayload(esprEcoSec.json?.result);
  const esprAspects = (esprEcoData?.items ?? []).filter((it) => it.part === "art-5-1");
  const esprAnnI = (esprEcoData?.items ?? []).filter((it) => it.part === "annex-i");
  expect(esprAspects.length === 16, `${label} get_section espr Art. 5(1) 16 aspects`, esprAspects.length);
  expect(esprAnnI.length === 20, `${label} get_section espr Annex I 20`, esprAnnI.length);

  const esprUnsoldSec = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-espr-2024-1781", section: "unsold-goods-destruction" },
  }));
  const esprUnsoldData = toolPayload(esprUnsoldSec.json?.result);
  const esprUnsoldBlob = JSON.stringify(esprUnsoldData);
  expect((esprUnsoldData?.items ?? []).length === 10, `${label} get_section espr Annex VII 10 CN`, esprUnsoldData?.items?.length);
  expect(esprUnsoldBlob.includes("32026R0002"), `${label} get_section espr 32026R0002`);
  expect(esprUnsoldBlob.includes("32026R0296"), `${label} get_section espr 32026R0296`);
  expect(esprUnsoldBlob.includes("6403"), `${label} get_section espr CN 6403`);

  const esprWpSec = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-espr-2024-1781", section: "working-plan-enforcement" },
  }));
  const esprWpBlob = JSON.stringify(toolPayload(esprWpSec.json?.result));
  expect(esprWpBlob.includes("52025DC0187"), `${label} get_section espr 52025DC0187`);
  expect(esprWpBlob.includes("Article 74"), `${label} get_section espr Article 74`);

  const esprDef1 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-espr-2024-1781", definition: "1" },
  }));
  const esprDef1Data = toolPayload(esprDef1.json?.result);
  expect(!esprDef1.json?.result?.isError, `${label} get_definition espr 1 not isError`);
  expect(esprDef1Data?.definition?.term === "product", `${label} get_definition espr 1 term`);
  expect(typeof esprDef1Data?.definition?.verbatim === "string" && esprDef1Data.definition.verbatim.includes("physical goods"), `${label} get_definition espr 1 verbatim`);
  expect(esprDef1Data?.consolidationId === "02024R1781-20240628", `${label} get_definition espr 1 consolidation`);
  expect(String(esprDef1Data?.officialSource?.url || "").includes("02024R1781-20240628"), `${label} get_definition espr 1 EUR-Lex`);
  expect(esprDef1Data?.definition?.citation?.includes("Article 2"), `${label} get_definition espr 1 citation Art. 2`);

  const esprDefDpp = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-espr-2024-1781", definition: "DPP" },
  }));
  expect(toolPayload(esprDefDpp.json?.result)?.definition?.number === "28", `${label} get_definition espr DPP alias`);

  const esprDefUnsold = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-espr-2024-1781", definition: "unsold goods" },
  }));
  expect(toolPayload(esprDefUnsold.json?.result)?.definition?.number === "37", `${label} get_definition espr unsold goods alias`);

  const esprDef58 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-espr-2024-1781", definition: "58" },
  }));
  expect(toolPayload(esprDef58.json?.result)?.definition?.term === "product presenting a serious risk", `${label} get_definition espr 58`);

  const esprSearch = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "32026R1778", module: "eu-espr-2024-1781", limit: 8 },
  }));
  const esprSearchData = toolPayload(esprSearch.json?.result);
  expect(esprSearchData?.count >= 1, `${label} search_codex 32026R1778`, esprSearchData?.count);
  expect(esprSearchData?.hits?.some((h) => h.module?.slug === "eu-espr-2024-1781"), `${label} search_codex hits Module 8`);

  const esprSearchStd = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "32026D1736", module: "eu-espr-2024-1781", limit: 8 },
  }));
  expect(toolPayload(esprSearchStd.json?.result)?.count >= 1, `${label} search_codex 32026D1736`);

  const esprSearchDpp = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "digital product passport", module: "eu-espr-2024-1781", limit: 8 },
  }));
  expect(toolPayload(esprSearchDpp.json?.result)?.count >= 1, `${label} search_codex digital product passport`);

  const esprSearchCn = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "6403", module: "eu-espr-2024-1781", limit: 8 },
  }));
  expect(toolPayload(esprSearchCn.json?.result)?.count >= 1, `${label} search_codex Annex VII CN 6403`);

  const m9Slug = "eu-rohs-2011-65-ppwr-2025-40";
  const m9Mod = await call(rpc("tools/call", {
    name: "get_module",
    arguments: { module: m9Slug },
  }));
  const m9ModData = toolPayload(m9Mod.json?.result);
  expect(!m9Mod.json?.result?.isError, `${label} get_module rohs-ppwr not isError`);
  expect(m9ModData?.module?.slug === m9Slug, `${label} get_module rohs-ppwr slug`);
  expect(m9ModData?.module?.status === "live", `${label} get_module rohs-ppwr live`);
  expect(m9ModData?.module?.rohsPpwr?.rohsDefinitions === 28, `${label} get_module rohs 28 definitions`, m9ModData?.module?.rohsPpwr);
  expect(m9ModData?.module?.rohsPpwr?.ppwrDefinitions === 71, `${label} get_module ppwr 71 definitions`);
  expect(m9ModData?.module?.rohsPpwr?.annexICategories === 11, `${label} get_module Annex I 11`);
  expect(m9ModData?.module?.rohsPpwr?.annexIISubstances === 10, `${label} get_module Annex II 10`);
  expect(m9ModData?.module?.rohsPpwr?.annexIIISubstantive === 117, `${label} get_module Annex III 117`);
  expect(m9ModData?.module?.rohsPpwr?.annexIVEntries === 54, `${label} get_module Annex IV 54`);
  expect(m9ModData?.module?.rohsPpwr?.rohsTimelineEntries === 22, `${label} get_module RoHS timeline 22`);
  expect(m9ModData?.module?.rohsPpwr?.ppwrTimelineEntries === 39, `${label} get_module PPWR timeline 39`);
  expect(m9ModData?.module?.rohsPpwr?.suspendingAct === "32026R2859", `${label} get_module 32026R2859`);
  expect(m9ModData?.module?.rohsPpwr?.futureConsolidation === "02011L0065-20270813", `${label} get_module future consolidation`);
  expect(m9ModData?.module?.consolidationId === "02011L0065-20260701", `${label} get_module rohs-ppwr consolidationId`);
  const m9Sections = (m9ModData?.module?.sections ?? []).map((s) => s.slug);
  expect(
    ["overview", "timeline", "rohs-definitions", "ppwr-definitions", "rohs-scope-categories", "rohs-annex-ii", "rohs-annex-iii", "rohs-annex-iv", "ppwr-substances", "ppwr-recyclability", "ppwr-recycled-content-reuse", "ppwr-labelling-waste", "ppwr-2026-acts"].every((s) => m9Sections.includes(s)),
    `${label} get_module rohs-ppwr sections`,
    m9Sections,
  );

  const m9RohsDefs = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: m9Slug, section: "rohs-definitions" },
  }));
  const m9RohsDefsData = toolPayload(m9RohsDefs.json?.result);
  expect(!m9RohsDefs.json?.result?.isError, `${label} get_section rohs-definitions not isError`);
  expect(m9RohsDefsData?.items?.length === 28, `${label} get_section rohs 28 definitions`, m9RohsDefsData?.items?.length);

  const m9PpwrDefs = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: m9Slug, section: "ppwr-definitions" },
  }));
  const m9PpwrDefsData = toolPayload(m9PpwrDefs.json?.result);
  expect(m9PpwrDefsData?.items?.length === 71, `${label} get_section ppwr 71 definitions`, m9PpwrDefsData?.items?.length);

  const m9Ann3 = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: m9Slug, section: "rohs-annex-iii" },
  }));
  const m9Ann3Data = toolPayload(m9Ann3.json?.result);
  expect(m9Ann3Data?.items?.length === 122, `${label} get_section Annex III 122 rows`, m9Ann3Data?.items?.length);
  const m9Ann3Sub = (m9Ann3Data?.items ?? []).filter((it) => it.part === "substantive");
  expect(m9Ann3Sub.length === 117, `${label} get_section Annex III 117 substantive`, m9Ann3Sub.length);
  expect(JSON.stringify(m9Ann3Data).includes("Article 5(5)"), `${label} get_section Annex III Art. 5(5) caveat`);

  const m9Ann4 = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: m9Slug, section: "rohs-annex-iv" },
  }));
  expect(toolPayload(m9Ann4.json?.result)?.items?.length === 54, `${label} get_section Annex IV 54`);

  const m9Ann2 = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: m9Slug, section: "rohs-annex-ii" },
  }));
  expect(toolPayload(m9Ann2.json?.result)?.items?.length === 10, `${label} get_section Annex II 10`);

  const m9Tl = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: m9Slug, section: "timeline" },
  }));
  expect(toolPayload(m9Tl.json?.result)?.items?.length === 61, `${label} get_section timeline 22+39`, toolPayload(m9Tl.json?.result)?.items?.length);

  const m9Pfas = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: m9Slug, section: "ppwr-substances" },
  }));
  const m9PfasBlob = JSON.stringify(toolPayload(m9Pfas.json?.result));
  expect(m9PfasBlob.includes("25 ppb"), `${label} get_section PFAS 25 ppb`);
  expect(m9PfasBlob.includes("250 ppb"), `${label} get_section PFAS 250 ppb`);
  expect(m9PfasBlob.includes("50 ppm"), `${label} get_section PFAS 50 ppm`);
  expect(m9PfasBlob.includes("100 mg/kg"), `${label} get_section heavy metals 100 mg/kg`);

  const m9Acts = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: m9Slug, section: "ppwr-2026-acts" },
  }));
  const m9ActsBlob = JSON.stringify(toolPayload(m9Acts.json?.result));
  expect(m9ActsBlob.includes("32026D0429"), `${label} get_section 32026D0429`);
  expect(m9ActsBlob.includes("32026D1948"), `${label} get_section 32026D1948`);
  expect(m9ActsBlob.includes("32026R2859"), `${label} get_section 32026R2859`);
  expect(m9ActsBlob.includes("2032"), `${label} get_section Art. 45(3) 2032`);

  for (const slug of ["overview", "rohs-scope-categories", "ppwr-recyclability", "ppwr-recycled-content-reuse", "ppwr-labelling-waste"]) {
    const sec = await call(rpc("tools/call", {
      name: "get_section",
      arguments: { module: m9Slug, section: slug },
    }));
    expect(!sec.json?.result?.isError, `${label} get_section ${slug} not isError`);
  }

  const m9Def1 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: m9Slug, definition: "1" },
  }));
  const m9Def1Data = toolPayload(m9Def1.json?.result);
  expect(!m9Def1.json?.result?.isError, `${label} get_definition rohs 1 not isError`);
  expect(m9Def1Data?.definition?.term === "electrical and electronic equipment", `${label} get_definition rohs 1 term`);
  expect(typeof m9Def1Data?.definition?.verbatim === "string" && m9Def1Data.definition.verbatim.length > 20, `${label} get_definition rohs 1 verbatim`);
  expect(m9Def1Data?.consolidationId === "02011L0065-20260701", `${label} get_definition rohs 1 consolidation`);
  expect(String(m9Def1Data?.officialSource?.url || "").includes("02011L0065-20260701"), `${label} get_definition rohs 1 EUR-Lex`);

  const m9DefEee = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: m9Slug, definition: "EEE" },
  }));
  expect(toolPayload(m9DefEee.json?.result)?.definition?.number === "1", `${label} get_definition EEE alias`);

  const m9DefRohsMfr = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: m9Slug, definition: "rohs:manufacturer" },
  }));
  expect(toolPayload(m9DefRohsMfr.json?.result)?.definition?.instrument === "rohs", `${label} get_definition rohs:manufacturer`);

  const m9DefPpwr1 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: m9Slug, definition: "ppwr-1" },
  }));
  const m9DefPpwr1Data = toolPayload(m9DefPpwr1.json?.result);
  expect(m9DefPpwr1Data?.definition?.term === "packaging", `${label} get_definition ppwr-1 term`);
  expect(m9DefPpwr1Data?.definition?.instrument === "ppwr", `${label} get_definition ppwr-1 instrument`);
  expect(m9DefPpwr1Data?.consolidationId === "32025R0040", `${label} get_definition ppwr-1 celex`);
  expect(typeof m9DefPpwr1Data?.definition?.verbatim === "string" && m9DefPpwr1Data.definition.verbatim.includes("containment"), `${label} get_definition ppwr-1 verbatim`);

  const m9DefPackaging = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: m9Slug, definition: "packaging" },
  }));
  expect(toolPayload(m9DefPackaging.json?.result)?.definition?.number === "1", `${label} get_definition packaging`);

  const m9DefPpwrMfr = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: m9Slug, definition: "ppwr:manufacturer" },
  }));
  expect(toolPayload(m9DefPpwrMfr.json?.result)?.definition?.instrument === "ppwr", `${label} get_definition ppwr:manufacturer`);

  const m9Def71 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: m9Slug, definition: "71" },
  }));
  expect(toolPayload(m9Def71.json?.result)?.definition?.term === "public contracts", `${label} get_definition ppwr 71`);

  const m9SearchRohs = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "electrical and electronic equipment", module: m9Slug, limit: 8 },
  }));
  expect(toolPayload(m9SearchRohs.json?.result)?.count >= 1, `${label} search_codex RoHS EEE`);

  const m9SearchPpwr = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "packaging", module: m9Slug, limit: 8 },
  }));
  expect(toolPayload(m9SearchPpwr.json?.result)?.count >= 1, `${label} search_codex PPWR packaging`);

  const m9SearchPfas = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "25 ppb", module: m9Slug, limit: 8 },
  }));
  expect(toolPayload(m9SearchPfas.json?.result)?.count >= 1, `${label} search_codex PFAS 25 ppb`);

  const m9SearchSusp = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "32026R2859", module: m9Slug, limit: 8 },
  }));
  expect(toolPayload(m9SearchSusp.json?.result)?.count >= 1, `${label} search_codex 32026R2859`);

  const m9SearchFuture = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "02011L0065-20270813", module: m9Slug, limit: 8 },
  }));
  expect(toolPayload(m9SearchFuture.json?.result)?.count >= 1, `${label} search_codex future consolidation`);

  const m10Slug = "eu-data-act-2023-2854";
  const m10Mod = await call(rpc("tools/call", {
    name: "get_module",
    arguments: { module: m10Slug },
  }));
  const m10ModData = toolPayload(m10Mod.json?.result);
  expect(!m10Mod.json?.result?.isError, `${label} get_module data-act not isError`);
  expect(m10ModData?.module?.slug === m10Slug, `${label} get_module data-act slug`);
  expect(m10ModData?.module?.status === "live", `${label} get_module data-act live`);
  expect(m10ModData?.module?.dataAct?.definitions === 43, `${label} get_module data-act 43 definitions`, m10ModData?.module?.dataAct);
  expect(m10ModData?.module?.dataAct?.articles === 50, `${label} get_module data-act 50 articles`);
  expect(m10ModData?.module?.dataAct?.chapters === 11, `${label} get_module data-act 11 chapters`);
  expect(m10ModData?.module?.dataAct?.timelineEntries === 17, `${label} get_module data-act 17 timeline`);
  expect(m10ModData?.module?.dataAct?.relativeDeadlines === 12, `${label} get_module data-act 12 relative`);
  expect(m10ModData?.module?.dataAct?.art13Blacklist === 3, `${label} get_module data-act 3 blacklist`);
  expect(m10ModData?.module?.dataAct?.art13Greylist === 7, `${label} get_module data-act 7 greylist`);
  expect(m10ModData?.module?.dataAct?.englishCorrigendum === "32023R2854R(01)", `${label} get_module data-act corrigendum`);
  expect(m10ModData?.module?.dataAct?.modelTerms === "32026H2394", `${label} get_module data-act 32026H2394`);
  expect(m10ModData?.module?.dataAct?.noEnglishConsolidation === "02023R2854-20231222", `${label} get_module data-act no EN consolidation`);
  expect(m10ModData?.module?.consolidationId === "32023R2854", `${label} get_module data-act consolidationId`);
  const m10Sections = (m10ModData?.module?.sections ?? []).map((s) => s.slug);
  expect(
    ["overview", "timeline", "definitions", "iot-data-sharing", "frand-unfair-terms", "b2g-exceptional-need", "cloud-switching", "international-access-interoperability", "enforcement"].every((s) => m10Sections.includes(s)),
    `${label} get_module data-act sections`,
    m10Sections,
  );

  const m10Defs = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: m10Slug, section: "definitions" },
  }));
  const m10DefsData = toolPayload(m10Defs.json?.result);
  expect(!m10Defs.json?.result?.isError, `${label} get_section data-act definitions not isError`);
  expect(m10DefsData?.items?.length === 43, `${label} get_section data-act 43 definitions`, m10DefsData?.items?.length);

  const m10Tl = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: m10Slug, section: "timeline" },
  }));
  const m10TlData = toolPayload(m10Tl.json?.result);
  expect((m10TlData?.items?.length ?? 0) === 29, `${label} get_section data-act timeline 29 items`, m10TlData?.items?.length);

  for (const slug of ["overview", "iot-data-sharing", "frand-unfair-terms", "b2g-exceptional-need", "cloud-switching", "international-access-interoperability", "enforcement"]) {
    const sec = await call(rpc("tools/call", {
      name: "get_section",
      arguments: { module: m10Slug, section: slug },
    }));
    expect(!sec.json?.result?.isError, `${label} get_section ${slug} not isError`);
  }

  const m10Def1 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: m10Slug, definition: "1" },
  }));
  const m10Def1Data = toolPayload(m10Def1.json?.result);
  expect(!m10Def1.json?.result?.isError, `${label} get_definition data-act 1 not isError`);
  expect(m10Def1Data?.definition?.term === "data", `${label} get_definition data-act 1 term`);
  expect(typeof m10Def1Data?.definition?.verbatim === "string" && m10Def1Data.definition.verbatim.includes("digital representation"), `${label} get_definition data-act 1 verbatim`);
  expect(m10Def1Data?.consolidationId === "32023R2854", `${label} get_definition data-act 1 consolidation`);
  expect(String(m10Def1Data?.officialSource?.url || "").includes("32023R2854"), `${label} get_definition data-act 1 EUR-Lex`);

  const m10DefSwitch = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: m10Slug, definition: "switching" },
  }));
  expect(toolPayload(m10DefSwitch.json?.result)?.definition?.number === "34", `${label} get_definition switching`);

  const m10DefIot = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: m10Slug, definition: "connected product" },
  }));
  expect(toolPayload(m10DefIot.json?.result)?.definition?.number === "5", `${label} get_definition connected product`);

  const m10Def43 = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: m10Slug, definition: "43" },
  }));
  expect(toolPayload(m10Def43.json?.result)?.definition?.term === "harmonised standard", `${label} get_definition data-act 43`);

  const m10SearchDa = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "Data Act", module: m10Slug, limit: 8 },
  }));
  const m10SearchDaData = toolPayload(m10SearchDa.json?.result);
  expect(m10SearchDaData?.count >= 1, `${label} search_codex Data Act`, m10SearchDaData?.count);
  expect(m10SearchDaData?.hits?.some((h) => h.module?.slug === m10Slug), `${label} search_codex hits Module 10`);

  const m10SearchCloud = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "cloud switching", module: m10Slug, limit: 8 },
  }));
  expect(toolPayload(m10SearchCloud.json?.result)?.count >= 1, `${label} search_codex cloud switching`);

  const m10SearchTerms = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "32026H2394", module: m10Slug, limit: 8 },
  }));
  expect(toolPayload(m10SearchTerms.json?.result)?.count >= 1, `${label} search_codex 32026H2394`);

  const m10SearchFrand = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "FRAND", module: m10Slug, limit: 8 },
  }));
  expect(toolPayload(m10SearchFrand.json?.result)?.count >= 1, `${label} search_codex FRAND`);

  const m10SearchBlack = await call(rpc("tools/call", {
    name: "search_codex",
    arguments: { query: "Art. 13 blacklist", module: m10Slug, limit: 8 },
  }));
  expect(toolPayload(m10SearchBlack.json?.result)?.count >= 1, `${label} search_codex Art. 13 blacklist`);

  const badJson = await call("{not-json");
  expect(badJson.json?.error?.code === -32700, `${label} malformed JSON -32700`, badJson.json?.error);

  const unknownMethod = await call(rpc("nope/method"));
  expect(unknownMethod.json?.error?.code === -32601, `${label} unknown method -32601`);

  const unknownTool = await call(rpc("tools/call", { name: "invent_law", arguments: {} }));
  expect(
    unknownTool.json?.error?.code === -32601 || unknownTool.json?.error?.code === -32602,
    `${label} unknown tool JSON-RPC error`,
    unknownTool.json?.error,
  );

  const missingQuery = await call(rpc("tools/call", { name: "search_codex", arguments: {} }));
  expect(missingQuery.json?.error?.code === -32602, `${label} missing query -32602`);

  const unknownModule = await call(rpc("tools/call", {
    name: "get_module",
    arguments: { module: "does-not-exist" },
  }));
  expect(unknownModule.json?.result?.isError === true, `${label} unknown module isError`);

  const unknownSection = await call(rpc("tools/call", {
    name: "get_section",
    arguments: { module: "eu-machinery-regulation-2023-1230", section: "does-not-exist" },
  }));
  expect(unknownSection.json?.result?.isError === true, `${label} unknown section isError`);

  const missingArticle = await call(rpc("tools/call", {
    name: "get_article",
    arguments: { module: "eu-machinery-regulation-2023-1230" },
  }));
  expect(missingArticle.json?.error?.code === -32602, `${label} missing article -32602`);

  const unknownArticle = await call(rpc("tools/call", {
    name: "get_article",
    arguments: { module: "eu-machinery-regulation-2023-1230", article: "99z" },
  }));
  expect(unknownArticle.json?.result?.isError === true, `${label} unknown article isError`);

  const unknownDef = await call(rpc("tools/call", {
    name: "get_definition",
    arguments: { module: "eu-machinery-regulation-2023-1230", definition: "not-a-term" },
  }));
  expect(unknownDef.json?.result?.isError === true, `${label} unknown definition isError`);
}

function looksLikeHtml(body) {
  const trimmed = (body || "").trimStart();
  return trimmed.startsWith("<") || /<!doctype html/i.test(trimmed);
}

async function checkWellKnownAndJson404(base) {
  console.log(`\n== well-known + JSON 404s ${base} ==`);
  const well = await fetch(`${base}/.well-known/mcp.json`);
  const wellType = well.headers.get("content-type") || "";
  const wellBody = await well.text();
  expect(well.status === 200, `${base}/.well-known/mcp.json HTTP 200`, well.status);
  expect(/application\/json/i.test(wellType) && !/,/.test(wellType.split(";")[0]), `${base}/.well-known/mcp.json Content-Type`, wellType);
  let wellJson = null;
  try {
    wellJson = JSON.parse(wellBody);
  } catch {
    fail(`${base}/.well-known/mcp.json is not JSON`);
  }
  expect(wellJson?.url === "https://techcodex.org/mcp", "well-known url");
  expect(wellJson?.endpoint === "https://techcodex.org/mcp", "well-known endpoint");
  expect(wellJson?.transport === "streamable-http", "well-known transport");
  expect(wellJson?.protocol === "JSON-RPC 2.0" || wellJson?.protocolVersion, "well-known protocol");
  expect(wellJson?.auth === false, "well-known auth");
  expect(wellJson?.version === "0.5.0", "well-known version 0.5.0", wellJson?.version);
  const tools = wellJson?.tools ?? [];
  expect(
    ["list_modules", "get_module", "get_section", "search_codex", "get_article", "get_definition", "lookup_classification", "lookup_substance", "search_accredited_activities", "find_accredited_companies", "get_accreditation_scope", "compare_accreditation_scopes"].every((n) => tools.includes(n)),
    "well-known tools",
    tools,
  );

  for (const path of ["/__missing__.json", "/modules/__missing__.json", "/.well-known/__missing__.json", "/.well-known/__missing__"]) {
    const res = await fetch(base + path);
    const type = res.headers.get("content-type") || "";
    const body = await res.text();
    expect(res.status === 404, `${path} HTTP 404`, res.status);
    expect(/application\/json/i.test(type), `${path} JSON Content-Type`, type);
    expect(!looksLikeHtml(body), `${path} body is not HTML`);
    try {
      const payload = JSON.parse(body);
      expect(payload.error === "Not found" && payload.status === 404, `${path} JSON 404 payload`);
    } catch {
      fail(`${path} 404 body is not JSON`);
    }
  }
}

async function startLocalServer(handler) {
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (v) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
    }
    const request = new Request(`http://127.0.0.1${req.url}`, {
      method: req.method,
      headers,
      body: body.length && req.method !== "GET" && req.method !== "HEAD" ? body : undefined,
    });
    const response = await handler(request, MCP_ENV);
    res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    res.end(Buffer.from(await response.arrayBuffer()));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return { server, url: `http://127.0.0.1:${port}/mcp` };
}

async function main() {
  console.log("Bundling MCP handler (platform:neutral)…");
  const sizes = await bundleMcp({ pagesFunction: true });
  const gzipKiB = (sizes.pagesGzipBytes / 1024).toFixed(1);
  console.log(`Worker bundle: ${sizes.pagesBytes} bytes uncompressed, ${gzipKiB} KiB gzip`);
  const pagesCode = readFileSync(sizes.pagesOut, "utf8");
  expect(
    !pagesCode.includes("the bias detection and correction cannot be effectively fulfilled by processing other data, including synthetic or anonymised data"),
    "Worker bundle must not inline AI Act Art. 4a verbatim",
  );
  expect(
    !pagesCode.includes("Where a market surveillance authority has reason to suspect non-compliance with this Regulation by a provider or a deployer of an AI system referred to in Artic"),
    "Worker bundle must not inline AI Act Art. 75a verbatim",
  );
  expect(
    !pagesCode.includes("negatively affects the reuse and recycling of materials in the product in which it is present"),
    "Worker bundle must not inline ESPR Art. 2(27) verbatim",
  );
  expect(
    !pagesCode.includes("Packaging placed on the market shall be so manufactured that the presence and concentration of substances of concern as"),
    "Worker bundle must not inline Module 9 source.json (PPWR Art. 5)",
  );
  expect(
    !pagesCode.includes("This Directive shall, subject to paragraph 2, apply to EEE falling within the categories set out in Annex I."),
    "Worker bundle must not inline Module 9 source.json (RoHS Art. 2)",
  );
  expect(
    !pagesCode.includes("any digital representation of acts, facts or information and any compilation of such acts, facts or information, including in the form of sound, visual or audio-visual recording"),
    "Worker bundle must not inline Module 10 source.json (Data Act Art. 2(1))",
  );
  expect(!/\bfrom\s*["']node:fs["']/.test(pagesCode), "Worker bundle has no node:fs");

  const mod = await loadMcpHandler();
  const handler = mod.handleMcpRequest;
  if (typeof handler !== "function") {
    fail("bundled module missing handleMcpRequest");
    process.exit(1);
  }
  ok("Pages Function + handler bundle (no Node fs)");
  ok(`Worker gzip ${gzipKiB} KiB (${sizes.pagesBytes} bytes uncompressed)`);

  const get = await handler(new Request("https://techcodex.org/mcp", { method: "GET" }));
  const getJson = await get.json();
  expect(get.status === 200, "GET /mcp 200");
  expect(get.headers.get("access-control-allow-origin") === "*", "GET CORS *");
  expect(getJson.transport === "streamable-http", "GET discovery transport");
  expect(getJson.auth === false, "GET discovery auth false");
  expect(getJson.url === "https://techcodex.org/mcp", "GET discovery url");
  expect(getJson.wellKnown === "https://techcodex.org/.well-known/mcp.json", "GET discovery wellKnown");
  expect(Array.isArray(getJson.tools) && getJson.tools.includes("search_codex"), "GET discovery tools");
  expect(getJson.tools.includes("get_article") && getJson.tools.includes("get_definition"), "GET discovery deep-dive tools");
  expect(getJson.tools.includes("lookup_classification"), "GET discovery lookup_classification");
  expect(getJson.tools.includes("lookup_substance"), "GET discovery lookup_substance");
  expect(getJson.version === "0.5.0", "GET discovery version 0.5.0", getJson.version);

  const opt = await handler(new Request("https://techcodex.org/mcp", { method: "OPTIONS" }));
  expect(opt.status === 204, "OPTIONS /mcp 204");
  expect(opt.headers.get("access-control-allow-origin") === "*", "OPTIONS CORS *");

  await runSuite((payload) => postHandler(handler, payload), "in-process");

  console.log("Loading Pages Function onRequest…");
  const pages = await loadPagesMcp();
  if (typeof pages.onRequest !== "function") {
    fail("bundled Pages Function missing onRequest");
    process.exit(1);
  }
  ok("Pages Function onRequest export");
  await runMetricsSuite(pages.onRequest, expect);

  const local = await startLocalServer(handler);
  try {
    const cors = await fetch(local.url, { method: "OPTIONS" });
    expect(cors.status === 204, "local HTTP OPTIONS 204");
    expect(cors.headers.get("access-control-allow-origin") === "*", "local HTTP CORS *");
    await runSuite((payload) => postHttp(local.url, payload), "local HTTP");
  } finally {
    local.server.close();
  }

  if (LIVE) {
    const base = LIVE.replace(/\/mcp$/, "");
    const mcpUrl = `${base}/mcp`;
    console.log(`\n== live ${mcpUrl} ==`);
    try {
      await runSuite((payload) => postHttp(mcpUrl, payload), mcpUrl);
      await checkWellKnownAndJson404(base);
    } catch (err) {
      fail(`live MCP request failed: ${err.message}`);
    }
  }

  if (failed) {
    console.error(`\nMCP verification failed (${failed} checks).`);
    process.exit(1);
  }
  console.log("\nAll MCP checks passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
