// Compare pinned legal and reference sources with their publishers. Read-only:
// a difference is recorded for review and shown to users, never merged in.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SOURCES } from "./registry.mjs";

const FILE = process.env.COMPARISON_FILE || "data/freshness/status.json";
const state = JSON.parse(readFileSync(FILE, "utf8"));
const spec = name => JSON.parse(readFileSync("specs/v0.5/" + name + ".json", "utf8"));
const now = () => new Date().toISOString().slice(0, 19) + "Z";
const get = async (url, options = {}) => {
  for (let attempt = 1; ; attempt++) try {
    const r = await fetch(url, { ...options, signal: AbortSignal.timeout(60000), headers: { "User-Agent": "TechCodex-source-check/0.2 (+https://techcodex.org)", ...options.headers } });
    if (!r.ok) throw Error("HTTP " + r.status + " " + new URL(url).host);
    return await r.text();
  } catch (e) {
    if (attempt === 3) throw e;
    await new Promise(done => setTimeout(done, attempt * 4000));
  }
};
// A failed attempt keeps the date of the last successful comparison, which then expires.
function record(id, differences, note) {
  state[id] = { result: differences.length ? "changed" : "unchanged", checkedAt: now(), ...(note && { note }),
    ...(differences.length && { note: differences.join(" · ").slice(0, 600) }) };
  console.log(id, state[id].result, state[id].note ?? "");
}
function failed(id, error) {
  state[id] = { result: "unverified", ...state[id], lastError: { at: now(), message: String(error?.message ?? error).slice(0, 240) } };
  console.log(id, "attempt failed:", state[id].lastError.message);
}
async function check(id, fn) {
  try { record(id, await fn()); } catch (e) { failed(id, e); }
}

