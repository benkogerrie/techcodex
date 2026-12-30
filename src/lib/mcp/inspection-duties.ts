import { countryCode } from "../countries.js";
import { ASSETS, countries, duties, euDuties, EVIDENCE, EXCLUDED, findAsset, levelOf, LEVELS, matrix, READING, REVIEWED, SCOPE, tally } from "../inspection-duties/index.js";
import { workplace } from "../inspection-duties";
import { READ_ONLY_ANNOTATIONS } from "./protocol";
import type { McpTool } from "./tools";

const invalid = (message: string, data?: unknown) => ({ ok: false as const, error: { code: "invalid_params" as const, message, ...(data ? { data } : {}) } });
export const inspectionDutiesTool: McpTool = {
  name: "find_inspection_duties",
  description:
    "Find which periodic inspections the law requires in an EU country for vehicles (MOT/APK/TÜV), trucks, buses, lifts, electrical installations, heating, cooling, pressure equipment, cranes, forklifts, work platforms, sprayers, ships, aircraft and more: how often, by whom and under which law. Give country and asset for one answer, country for all assets, asset to compare 27 countries, or nothing for the coverage. Read level: it says whether the interval is national law, an overview that was not compared with the act, a Commission report, an EU minimum or not recorded. not_researched never means that there is no duty.",
  inputSchema: { type: "object", additionalProperties: false, properties: {
    country: { type: "string", maxLength: 40, description: "EU country code or English name, e.g. CZ." },
    asset: { type: "string", maxLength: 60, description: "What is inspected, e.g. lift, truck, crane, heating-ac. Call without arguments for all keys." },
  } },
  annotations: READ_ONLY_ANNOTATIONS,
  handler(args) {
    const { country, asset, ...rest } = args as Record<string, unknown>;
    if (Object.keys(rest).length || [country, asset].some(v => v !== undefined && typeof v !== "string")) return invalid("Use country and asset as text, or leave them out.");
    let code: string | undefined;
    try { if (country !== undefined) code = countryCode(country); } catch { /* Handled below. */ }
    const place = countries.find(c => c.code === code);
    if (country !== undefined && !place) return invalid("Use an EU country.", { countries: countries.map(c => c.code) });
    const found = asset === undefined ? undefined : findAsset(asset);
    if (found && typeof found !== "string")
      return invalid(found.candidates.length ? "This word is not specific enough. Choose one." : "No recorded asset matches. This does not mean that no inspection is required.", { ...(found.candidates.length && { candidates: found.candidates }), assets: Object.keys(ASSETS), notCovered: EXCLUDED });
    const key = found as string | undefined, titles = ASSETS as Record<string, { title: string }>;
    const base = { reviewedAt: REVIEWED, scope: SCOPE, reading: READING, levels: LEVELS };
    if (place && key) {
      const d = duties(place.code, key, workplace);
      return { ok: true, data: { country: place.code, name: place.name, asset: key, title: titles[key].title, level: levelOf(d), ...d, evidence: EVIDENCE, ...base } };
    }
    if (place) {
      const all = Object.keys(ASSETS).map(a => ({ asset: a, title: titles[a].title, ...duties(place.code, a, workplace) }));
      return { ok: true, data: { country: place.code, name: place.name, assets: all.map(a => ({ asset: a.asset, title: a.title, level: levelOf(a),
        intervals: [...a.national, ...a.eu].map((e: any) => ({ ...(e.id && { id: e.id }), level: e.level, ...(e.partOnly && { partOnly: true }), ...(e.partOfAsset && { partOfAsset: true }), ...(e.evidence && { evidence: e.evidence }), when: e.when, ...(e.applies && { applies: e.applies }), ...(e.note && { note: e.note }), source: e.source.name })) })),
        notResearched: all.filter(a => levelOf(a) === "not_researched").map(a => a.asset), more: "Add asset for inspector and links.", ...base } };
    }
    if (key) return { ok: true, data: { asset: key, title: titles[key].title, eu: euDuties(key),
      countries: countries.map(c => { const d = duties(c.code, key, workplace); return { country: c.code, name: c.name, level: levelOf(d), national: d.national.map((n: any) => ({ level: n.level, ...(n.partOfAsset && { partOfAsset: true }), ...(n.evidence && { evidence: n.evidence }), when: n.when, ...(n.applies && { applies: n.applies }), ...(n.note && { note: n.note }), source: n.source })) }; }), ...base } };
    return { ok: true, data: { assets: Object.entries(titles).map(([id, a]) => ({ asset: id, title: a.title })), counts: tally(workplace), notCovered: EXCLUDED,
      countries: matrix(workplace).map(c => ({ country: c.code, name: c.name, nationalRules: Object.entries(c.levels).filter(([, l]) => l === "national").map(([a]) => a), fromOverview: Object.entries(c.levels).filter(([, l]) => l === "national_unchecked").map(([a]) => a), partOfAsset: Object.entries(c.levels).filter(([, l]) => l === "national_partial").map(([a]) => a) })), ...base } };
  },
};
