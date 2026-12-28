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
export function nationalEvidence(code, raw, original, report, now = Date.now()) {
  if (!supported.includes(code) || !report || original.result === "changed") return original;
  // An importer's rejection of changed content must be investigated.
  if (original.lastError && !/(?:HTTP(?: Error)? (?:403|408|5\d\d)\b|Timeout|ConnectionError)/.test(original.lastError.message)) return original;
  const last = Math.max(...[original.checkedAt,original.attemptedAt,original.lastError?.at].filter(Boolean).map(Date.parse),0);
  const started = Date.parse(report.startedAt);
  const time = report.checkedAt ?? report.attemptedAt;
  const end = Date.parse(time);
  if (!dated(report.startedAt) || !dated(time) || end < started || end > now || end - started > 3600000 || !(end > last)) return original;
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
  if (!coverage?.registrationsCompared || coverage.retainedRegistrations < 0 ||
      coverage.registrationsCompared + coverage.retainedRegistrations !== report.records) return original;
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