// Modules 1–10.
const report = join(mkdtempSync(join(tmpdir(), "sources-")), "report.json");
try { execFileSync("node", ["scripts/check-sources.mjs"], { env: { ...process.env, SOURCE_REPORT: report }, stdio: ["ignore", "ignore", "inherit"], timeout: 30 * 60000, maxBuffer: 1e8 }); } catch { /* A difference exits non-zero. The report decides. */ }
let modules = {};
try { modules = JSON.parse(readFileSync(report, "utf8")); } catch { console.error("No module report"); }
for (const s of SOURCES.filter(s => s.check)) {
  const m = modules[s.check];
  if (!m || m.result === "error") failed(s.id, m?.failures.at(-1) ?? "No result from check-sources");
  else record(s.id, m.failures);
}
// The dedicated Python comparison records Candidate List availability separately.
// Harmonised standards. Every decision that lists standards rests on Regulation
// (EU) No 1025/2012. Amendment links alone miss acts that correct an amendment.
async function decisions(pattern, script, list) {
  const query = `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT DISTINCT ?c ?t WHERE { ?b cdm:resource_legal_id_celex "32012R1025"^^xsd:string . ?a cdm:resource_legal_based_on_resource_legal ?b ; cdm:resource_legal_id_celex ?c ; cdm:work_date_document ?d .
FILTER(?d >= "2026-01-01"^^xsd:date) ?e cdm:expression_belongs_to_work ?a ; cdm:expression_uses_language <http://publications.europa.eu/resource/authority/language/ENG> ; cdm:expression_title ?t }`;
  const rows = JSON.parse(await get("https://publications.europa.eu/webapi/rdf/sparql?query=" + encodeURIComponent(query), { headers: { Accept: "application/sparql-results+json" } })).results.bindings;
  // Losing known decisions means the query failed, not that nothing changed.
  const known = readFileSync(script, "utf8");
  const found = rows.filter(r => pattern.test(r.t.value));
  if (rows.length < 15 || !found.some(r => known.includes(r.c.value))) throw Error("Incomplete list of standardisation decisions");
  // A corrigendum has no legal basis of its own. Ask for it by the acts in the script.
  const acts = [...new Set((list ? known.split(`"${list}": {`)[1].split("\"consolidated\"")[0] : known).match(/\b3\d{4}D\d{4}\b/g))];
  const corrections = JSON.parse(await get("https://publications.europa.eu/webapi/rdf/sparql?query=" + encodeURIComponent(`PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
SELECT DISTINCT ?b ?c WHERE { VALUES ?n { ${acts.map(a => `"${a}"^^<http://www.w3.org/2001/XMLSchema#string>`).join(" ")} } ?w cdm:resource_legal_id_celex ?n . BIND(?n AS ?b)
OPTIONAL { ?a cdm:resource_legal_corrects_resource_legal ?w ; cdm:resource_legal_id_celex ?c . ?e cdm:expression_belongs_to_work ?a ; cdm:expression_uses_language <http://publications.europa.eu/resource/authority/language/ENG> } }`), { headers: { Accept: "application/sparql-results+json" } })).results.bindings;
  if (new Set(corrections.map(r => r.b.value)).size !== acts.length) throw Error("Incomplete list of corrected decisions");
  return [...found.map(r => r.c.value), ...corrections.flatMap(r => r.c ? [r.c.value] : [])]
    .filter((c, i, all) => /^3\d{4}D/.test(c) && !known.includes(c) && all.indexOf(c) === i)
    .map(c => "New act " + c + ": " + (found.find(r => r.c.value === c)?.t.value.slice(0, 200) ?? "corrigendum"));
}
await check("standards-machinery", () => decisions(/2006\/42|2023\/1230|2023\/1586|\bmachinery\b/i, "scripts/machinery/import.py"));
await check("standards-ppe", () => decisions(/2016\/425|2023\/941\b|2026\/1279|protective equipment/i, "scripts/ppe/import.py"));
await check("standards-atex", () => decisions(/2014\/34|2022\/1668|explosive atmospheres/i, "scripts/standards/import.py", "atex"));
await check("standards-pressure", () => decisions(/2014\/68|2025\/165\b|pressure equipment/i, "scripts/standards/import.py", "pressure"));

// Annex II of the vehicle safety regulation: any amending or correcting act not yet reviewed.
await check("vehicle-safety", async () => {
  const query = `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT DISTINCT ?c WHERE { ?b cdm:resource_legal_id_celex "32019R2144"^^xsd:string . ?a cdm:resource_legal_amends_resource_legal|cdm:resource_legal_corrects_resource_legal ?b ; cdm:resource_legal_id_celex ?c }`;
  const rows = JSON.parse(await get("https://publications.europa.eu/webapi/rdf/sparql?query=" + encodeURIComponent(query), { headers: { Accept: "application/sparql-results+json" } })).results.bindings.map(r => r.c.value);
  const known = readFileSync("scripts/vehicles/import.py", "utf8").match(/REVIEWED_ACTS = \[([^\]]+)\]/)[1].match(/3\d{4}R\d{4}(?:R\(\d\d\))?/g);
  if (!known.every(c => rows.includes(c))) throw Error("Incomplete list of acts for Regulation (EU) 2019/2144");
  return rows.filter(c => !known.includes(c)).map(c => "New act " + c);
});
// Marine equipment: a new yearly act, or a corrigendum of the current one.
await check("marine-equipment", async () => {
  const query = `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT DISTINCT ?c ?t WHERE { { ?b cdm:resource_legal_id_celex "32014L0090"^^xsd:string . ?a cdm:resource_legal_based_on_resource_legal ?b } UNION
{ ?b cdm:resource_legal_id_celex "32026R1434"^^xsd:string . ?a cdm:resource_legal_amends_resource_legal|cdm:resource_legal_corrects_resource_legal ?b }
?a cdm:resource_legal_id_celex ?c . ?e cdm:expression_belongs_to_work ?a ; cdm:expression_uses_language <http://publications.europa.eu/resource/authority/language/ENG> ; cdm:expression_title ?t }`;
  const rows = JSON.parse(await get("https://publications.europa.eu/webapi/rdf/sparql?query=" + encodeURIComponent(query), { headers: { Accept: "application/sparql-results+json" } })).results.bindings;
  const known = readFileSync("scripts/marine/import.py", "utf8").match(/REVIEWED_ACTS = \[([^\]]+)\]/)[1].match(/3\d{4}R\d{4}/g);
  if (!known.includes("32026R1434") || !rows.some(r => r.c.value === "32026R1434")) throw Error("Incomplete list of marine equipment acts");
  return rows.filter(r => (/testing standards for marine equipment/i.test(r.t.value) || r.c.value.startsWith("32026R1434R")) && !known.includes(r.c.value)).map(r => "New act " + r.c.value);
});
// Inspection duties: any act that amends, corrects or repeals one of the EU laws and has not been read yet.
await check("inspection-duties-eu", async () => {
  const reviewed = JSON.parse(readFileSync("src/lib/inspection-duties/reviewed-acts.json", "utf8")), laws = Object.keys(reviewed);
  const query = `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT DISTINCT ?n ?c WHERE { VALUES ?n { ${laws.map(l => `"${l}"^^xsd:string`).join(" ")} } ?w cdm:resource_legal_id_celex ?n .
OPTIONAL { ?a cdm:resource_legal_amends_resource_legal|cdm:resource_legal_corrects_resource_legal|cdm:resource_legal_repeals_resource_legal ?w ; cdm:resource_legal_id_celex ?c } }`;
  const rows = JSON.parse(await get("https://publications.europa.eu/webapi/rdf/sparql?query=" + encodeURIComponent(query), { headers: { Accept: "application/sparql-results+json" } })).results.bindings;
  const found = law => rows.filter(r => r.n.value === law).flatMap(r => r.c ? [r.c.value] : []);
  // Losing a known act means the query failed, not that nothing changed.
  for (const law of laws) if (!rows.some(r => r.n.value === law) || !reviewed[law].every(c => found(law).includes(c))) throw Error("Incomplete list of acts for " + law);
  return laws.flatMap(law => found(law).filter(c => !reviewed[law].includes(c)).map(c => law + ": new act " + c));
});
await check("nando", async () => {
  const differences = [];
  const update = JSON.parse(readFileSync("data/freshness/nando-supplement.json","utf8"));
  for (const base of spec("module-11-nando").check_sources.rss_checks) {
    const c = base.legislation_id === update.legislation_id ? { ...base, ...update.evidence.rss } : base;
    if (c.url !== base.url) throw Error("Unexpected NANDO feed URL");
    const xml = await get(c.url);
    if (!/<rss|<channel/.test(xml)) throw Error("Unexpected NANDO feed " + c.legislation_id);
    const known = new Set(c.baseline_guids ?? []);
    const fresh = [...xml.matchAll(/<guid[^>]*>([^<]+)<\/guid>/g)].map(m => m[1].trim()).filter(g => !known.has(g));
    const title = new URL(c.url).searchParams.get("name").replace(".xml", "");
    if (fresh.length) differences.push(title + ": " + fresh.length + (fresh.length === 10 ? " or more" : "") + " newer notifications");
    else if ((xml.match(/<item[\s>]/g) || []).length !== c.baseline_items ||
             createHash("sha256").update(xml).digest("hex") !== c.baseline_sha256)
      differences.push(title + ": feed changed without a new notification ID. Review the existing entries.");
  }
  return differences;
});
await check("nl-bbl-bal", async () => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam" }).format(new Date());
  const differences = [];
  for (const id of ["BWBR0041297", "BWBR0041330"]) {
    const xml = await get(`https://zoekservice.overheid.nl/sru/Search?x-connection=BWB&operation=searchRetrieve&version=1.2&query=dcterms.identifier==${id}%20AND%20overheidbwb.geldigheidsdatum=${today}`);
    const version = xml.match(/<overheidbwb:toestand>[^<]*\/(\d{4}-\d{2}-\d{2}\/\d+)<\/overheidbwb:toestand>/)?.[1];
    if (!version) throw Error("No current version of " + id);
    if (version !== "2026-12-18/0") differences.push(id + " version in force " + version + ", indexed 2026-12-18/0");
  }
  return differences;
});
await check("ea-directory", async () => {
  const expected = spec("module-13-ea-rva").check_sources.checks.find(c => c.id === "m13-ea-directory");
  const page = JSON.parse(await get(expected.url))[0]?.content?.rendered ?? "";
  const cards = page.split('<div class="ea-members-container">').slice(1);
  if (cards.length < 30) throw Error("Unexpected EA directory page");
  const text = (card, tag) => card.match(new RegExp("<" + tag + "[^>]*>([\\s\\S]*?)</" + tag + ">"))?.[1].replace(/<[^>]+>/g, "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, "&").trim();
  const list = cards.map(c => text(c, "h5") + "|" + text(c, "h4")).sort().join("\n") + "\n";
  const same = createHash("sha256").update(list).digest("hex") === expected.expect.nab_list_sha256;
  if (cards.length === expected.expect.nab_card_count && same) return [];
  return ["EA directory lists " + cards.length + " bodies, indexed " + expected.expect.nab_card_count + (cards.length === expected.expect.nab_card_count ? ", with a changed name or acronym" : "")];
});
writeFileSync(FILE, JSON.stringify(state, null, 1) + "\n");
