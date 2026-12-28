// Compare the live site with the clock. Restart late jobs and keep one issue
// up to date. A comment, and so a mail, follows only when the problems change.
import { pathToFileURL } from "node:url";
import { evaluate } from "../../src/lib/freshness.js";

// Blocked endpoints still appear in the report. Wait for the next daily attempt.
const NO_RETRY = new Set(["reach-candidate-list"]);
const TITLE = "Data freshness: sources that need attention";

export function plan(sources, now = Date.now()) {
  const seen = sources.map(s => ({ ...evaluate(s, now), workflow: s.workflow, daily: s.maxAgeHours <= 72 }));
  // Daily jobs are restarted after 26 hours, well before users see "overdue".
  const restart = [...new Set(seen.filter(s => s.workflow && !NO_RETRY.has(s.id) && s.status !== "not_monitored" &&
    (!Number.isFinite(Date.parse(s.attemptedAt)) || Date.parse(s.attemptedAt) > now + 3600000 ||
      now - Date.parse(s.attemptedAt) > (s.daily ? 26 : 168) * 3600000)).map(s => s.workflow))];
  const problems = seen.filter(s => !["current", "not_monitored"].includes(s.status));
  return { restart, problems };
}
export function issueBody(problems, extra = []) {
  const cell = v => String(v ?? "").replace(/[|\r\n]+/g, " ").replace(/@/g, "@\u200b").slice(0, 400);
  return ["The monitor maintains this issue. It closes the issue when everything is resolved. Affected answers already warn users.", "",
    "| Source | Status | Last comparison | Detail |", "| --- | --- | --- | --- |",
    ...problems.map(p => `| [${cell(p.covers)}](${p.official}) | ${p.status} | ${cell(p.checkedAt ?? "never")} | ${cell([p.note, p.drift && `added ${p.drift.added.count}, removed ${p.drift.removed.count}, changed ${p.drift.changed.count}`, p.lastError && "Last attempt: " + p.lastError.message].filter(Boolean).join(" · "))} |`),
    ...extra.map(e => "\n" + cell(e)), "",
    "`changed_at_source`: review the change, update the snapshot and its pin, and release through a pull request. `overdue` or `unverified`: open the workflow log. See `docs/freshness.md`."].join("\n");
}

async function main() {
  const repo = process.env.GITHUB_REPOSITORY, owner = repo.split("/")[0];
  const api = async (path, method = "GET", body) => {
    const r = await fetch("https://api.github.com/repos/" + repo + path, { method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30000),
      headers: { Authorization: "Bearer " + process.env.GH_TOKEN, Accept: "application/vnd.github+json", "User-Agent": "techcodex-freshness" } });
    if (!r.ok) throw Error(method + " " + path + " HTTP " + r.status);
    return r.status === 204 ? null : r.json();
  };
  let sources, extra = [];
  try {
    const r = await fetch("https://techcodex.org/freshness.json", { headers: { "Cache-Control": "no-cache" }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw Error("HTTP " + r.status);
    sources = (await r.json()).sources;
  } catch (e) {
    // Without the live file the repository still tells which jobs are late.
    extra.push("techcodex.org/freshness.json could not be read: " + e.message);
    sources = (await import("./registry.mjs")).collect();
  }
  const { restart, problems } = plan(sources);
  for (const workflow of restart) {
    const { workflow_runs: runs } = await api("/actions/workflows/" + workflow + "/runs?per_page=5&branch=main");
    if (runs.some(r => r.status !== "completed")) { console.log(workflow, "is already running"); continue; }
    // Two starts in twelve hours are enough. After that a person must look.
    if (runs.filter(r => Date.now() - Date.parse(r.created_at) < 12 * 3600000).length >= 2) { console.log(workflow, "was already retried"); continue; }
    await api("/actions/workflows/" + workflow + "/dispatches", "POST", { ref: "main" });
    console.log("Restarted", workflow);
  }
  // The issue author is checked so that nobody else can steer this text.
  const open = (await api("/issues?state=open&per_page=100")).find(i => i.title === TITLE && i.user.login === "github-actions[bot]");
  const marker = "<!-- " + [...problems.map(p => p.id + ":" + p.status), ...(extra.length ? ["site"] : [])].sort().join(",") + " -->";
  console.log(marker);
  if (!problems.length && !extra.length) {
    if (open) {
      await api("/issues/" + open.number + "/comments", "POST", { body: "All monitored sources are current again." });
      await api("/issues/" + open.number, "PATCH", { state: "closed" });
    }
    return;
  }
  const body = issueBody(problems, extra) + "\n\n" + marker;
  if (!open) return void await api("/issues", "POST", { title: TITLE, body, assignees: [owner] });
  await api("/issues/" + open.number, "PATCH", { body });
  if (!open.body.includes(marker)) await api("/issues/" + open.number + "/comments", "POST", { body: "The list of affected sources changed. See the table above." });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
