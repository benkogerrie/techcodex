// Decide at request time whether a snapshot may be treated as current.
// A build cannot do this: a stopped monitor would keep its last good label.
import { pendingFlag } from "./pending-amendments.js";
const HOUR = 3600000;
export const STATUSES = {
  current: "Compared with the source within the allowed period. No difference found, or the new edition was published here. Where pendingAmendments is present, published changes are not yet in the text shown.",
  changed_at_source: "The source has changed since this snapshot. Open the official source before relying on it.",
  overdue: "The last successful comparison is older than the allowed period. Open the official source.",
  unverified: "The source could not be compared automatically. Open the official source.",
  not_monitored: "No automatic comparison exists. The snapshot date is the only assurance.",
};
const rank = ["current","not_monitored","unverified","overdue","changed_at_source"];

export function evaluate(source, now = Date.now()) {
  const { id, covers, snapshotAt, checkedAt, maxAgeHours, result, note, drift, lastError, official } = source;
  const age = checkedAt ? (now - Date.parse(checkedAt)) / HOUR : NaN;
  let status;
  if (result === "not_monitored") status = "not_monitored";
  else if (result === "changed") status = "changed_at_source";
  else if (!["published","unchanged"].includes(result) || !Number.isFinite(age) ||
           !Number.isFinite(maxAgeHours) || maxAgeHours <= 0 ||
           (lastError && !(Date.parse(lastError.at) < Date.parse(checkedAt)))) status = "unverified";
  // Small clock differences are harmless. A future date is not evidence.
  else if (age < -1) status = "unverified";
  else if (age > maxAgeHours) status = "overdue";
  else status = "current";
  const pending = pendingFlag(id);
  return { id, covers, status, snapshotAt, ...(pending && { pendingAmendments: pending }), ...(source.comparison && {comparison:source.comparison}), checkedAt: checkedAt ?? null,
    ageHours: Number.isFinite(age) ? Math.max(0, Math.round(age)) : null, maxAgeHours: maxAgeHours ?? null,
    official, attemptedAt: source.attemptedAt ?? lastError?.at ?? checkedAt ?? null, ...(note && { note }), ...(drift && { drift }), ...(lastError && { lastError }) };
}
export const worst = list => list.reduce((a, b) => rank.indexOf(b.status) > rank.indexOf(a) ? b.status : a, "current");

/** Short form attached to other answers. Registrations stay in get_data_freshness. */
export function brief({ id, comparison, status, snapshotAt, checkedAt, ageHours, note, drift, lastError, pendingAmendments }) {
  return { source: id, status, snapshotAt, checkedAt, ageHours, ...(pendingAmendments && { pendingAmendments }), ...(note && { note }),
    ...(comparison?.directEchaTable && { directEchaTable:comparison.directEchaTable }),
    ...(lastError && { lastError }),
    ...(drift && { drift: { added: drift.added.count, removed: drift.removed.count, changed: drift.changed.count } }),
    ...(status !== "current" && { advice: STATUSES[status] }) };
}
export function driftOf(source, registration) {
  const key = s => s.replace(/\s/g, "").toUpperCase();
  return ["removed", "changed", "added"].find(k => source.drift?.[k].registrations.some(r => key(r) === key(registration)));
}
export const foodSources = ["food-editions","food-publications"];
const byTool = {
  lookup_food_law: foodSources, lookup_inspection_requirements: ["workplace-inspections"],
  find_inspection_duties: ["inspection-duties-eu", "inspection-duties-national", "workplace-inspections"],
  lookup_substance: ["reach-oel", "reach-candidate-list"], lookup_classification: ["nace"],
};
const byRule = {
  "harmonised-standard": ["standards-machinery", "standards-ppe", "standards-atex", "standards-pressure"], "machinery-standard": ["standards-machinery"],
  "vehicle-safety": ["vehicle-safety"], "marine-equipment": ["marine-equipment"], "machinery-application": ["machinery"], "data-act-switching": ["data-act"],
};
/** Which sources support an answer. Returns [] where a tool reports its own dates. */
export function sourcesFor(sources, tool, args = {}) {
  const wanted = new Set(byTool[tool] ?? []);
  if (tool === "verify_claim") for (const id of byRule[args.rule] ?? []) wanted.add(id);
  if (tool === "verify_batch") for (const c of Array.isArray(args.claims) ? args.claims : [])
    for (const s of c?.rule ? byRule[c.rule] ?? [] : sources.filter(s => s.country && s.country === c?.country).map(s => s.id)) wanted.add(s);
  const module = [args.module, args.slug, args.id].find(v => typeof v === "string");
  // The Dutch tools default to NL when no country is given.
  const registerTool = /accredit/.test(tool) && tool !== "search_eu_accreditations";
  const german = args.language === "DE" || [args.registration, ...(Array.isArray(args.registrations) ? args.registrations : [])]
    .some(r => typeof r === "string" && r.replace(/\s/g,"").toUpperCase().startsWith("D-"));
  const country = registerTool ? args.country ?? (german ? "DE" : "NL") : undefined;
  return sources.filter(s => wanted.has(s.id) || (module && s.modules?.includes(module)) || (country && s.country === country));
}
