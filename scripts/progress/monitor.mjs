// Read the official lists, keep every version and record what changed per country.
// A failed or doubtful reading never replaces the last good one or its date.
import { execFile } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { LISTS, assessors, changes, complete, countryName, feedIsEmpty, nandoPage, openSigned, plausible, sha256, sorted, wallets } from "./lists.mjs";

const run = promisify(execFile);
const AGENT = "TechCodex-source-check/0.2 (+https://techcodex.org)";
const stamp = () => new Date().toISOString().slice(0, 19) + "Z";
async function retry(work) {
  for (let attempt = 1; ; attempt++) try { return await work(attempt); } catch (e) {
    if (attempt === 3) throw e;
    await new Promise(done => setTimeout(done, attempt * 5000));
  }
}
const get = url => retry(async () => {
  const r = await fetch(url, { signal: AbortSignal.timeout(60000), headers: { "User-Agent": AGENT } });
  if (!r.ok) throw Error("HTTP " + r.status + " " + new URL(url).host);
  return r.text();
});
// The NANDO pages are built in the browser, so a browser has to open them.
const render = (url, read) => retry(async attempt => {
  const profile = mkdtempSync(join(tmpdir(), "nando-"));
  try {
    // The error of a failed start holds the full command. Keep that out of public data.
    const { stdout } = await run(process.env.CHROME || "google-chrome", ["--headless=new", "--disable-gpu", "--no-first-run",
      "--user-data-dir=" + profile, "--virtual-time-budget=" + attempt * 25000, "--dump-dom", url], { timeout: 120000, maxBuffer: 5e7 })
      .catch(() => { throw Error("The browser could not open the NANDO page"); });
    return read(stdout);
  } finally { rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); }
});
async function readList(l) {
  if (l.kind === "signed") {
    const { list, version } = openSigned(await get(l.url), l.type);
    return { entries: wallets(list), version };
  }
  if (l.kind === "json") {
    const raw = await get(l.url);
    return { entries: assessors(JSON.parse(raw)), version: { sha256: sha256(raw) } };
  }
  const entries = await render(l.url, html => complete(nandoPage(html, l.columns)));
  if (!entries.length) {
    if (!l.feed) throw Error("The list is empty, which cannot be confirmed");
    if (!feedIsEmpty(await get(l.feed))) throw Error("The page is empty, but the publisher's feed is not");
    await render(l.control, html => {
      if (!nandoPage(html, l.columns, l.controlText).rows.length) throw Error("The control search returned nothing, so this result proves nothing");
    });
  }
  return { entries, version: { sha256: sha256(JSON.stringify(sorted(entries))) } };
}

export async function update(dir, lists = LISTS, reader = readList, clock = stamp, accept = "") {
  mkdirSync(join(dir, "versions"), { recursive: true });
  const log = join(dir, "history.json"), history = existsSync(log) ? JSON.parse(readFileSync(log, "utf8")) : [];
  const save = (file, value) => writeFileSync(join(dir, file), JSON.stringify(value, null, 1) + "\n");
  const report = [];
  for (const l of lists) {
    const file = l.id + ".json", path = join(dir, file);
    const before = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
    try {
      const { entries: rows, version } = await reader(l), entries = sorted(rows);
      // A maintainer can accept one reviewed loss by hand, for exactly this content.
      const content = l.id + ":" + version.sha256.slice(0, 12);
      try { plausible(before, entries, version, accept === content); } catch (e) { throw Error(e.message + " (" + content + ")"); }
      const now = clock(), found = before?.checkedAt ? changes(before.entries, entries) : [];
      if (!before?.checkedAt || found.length || before.version.sha256 !== version.sha256)
        save(join("versions", l.id + "-" + now.slice(0, 10) + "-" + version.sha256.slice(0, 8) + ".json"), { id: l.id, readAt: now, source: l.url, version, entries });
      history.push(...found.map(c => ({ at: now, list: l.id, ...c })));
      save(file, { id: l.id, title: l.title, checkedAt: now, official: l.official, source: l.url, version, entries,
        meaning: "A country that is not listed has no public entry at the time of the check. This does not show that nothing exists there." });
      report.push({ list: l, count: entries.length, first: !before?.checkedAt, found });
    } catch (e) {
      const lastError = { at: clock(), message: String(e?.message ?? e).split("\n")[0].slice(0, 240) };
      // Without an earlier good reading there is nothing to publish.
      if (before) save(file, { ...before, lastError });
      report.push({ list: l, error: lastError.message });
    }
  }
  save("history.json", history);
  return report;
}
// Text from publishers is shown as text. No mentions, links, images or issue references.
const cell = v => String(v ?? "").replace(/\s+/g, " ").slice(0, 300).replace(/[\\`*_{}\[\]()!|~<>&]/g, "\\$&").replace(/([@#:])/g, "$1\u200b");
export function summary(report) {
  return ["| List | Result |", "| --- | --- |", ...report.map(r => `| [${r.list.title}](${r.list.official}) | ${r.error ? "Not read: " + cell(r.error) : r.count + " entries" + (r.first ? ", first reading" : r.found.length ? ", " + r.found.length + " changes" : ", no change")} |`)].join("\n");
}
const state = (versions = []) => versions.map(v => `version ${cell(v.version)}, ${v.claimed.length} of ${v.functions} functions claimed, ${v.certified.length} certified`).join("; ");
export function message(report) {
  return report.filter(r => r.found?.length).map(r => `**[${r.list.title}](${r.list.official})**\n` + r.found.map(c => {
    const other = c.fields?.filter(f => f !== "versions") ?? [];
    const detail = [c.fields?.includes("versions") && `${state(c.before.versions)} → ${state(c.after.versions)}`, !c.fields && c.after?.versions && state(c.after.versions), other.length && "fields: " + other.join(", ")].filter(Boolean);
    return `- ${countryName(c.country)}: ${cell(c.name)} ${c.change === "added" ? "listed" : c.change === "removed" ? "no longer listed" : "changed"}${detail.length ? " (" + detail.join("; ") + ")" : ""}`;
  }).join("\n")).join("\n\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = await update("data/progress", LISTS, readList, stamp, process.env.ACCEPT ?? "");
  const text = summary(report);
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + "\n");
  if (process.env.MESSAGE_FILE) writeFileSync(process.env.MESSAGE_FILE, message(report));
  // The failures themselves must be published. The workflow fails afterwards.
  if (process.env.FAILED_FILE && report.some(r => r.error)) writeFileSync(process.env.FAILED_FILE, text);
}
