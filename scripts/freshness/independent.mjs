// Validate each measurement against both the snapshot and the programs that produced it.
// Only the secondary Python job reads the external data. Builds do not advance the clock.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const digest = value => createHash("sha256").update(value).digest("hex");
const fingerprint = path => digest(readFileSync(path));
const canonical = value => Array.isArray(value) ? value.map(canonical) :
  value && typeof value === "object" ? Object.fromEntries(Object.keys(value).sort().map(k => [k,canonical(value[k])])) : value;

export function frame(code, data) {
  const copy = structuredClone(data);
  if (code === "LT") {
    const suffix = " · retrieved " + copy.checkedAt.slice(0,10);
    if (!copy.attribution.endsWith(suffix)) throw Error("LASA attribution date");
    copy.attribution = copy.attribution.slice(0,-suffix.length);
    for (const row of copy.records) {
      if (!row.officialLinks?.length) throw Error("Missing LASA links");
      for (const link of row.officialLinks) {
        if (link.checkedAt !== copy.checkedAt) throw Error("LASA link date");
        delete link.checkedAt;
      }
    }
    delete copy.checkedAt;
  }
  const key = row => row.reg.toUpperCase().replaceAll(" ", "") + "\0" + (row.siteCode ?? "A");
  if (new Set(copy.records.map(key)).size !== copy.records.length) throw Error("Duplicate site");
  copy.records.sort((a,b) => key(a) < key(b) ? -1 : 1);
  return digest(JSON.stringify(canonical(copy)));
}

const supported = ["IT","FR","LT"];
const dated = value => /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(value) && Number.isFinite(Date.parse(value));
export function nationalCoverage(code, data) {
  const compared = data.records.filter(r => {
    if (code === "LT") return true;
    if (r.link === data.dataset.url) return true;
    if (code === "FR") return ["profile","certificate","document"].includes(r.sourceKind);
    return Boolean(r.sourceKind) || r.link.startsWith(data.piemonte.url+"#page=");
  }).length;
  const links = data.records.reduce((n,r) => n + (r.officialLinks?.length ?? 0),0);
  return {registrationsCompared:compared, retainedRegistrations:data.records.length - compared,
    retainedMethodRows:data.records.reduce((n,r) => n+r.rows.length,0), listedLinksCompared:links,
    linksListedBySource:code === "LT" ? links : 0, retainedLinks:code === "LT" ? 0 : links};
}

export function nationalEvidence(code, raw, original, report, now = Date.now()) {
  if (!supported.includes(code) || !report || original.result === "changed") return original;
  // An importer's rejection of changed content must be investigated.
  if (report.result === "unchanged" && original.lastError && !/(?:HTTP(?: Error)? (?:403|408|5\d\d)\b|Timeout|ConnectionError)/.test(original.lastError.message)) return original;
  const last = Math.max(...[original.checkedAt,original.attemptedAt,original.lastError?.at].filter(Boolean).map(Date.parse),0);
  const started = Date.parse(report.startedAt);
  const time = report.checkedAt ?? report.attemptedAt;
  const end = Date.parse(time);
  if (!dated(report.startedAt) || !dated(time) || end < started || end > now || end - started > 3600000 || (report.result !== "changed" && (!(end > last) || started < last))) return original;
  // A newer failed independent measurement cannot advance any successful clock.
  if (report.result === "unverified") {
    if (report.lastError?.at !== time) return original;
    return {...original,result:"unverified",attemptedAt:time,lastError:report.lastError,
      note:"Independent register comparison failed. Verify the official publication."};
  }
  const data = JSON.parse(raw);
  if (data.code !== code || report.snapshotSha256 !== digest(raw) ||
      report.importerSha256 !== fingerprint("scripts/eu/official/" + code.toLowerCase() + ".py") ||
      report.helperSha256 !== fingerprint("scripts/eu/official/fetch_public.py") ||
      report.validatorSha256 !== fingerprint("src/lib/national-sources.mjs") ||
      report.checkerSha256 !== fingerprint("scripts/freshness/secondary.py") ||
      (code === "LT" && report.noticesSha256 !== fingerprint("data/eu/review/notices.json")) ||
      report.records !== data.records.length || report.frameSha256 !== frame(code,data) ||
      !/^[a-f0-9]{64}$/.test(report.candidateFrameSha256) || !/^[a-f0-9]{64}$/.test(report.candidateSha256) ||
      report.lastError || !report.checkedAt) return original;
  const coverage = report.coverage;
  if (!coverage?.registrationsCompared ||
      Object.entries(nationalCoverage(code,data)).some(([key,n]) => coverage[key] !== n)) return original;
  if (code !== "LT" && report.result === "unchanged" && report.candidateSha256 !== report.snapshotSha256) return original;
  const changed = report.candidateFrameSha256 !== report.frameSha256;
  if (report.result !== (changed ? "changed" : "unchanged")) return original;
  const {registrationsCompared:n, retainedRegistrations:m, linksListedBySource:links} = coverage;
  const note = [changed ? "Independent comparison found a difference. Review before use." :
    "Independent Python check matched the official sources for " + n + " records.",
    m ? m + " additional references remain dated manual reviews." : "",
    links ? links + " published links compared as listed. The links were not individually opened." : "",
    "Method labels remain dated reviews.", original.lastError ? "Earlier primary job failed." : ""].filter(Boolean).join(" ");
  return {...original, result:report.result, checkedAt:time, attemptedAt:time, note,
    comparison:{method:"independent",startedAt:report.startedAt,coverage,snapshotSha256:report.snapshotSha256,
      primaryAttemptAt:original.attemptedAt ?? original.lastError?.at ?? null}};
}

