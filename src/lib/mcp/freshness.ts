import { brief, driftOf, evaluate, sourcesFor, worst, STATUSES } from "../freshness.js";
import { READ_ONLY_ANNOTATIONS } from "./protocol";
import type { McpTool, ToolContext } from "./tools";

async function load(ctx: ToolContext): Promise<any[] | null> {
  try {
    const r = await ctx.env?.ASSETS?.fetch(new Request(new URL("/freshness.json", ctx.request.url)));
    return r?.ok ? ((await r.json()) as any).sources : null;
  } catch { return null; }
}

export const freshnessTool: McpTool = {
  name: "get_data_freshness",
  description:
    "Check whether TechCodex data is still current before relying on it. Computed now, per source: status, last comparison with the official source, allowed age and known differences. Filter by country (accreditations), module slug or status. Omit filters for all sources.",
  inputSchema: { type: "object", additionalProperties: false, properties: {
    country: { type: "string", pattern: "^[A-Z]{2}$", description: "Accreditation register, e.g. NL." },
    module: { type: "string", maxLength: 80, description: "Module slug from list_modules." },
    status: { type: "string", enum: Object.keys(STATUSES) },
  } },
  annotations: READ_ONLY_ANNOTATIONS,
  async handler(args, ctx) {
    const { country, module, status, ...rest } = args as Record<string, unknown>;
    if (Object.keys(rest).length || [country, module, status].some(v => v !== undefined && typeof v !== "string") ||
      (status !== undefined && !Object.hasOwn(STATUSES, status as string)))
      return { ok: false, error: { code: "invalid_params", message: "Use country, module or status." } };
    const all = await load(ctx);
    if (!all) return { ok: false, error: { code: "not_found", message: "Freshness facts unavailable. Treat every snapshot as unverified." } };
    const now = Date.now();
    const selected = all.filter(s => (!country || s.country === country) && (!module || s.modules?.includes(module)));
    if (!selected.length) return { ok: false, error: { code: "not_found", message: "No source recorded for this country or module." } };
    const sources = selected.map(s => ({ ...evaluate(s, now), country: s.country, modules: s.modules })).filter(s => !status || s.status === status);
    return { ok: true, data: { evaluatedAt: new Date(now).toISOString(), overall: worst(sources),
      count: sources.length, statuses: STATUSES, sources,
      warning: "Current means the snapshot matched its source at checkedAt. It does not confirm an individual accreditation or legal conclusion." } };
  },
};

/** Attach the state of the underlying sources. Existing fields stay unchanged. */
export async function withFreshness(tool: string, args: Record<string, unknown>, data: any, ctx: ToolContext) {
  if (tool === freshnessTool.name || !data || typeof data !== "object" || Array.isArray(data) || "freshness" in data) return data;
  if (tool === "search_eu_accreditations") {
    if (!Array.isArray(data.results)) return data;
    const all = await load(ctx);
    return { ...data, results: data.results.map((group: any) => {
      const source = all?.find(s => s.country === group.country);
      if (!source) return { ...group, freshness: { status: "unverified" } };
      const mark = (reg: unknown) => typeof reg === "string" ? driftOf(source, reg) : undefined;
      const asked = mark(args.registration);
      return { ...group, freshness: brief(evaluate(source)),
        ...(asked && { registrationChanged: asked + " at the source since this snapshot. Check the authority." }),
        results: group.results?.map((r: any) => mark(r.reg) ? { ...r, changedAtSource: true } : r) };
    }) };
  }
  const all = await load(ctx);
  const used = all ? sourcesFor(all, tool, args) : [];
  if (all && !used.length) return data;
  return { ...data, freshness: all ? used.map((s: any) => brief(evaluate(s))) : [{ status: "unverified" }] };
}
