const date = { type: "string", format: "date", description: "Inclusive UTC observation day, YYYY-MM-DD." };
export const changesSchema = {
  type: "object", required: ["country"], additionalProperties: false,
  properties: {
    country: { type: "string", enum: ["NL", "DE"] },
    registration: { type: "string", maxLength: 40, description: "Exact RvA or DAkkS registration." },
    from: date, to: date,
    offset: { type: "integer", minimum: 0 },
    limit: { type: "integer", minimum: 1, maximum: 30, default: 10 },
  },
};

function day(s) {
  return typeof s === "string" && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(s) &&
    Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
}

function instant(s) {
  if (typeof s !== "string" || !day(s.slice(0, 10)) ||
      !/^T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(s.slice(10))) return null;
  return Number.isFinite(Date.parse(s)) ? new Date(s).toISOString() : null;
}

function validate(args) {
  if (!args || typeof args !== "object" || Array.isArray(args) ||
      Object.keys(args).some(k => !Object.hasOwn(changesSchema.properties, k)) ||
      !["NL", "DE"].includes(args.country)) throw Error("Provide country NL or DE and supported filters");
  const { country, from, to, limit = 10, offset = 0 } = args;
  if ((from !== undefined && !day(from)) || (to !== undefined && !day(to)) || (from && to && from > to))
    throw Error("Expected ordered UTC dates YYYY-MM-DD");
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 30 || !Number.isSafeInteger(offset) || offset < 0)
    throw Error("Use limit 1–30 and non-negative integer offset");
  let registration = null;
  if (args.registration !== undefined) {
    const pattern = country === "NL" ? /^[A-Z]\d{3,5}$/ : /^D-[A-Z0-9-]{6,38}$/;
    registration = typeof args.registration === "string" ? args.registration.toUpperCase().replace(/ /g, "") : "";
    if (!pattern.test(registration) || args.registration.length > 40)
      throw Error("Expected a registration for the selected country");
  }
  return { country, registration, from: from ?? null, to: to ?? null, limit, offset };
}

export async function getChanges(args, load) {
  const filters = validate(args);
  const { country, registration, from, to, limit, offset } = filters;
  const path = country === "NL" ? "/rva-data/changes.json" : "/dakks-data/changes.json";
  const base = { ...filters, source: "https://techcodex.org" + path };
  const unknown = {
    ...base, result: "unknown", checkedAt: null, total: null, changes: [], nextOffset: null,
    currentNotices: null, retention: null, warning: "Observation feed unavailable or incomplete. Check the official register.",
  };
  let feed;
  try { feed = await load(path); } catch { return unknown; }
  const checkedAt = instant(feed?.checkedAt);
  if (!checkedAt || !Array.isArray(feed.changes)) return unknown;
  const matches = row => !registration || row.registration === registration;
  // RvA publishes notice entries. The DAkkS feed supplies only an aggregate.
  // Never apply historical filters to notices from the current snapshot.
  let currentNotices = null;
  if (country === "NL" && Array.isArray(feed.notices) && feed.notices.every(n => n?.registration)) {
    const items = feed.notices.filter(matches);
    currentNotices = { asOf: checkedAt, total: items.length, items: items.slice(0, 30) };
  } else if (country === "DE" && Number.isSafeInteger(feed.notices) && feed.notices >= 0) {
    currentNotices = { asOf: checkedAt, countryTotal: feed.notices, items: null };
  }
  const selected = [];
  let earliest = null;
  for (const row of feed.changes) {
    const observed = instant(row?.observed);
    if (!observed || observed > checkedAt || !row.registration || !row.kind || !row.source) return unknown;
    if (!earliest || earliest > observed) earliest = observed;
    const d = observed.slice(0, 10);
    if (!matches(row) || (from && d < from) || (to && d > to)) continue;
    selected.push({ observed, row });
  }
  selected.sort((a, b) => b.observed.localeCompare(a.observed));
  const total = selected.length;
  const changes = selected.slice(offset, offset + limit).map(({ row }) => row);
  const cap = country === "NL" ? 2000 : null;
  const atCap = cap !== null && feed.changes.length >= cap;
  const uncertain = !earliest || (from && from < earliest.slice(0, 10)) ||
    (to && (to > checkedAt.slice(0, 10) || to < earliest.slice(0, 10))) ||
    (from && from > checkedAt.slice(0, 10)) || (atCap && (!from || from <= earliest.slice(0, 10)));
  return {
    ...base, checkedAt, total, changes, nextOffset: offset + limit < total ? offset + limit : null,
    result: total ? "observed" : uncertain ? "unknown" : "none_observed",
    retention: { retained: feed.changes.length, cap, atCap, earliestObserved: earliest, monitoringStart: null },
    currentNotices,
    warning: "Retained observations only. Observation times can differ from decision dates. Current notices are separate. Missing events or removed notices prove neither status nor absence of change.",
  };
}