// Keep membership checks separate from the direct table and legal decisions.
export const publications = [
  "https://reach-info.ineris.fr/focus/svhc-et-articles",
  "https://www.bulletin-officiel.developpement-durable.gouv.fr/documents/Bulletinofficiel-0034110/TECP2519265V.pdf",
  "https://www.miljodirektoratet.no/aktuelt/fagmeldinger/2025/november-2025/nytt-stoff-pa-kandidatlista/",
  "https://www.miljodirektoratet.no/aktuelt/fagmeldinger/2026/februar-2026/nye-stoffer-pa-kandidatlista/",
  "https://www.fedlex.admin.ch/filestore/fedlex.data.admin.ch/eli/oce/2025/101/de/xlsx/fedlex-data-admin-ch-eli-oce-2025-101-de-xlsx.xlsx",
  "https://www.anmeldestelle.admin.ch/dam/de/sd-web/7A5uWyeM7l3m/Erl%C3%A4uterungen_%C3%84nderung_Anhang_3_ChemV_IKT1.2.27_July2026.pdf"
];

function candidateValid(report, now) {
  const meta = report.comparison;
  const end = report.attemptedAt;
  const start = meta?.startedAt;
  if (!dated(end) || !dated(start) || end < start || Date.parse(end) > now ||
      Date.parse(end) - Date.parse(start) > 3600000 || meta.method !== "authority_crosscheck" ||
      !meta.inputs || meta.inputs.snapshot !== fingerprint("src/data/reach/generated/svhc.json")) return false;
  for (const name of ["candidate.py","svhc_edition.py","swiss_svhc.py","swiss-svhc-pins.json","supplement.py"])
    if (meta.inputs[name] !== fingerprint("scripts/freshness/"+name)) return false;
  if (report.result === "unverified") return true;
  if (report.checkedAt !== end || report.lastError || meta.directEchaTable !== "unverified") return false;
  if (report.result === "changed") return meta.edition === "changed" || meta.swiss === "changed";
  return report.result === "unchanged" && meta.edition === "edition_match" && meta.swiss === "unchanged" &&
    meta.coverage?.identities === 253 && meta.coverage?.reasonsCompared === 253 &&
    JSON.stringify(meta.publications) === JSON.stringify(publications);
}

function later(original, start, end) {
  return [original.checkedAt,original.attemptedAt,original.lastError?.at].every(
    t => !t || (Date.parse(t) <= Date.parse(start) && Date.parse(t) < Date.parse(end)));
}

export function candidateEvidence(original, report, now = Date.now()) {
  if (original.result === "changed") return original;
  if (original.result === "unchanged" && !candidateValid(original,now))
    original = {...original,result:"unverified",note:"Recheck the Candidate List against the current snapshot and publications."};
  if (!report || !candidateValid(report,now)) return original;
  if (report.result === "changed") return report;
  if (!later(original,report.comparison.startedAt,report.attemptedAt)) return original;
  if (report.result === "unverified")
    return {...original,result:"unverified",attemptedAt:report.attemptedAt,comparison:report.comparison,
      note:report.note,lastError:{at:report.attemptedAt,message:report.note}};
  return {...report,comparison:{...report.comparison,independent:true},...(original.lastError && {lastError:original.lastError}),
    note:"Independent check. " + report.note};
}

export const inspectionFiles = ["scripts/freshness/supplement.py","scripts/freshness/bund.py",
  "data/freshness/supplement-pins.json","src/data/inspections.ts"];
export function inspectionEvidence(original, report, now = Date.now()) {
  if (!report || original.result === "changed" ||
      inspectionFiles.some(path => report.inputs?.[path] !== fingerprint(path))) return original;
  const {attemptedAt:end,startedAt:start,result,note,counts} = report;
  if (!dated(end) || !dated(start) || end < start || Date.parse(end) > now ||
      Date.parse(end) - Date.parse(start) > 3600000) return original;
  if (result === "changed" && counts?.changed > 0 && report.checkedAt === end)
    return {result,checkedAt:end,attemptedAt:end,note};
  if (!later(original,start,end)) return original;
  if (result === "unverified")
    return {...original,result,note,attemptedAt:end,lastError:{at:end,message:note}};
  if (original.result === "unverified" && !original.transientFailuresOnly) return original;
  const total = JSON.parse(readFileSync("data/freshness/supplement-pins.json")).workplace.sources.length;
  if (result !== "unchanged" || report.checkedAt !== end || report.lastError ||
      counts?.unchanged !== total || counts.changed || counts.unverified || total < 24) return original;
  return {result,checkedAt:end,attemptedAt:end, note:"Independent comparison. " + note,
    comparison:{method:"independent",startedAt:start,coverage:counts},
    ...(original.lastError && {lastError:original.lastError})};
}
