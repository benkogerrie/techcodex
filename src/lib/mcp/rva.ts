import { partFilter, partKeys } from "../rva/parts.mjs";
import { german } from "./dakks";
import { words, bucket, stride, compactLabelQuery } from "../rva/terms.mjs";
import { READ_ONLY_ANNOTATIONS } from "./protocol";
import type { McpTool, ToolContext, ToolFail, ToolOutcome } from "./tools";

const warning =
  "Snapshot of RvA annexes. General search omits full suspensions, withdrawals and past end dates without known extensions. Check partial restrictions in events. Hits are candidates, not a determination of current accreditation. Check the linked PDF for exclusions, struck text, sites and footnotes, and the registry for status. A page keyword is weaker evidence than a table row. Site modes on_site and mobile identify a work setting only. For merged_continuation check the span in the original PDF.";
const text = { type: "string", minLength: 1, maxLength: 120 };
const registration = { ...text, description: "RvA L106 or DAkkS D-PL-18320-01-00" };
const paging = {
  country: {type:"string",enum:["NL","DE"],description:"Accrediting authority. Default NL, inferred DE for German IDs."},
  limit: { type: "integer", minimum: 1, maximum: 12, default: 6 },
  offset: { type: "integer", minimum: 0, default: 0 },
  language: {
    type: "string",
    enum: ["NL", "EN", "DE"],
    description:
      "Default: German for DAkkS, Dutch where available, otherwise English. Explicit language selects only that edition.",
  },
};
const filters = {
  query: {
    ...text,
    description:
      "Up to eight whole words together in a scope record. Use German, Dutch or English as in the document.",
  },
  standard: {
    ...text,
    description:
      "Accreditation standard or method reference, e.g. ISO 17025 or ISO 11731.",
  },
  location: {
    ...text,
    description:
      "Registered city or mapped activity site. Check site applicability in the annex.",
  },
  company: text,
  registration,
  ...paging,
};
const definitions = [
  [
    "search_accredited_activities",
    "Find scope records, materials, methods and page evidence. Specify at least one filter.",
    filters,
    [],
  ],
  [
    "find_accredited_companies",
    "Find RvA candidates by activity, standard, company or location. One hit per registration with evidence. Specify a filter.",
    filters,
    [],
  ],
  [
    "get_accreditation_scope",
    "Page through one RvA annex with source links, dates, methods and site information. Optional filters narrow the scope.",
    filters,
    ["registration"],
  ],
  [
    "compare_accreditation_scopes",
    "Compare 2–4 RvA registrations by shared and distinct extracted standard references and matching scope evidence. Overlap does not imply equivalence.",
    {
      registrations: {
        type: "array",
        items: registration,
        minItems: 2,
        maxItems: 4,
        uniqueItems: true,
      },
      query: filters.query,
      ...paging,
    },
    ["registrations"],
  ],
] as const;

type Doc = {
  reg: string;
  lang: string;
  name: string;
  city: string;
  standard: string;
  primary: boolean;
  url: string;
  entries: number;
  end: string;
  start: string | null;
  through: string;
  review: boolean;
  restricted: boolean;
  events: unknown[];
};
type RecordRow = [number, string[], string[], string, string[]];
type Mode = "on_site" | "mobile";
type SiteGroup = { rows: number[]; sites: { code: string; place: string; page: number; mode?: Mode }[] };
type Annex = {
  rows: RecordRow[]; standards: string[]; reviewPages: number[];
  siteLegend?: [string, string, number, Mode?][]; siteMerged?: number[];
};
const invalid = (message: string): ToolFail => ({
  ok: false,
  error: { code: "invalid_params", message },
});
const missing = (message: string): ToolFail => ({
  ok: false,
  error: { code: "not_found", message },
});
const normalize = (s: string) => s.trim().toUpperCase().replace(/\s/g, "");
const contains = (s: string, q: string) =>
  words(q).every((w: string) => words(s).includes(w));
const matches = (s: string, q: string) =>
  words(s).join(" ").includes(words(q).join(" "));

async function run(
  kind: number,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolOutcome> {
  const [, , props, required] = definitions[kind];
  if (required.some((k) => !Object.hasOwn(args, k)))
    return invalid("Missing required registration(s)");
  for (const [k, v] of Object.entries(args)) {
    if (!Object.hasOwn(props, k)) return invalid("Unknown argument: " + k);
    if (k === "registrations") {
      if (
        !Array.isArray(v) ||
        v.length < 2 ||
        v.length > 4 ||
        v.some((x) => typeof x !== "string" || x.length > 20)
      )
        return invalid("Provide 2–4 registration numbers");
    } else if (k === "limit" || k === "offset") {
      if (
        typeof v !== "number" ||
        !Number.isSafeInteger(v) ||
        v < 0 ||
        (k === "limit" && (v < 1 || v > 12))
      )
        return invalid("Invalid pagination");
    } else if (
      typeof v !== "string" ||
      v.length > 120 ||
      !words(v).length ||
      (k === "language" && !["EN", "NL", "DE"].includes(v)) || (k==="country" && !["NL","DE"].includes(v))
    )
      return invalid("Invalid " + k);
  }
  const {
    query = "",
    standard = "",
    company = "",
    location = "",
    language,
    limit = 6,
    offset = 0,
  } = args as {
    query?: string;
    standard?: string;
    company?: string;
    location?: string;
    language?: string;
    limit?: number;
    offset?: number;
  };
  const regs = (
    (args.registrations ??
      (args.registration ? [args.registration] : [])) as string[]
  ).map(normalize);
  if(args.country==="DE"||(!args.country&&(language==="DE"||regs.some(r=>r.startsWith("D-")))))
    return german(kind,args,regs,ctx);
  if(language==="DE")return invalid("German editions require country DE");
  if (
    new Set(regs).size !== regs.length ||
    regs.some((r) => !/^[A-Z]\d{3,5}$/.test(r))
  )
    return invalid("Use distinct RvA numbers such as L106");
  if (!(regs.length || query || standard || location || company))
    return invalid("Supply a search filter");
  const activity = partFilter(query);
  const reference = partFilter(standard);
  const terms: string[] = [...new Set<string>(activity.terms)];
  const refs: string[] = [...new Set<string>(reference.terms)];
  if (terms.length + refs.length > 8)
    return invalid("Use at most eight activity and standard terms");
  const assets = ctx.env?.ASSETS;
  if (!assets) return missing("RvA assets unavailable");
  const load = async (name: string) => {
    const res = await assets.fetch(
      new Request(new URL("/rva-data/" + name + ".json", ctx.request.url)),
    );
    if (!res.ok) throw Error(name);
    return res.json();
  };
  try {
    const { documents, date, siteGroups = {} } = (await load("catalog")) as {
      documents: Doc[];
      date: string;
      siteGroups?: Record<number, SiteGroup[]>;
    };
    const candidates = documents
      .map((doc, id) => ({ doc, id }))
      .filter(
        ({ doc: d }) =>
          (language ? d.lang === language : d.primary) &&
          (!regs.length || regs.includes(d.reg)) &&
          (!company || matches(d.name, company)) &&
          (regs.length || (!d.restricted && d.through > date && (!d.start || d.start <= date))),
      );
    if (regs.length && candidates.length !== regs.length)
      return missing("Registration, company or language edition unavailable");
    const cache = new Map<number, Promise<Annex>>();
    function annex(id: number) {
      const d = documents[id];
      if (!cache.has(id))
        cache.set(id, load(d.reg + "-" + d.lang) as Promise<Annex>);
      return cache.get(id)!;
    }
    const idx = new Map<string, number[]>();
    const siteTerms = words(location).map((w: string) => "site:" + w);
    const keys = new Set<string>([...terms, ...refs, ...siteTerms]);
    if (keys.size > 11) return invalid("Too many search terms");
    const compactKey = reference.hasPart ? null : compactLabelQuery(standard);
    if (compactKey) keys.add(compactKey);
    await Promise.all(
      [...new Set([...keys].map(bucket))].map(async (b) => {
        const posting = (await load("terms-" + b)) as Record<string, number[]>;
        for (const k of keys)
          if (bucket(k) === b)
            idx.set(k, Object.hasOwn(posting, k) ? posting[k] : []);
      }),
    );
    const byDoc = new Map<number, Map<string, number[]>>();
    for (const [key, ids] of idx)
      for (const packed of ids) {
        const id = Math.floor(packed / stride);
        if (!byDoc.has(id)) byDoc.set(id, new Map());
        const lists = byDoc.get(id)!;
        if (!lists.has(key)) lists.set(key, []);
        lists.get(key)!.push(packed % stride);
      }
    const groups = candidates.map(({ id, doc }) => {
      const schemeMatch = reference.hasPart
        ? refs.every(t => t.startsWith("part:") ? partKeys([doc.standard]).has(t) : words(doc.standard).includes(t))
        : contains(doc.standard, standard);
      const rowTerms = [
        ...terms,
        ...(schemeMatch ? [] : refs),
        ...siteTerms,
      ];
      const lists = rowTerms
        .map((t) => byDoc.get(id)?.get(t) ?? [])
        .sort((a, b) => a.length - b.length);
      const rest = lists.slice(1).map((l) => new Set(l));
      // Posting lists are row-based. Do not combine a town from one site
      // with the postcode of another site in the same scope row.
      const excluded = new Set<number>();
      if (siteTerms.length > 1)
        for (const group of siteGroups[id] ?? [])
          if (!group.sites.some(s => contains(s.place, location)))
            for (const i of group.rows) excluded.add(i);
      const rows = lists.length
        ? lists[0].filter((i) => !excluded.has(i) && rest.every((set) => set.has(i)))
        : null;
      const aliases = compactKey && byDoc.get(id)?.get(compactKey);
      if (aliases?.length && rows) {
        const conditions = [...terms, ...siteTerms].map(t => new Set(byDoc.get(id)?.get(t)));
        const seen = new Set(rows);
        for (const i of aliases)
          if (!seen.has(i) && !excluded.has(i) && conditions.every(set => set.has(i)))
            rows.push(i);
        rows.sort((a, b) => a - b);
      }
      return { id, doc, rows, count: rows?.length ?? doc.entries };
    });
    function evidence(id: number, a: Annex, i: number) {
      const d = documents[id];
      const [page, columns, values, site, extra] = a.rows[i];
      const merged = values.length > 0 && a.siteMerged?.includes(
        a.rows.slice(0, i).filter(r => r[2].length).length,
      );
      let mapped = siteGroups[id]?.find(g => g.rows.includes(i))?.sites
        .filter(s => !location || contains(s.place, location));
      // An existing single-site address keeps its full street and search
      // terms. Add the source key only when printed in this exact edition.
      if (site && !merged && a.siteLegend && columns.length === values.length &&
          /^locati(?:e|on)(?:s|\(s\))?$/i.test(columns.at(-1) ?? "")) {
        const keys = a.siteLegend.filter(([code]) => code === values.at(-1));
        if (keys.length === 1) {
          const [code, place, page, mode] = keys[0];
          mapped = [{ code, place, page, ...(mode && { mode }) }];
        }
      }
      const address = site || mapped?.map(s => s.place).join("; ");
      return {
        page,
        link: d.url + "#page=" + page,
        kind: values.length ? "table" : "page_keywords",
        referenceMatch: reference.hasPart || activity.hasPart ? "exact" : undefined,
        columns,
        values,
        locationBasis: address ? "row_site" : "registration_city_only",
        locationCell: merged ? "merged_continuation" : undefined,
        site: address || undefined,
        siteEvidence: mapped?.map(s => ({ ...s, link: d.url + "#page=" + s.page })),
        pageTerms: !values.length ? extra.slice(0, 40) : undefined,
        matchedKeywords: extra.length
          ? [...terms, ...refs].filter((t) =>
              words(extra.join(" ")).includes(t),
            )
          : undefined,
        reviewPage: a.reviewPages.includes(page),
        checkStatus: d.review || !!d.events.length || !d.start || d.end <= date,
      };
    }
    const context = { snapshot: date, warning, offset, limit };
    const ok = (data: object): ToolOutcome => ({
      ok: true,
      data: { ...context, ...data },
    });
    if (kind === 3) {
      const scopes = await Promise.all(
        groups.map(async (g) => {
          const a = await annex(g.id);
          const refs = new Set(a.standards);
          const methods = new Set<string>();
          for (const [, columns, values] of a.rows) {
            const field = columns.findIndex((label) =>
              /verrichting|onderzoeksmethode|test method|methode \/ techniek|inspection activity|activiteit|method \/ technique/i.test(
                label,
              ),
            );
            const value = values[field];
            if (value && value.length >= 5 && !value.includes("…"))
              methods.add(value.toLocaleLowerCase().trim());
          }
          const start =
            g.rows?.[0] ??
            Math.max(
              0,
              a.rows.findIndex((row) => row[2].length > 0),
            );
          return {
            doc: g.doc,
            refs,
            methods,
            count: g.count,
            example: g.count ? evidence(g.id, a, start) : null,
          };
        }),
      );
      const shared = [...scopes[0].refs].filter((r) =>
        scopes.every((s) => s.refs.has(r)),
      );
      const page = (items: string[]) => ({
        total: items.length,
        items: items.slice(offset, offset + limit),
      });
      return ok({
        basis:
          "Whole-annex reference and exact activity label matches where headers are recognised. Optional query filters example rows and counts only.",
        shared: page(shared),
        sharedActivityLabels: page(
          [...scopes[0].methods].filter((label) =>
            scopes.every((s) => s.methods.has(label)),
          ),
        ),
        scopes: scopes.map((s) => ({
          registration: s.doc,
          matches: s.count,
          example: s.example,
          distinctActivityLabels: page(
            [...s.methods].filter((label) =>
              scopes.every((o) => s === o || !o.methods.has(label)),
            ),
          ),
          onlyHere: page(
            [...s.refs].filter((r) =>
              scopes.every((o) => s === o || !o.refs.has(r)),
            ),
          ),
        })),
      });
    }
    let total = 0;
    const selected: Promise<object>[] = [];
    for (const g of groups) {
      if (!g.count) continue;
      const n = kind === 1 ? 1 : g.count;
      for (
        let j = Math.max(0, offset - total);
        j < Math.min(n, offset + limit - total);
        j++
      ) {
        const i = g.rows?.[j] ?? j;
        selected.push(
          annex(g.id).then((a) => ({
            ...(kind === 2 ? {} : { registration: g.doc }),
            ...(kind === 1 ? { matchingEntries: g.count } : {}),
            ...evidence(g.id, a, i),
          })),
        );
      }
      total += n;
    }
    return ok({
      ...(kind === 2 ? { registration: groups[0].doc } : {}),
      total,
      nextOffset: offset + limit < total ? offset + limit : null,
      results: await Promise.all(selected),
    });
  } catch {
    return missing("Unable to read scope snapshot. Retry later.");
  }
}

export const rvaTools: McpTool[] = definitions.map(
  ([name, description, properties, required], kind) => ({
    name,
    description: description+" For DAkkS use country DE. German evidence uses page keywords and candidate numbers. General DE searches include only active registrations.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties,
      required,
      additionalProperties: false,
    },
    handler: (args, ctx) => run(kind, args, ctx),
  }),
);
