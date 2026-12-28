import { enrich } from "./corroboration";
import oelJson from "./generated/oel.json";
import manifestJson from "./generated/manifest.json";
import svhcJson from "./generated/svhc.json";
import { REACH_ID, REACH_SLUG, SVHC_PROVENANCE } from "./meta";

export type Art57 =
  | "57a"
  | "57b"
  | "57c"
  | "57d"
  | "57e"
  | "57f-human-health"
  | "57f-environment";

export type SvhcReason = {
  label: string;
  article: Art57;
  scope?: "human health" | "environment";
};

export type SvhcMember = {
  name: string;
  ecNumber: string | null;
  casNumber: string | null;
};

export type SvhcRecord = {
  id: string;
  name: string;
  ecNumber: string | null;
  casNumber: string | null;
  inclusionDate: string;
  reasons: SvhcReason[];
  decision: string | null;
  decisionUrl: string | null;
  iuclidDatasetUrl: string | null;
  detailsUrl: string;
  substanceInfoId: string | null;
  members: SvhcMember[];
  source: {
    publisher: "ECHA";
    listUrl: string;
    legalBasis: string[];
    retrievedAt: string;
    retrieval: "live" | "archived" | "manual";
    snapshot?: string;
    sourceLabel?: string;
  };
};

export type LimitValue = {
  value: number;
  unit: "mg/m3" | "ug/m3" | "ppm" | "f/ml";
  fraction?: "inhalable" | "respirable";
  measuredAs?: string;
  footnoteRefs?: string[];
};

export type OelRecord = {
  id: string;
  name: string;
  ecNumber: string | null;
  casNumber: string | null;
  kind: "binding" | "indicative";
  twa8h: LimitValue[];
  stel: LimitValue[];
  notations: string[];
  transitional: { text: string; until?: string | null }[];
  biologicalLimit?: { text: string; annex: string }[];
  legalBasis: {
    directiveCelex: string;
    consolidatedCelex: string | null;
    annex: string;
    listLabel: string;
    amendingCelexApplied: string[];
  };
  footnotes: Record<string, string>;
  notes: string[];
  sourceUrl: string;
  verifiedAt: string;
};

export type SubstanceHit = {
  kind: "svhc" | "oel";
  id: string;
  name: string;
  casNumber: string | null;
  ecNumber: string | null;
  module: { id: string; slug: string };
  section: { id: string; slug: string };
  record: SvhcRecord | OelRecord;
};

export const MANIFEST = manifestJson as {
  lastVerified: string;
  provenance: { svhc: string; oel: string };
  counts: {
    svhc: number;
    latestInclusionDate: string;
    latestDecision: string;
    oel: number;
    oelByList: Record<string, number>;
  };
};

const reviewedSvhc = (svhcJson as SvhcRecord[]).map(enrich);
export const allSvhc = () => reviewedSvhc;
export const allOel = (): OelRecord[] => oelJson as OelRecord[];

const CAS_RE = /^\d{1,7}-\d{2}-\d$/;
const EC_RE = /^\d{3}-\d{3}-\d$/;

function splitIds(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.replace(/\s/g, "").trim())
    .filter((s) => s && s !== "-");
}

function indexBy(ids: (r: SvhcRecord | OelRecord) => string[]) {
  const map = new Map<string, Array<{ kind: "svhc" | "oel"; rec: SvhcRecord | OelRecord }>>();
  const add = (kind: "svhc" | "oel", rec: SvhcRecord | OelRecord) => {
    for (const id of ids(rec)) {
      const k = id.toLowerCase();
      const arr = map.get(k) ?? [];
      arr.push({ kind, rec });
      map.set(k, arr);
    }
  };
  for (const rec of allSvhc()) add("svhc", rec);
  for (const rec of allOel()) add("oel", rec);
  return map;
}

const casIndex = indexBy((r) => {
  const ids = splitIds(r.casNumber);
  if ("members" in r) {
    for (const m of r.members ?? []) ids.push(...splitIds(m.casNumber));
  }
  return ids;
});

const ecIndex = indexBy((r) => {
  const ids = splitIds(r.ecNumber);
  if ("members" in r) {
    for (const m of r.members ?? []) ids.push(...splitIds(m.ecNumber));
  }
  return ids;
});

function toHit(kind: "svhc" | "oel", rec: SvhcRecord | OelRecord): SubstanceHit {
  return {
    kind,
    id: rec.id,
    name: rec.name,
    casNumber: rec.casNumber,
    ecNumber: rec.ecNumber,
    module: { id: REACH_ID, slug: REACH_SLUG },
    section:
      kind === "svhc"
        ? { id: "svhc-candidate-list", slug: "svhc-candidate-list" }
        : { id: "occupational-exposure-limits", slug: "occupational-exposure-limits" },
    record: rec,
  };
}

function looksCas(s: string): boolean {
  return CAS_RE.test(s.trim()) || splitIds(s).some((p) => CAS_RE.test(p));
}

function looksEc(s: string): boolean {
  return EC_RE.test(s.trim()) || splitIds(s).some((p) => EC_RE.test(p));
}

export function lookupSubstance(opts: {
  cas?: string;
  ec?: string;
  name?: string;
  query?: string;
  limit?: number;
}): { hits: SubstanceHit[]; note: string } {
  const limit = Math.min(50, Math.max(1, opts.limit ?? 10));
  const query = (opts.query ?? "").trim();
  let cas = (opts.cas ?? "").trim();
  let ec = (opts.ec ?? "").trim();
  let name = (opts.name ?? "").trim();
  if (query && !cas && !ec && !name) {
    if (looksCas(query)) cas = query;
    else if (looksEc(query)) ec = query;
    else name = query;
  }
  const seen = new Set<string>();
  const hits: SubstanceHit[] = [];
  const push = (kind: "svhc" | "oel", rec: SvhcRecord | OelRecord) => {
    const key = `${kind}:${rec.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    hits.push(toHit(kind, rec));
  };

  if (cas) {
    const keys = splitIds(cas).map((s) => s.toLowerCase());
    for (const k of keys) {
      for (const row of casIndex.get(k) ?? []) push(row.kind, row.rec);
    }
  }
  if (ec) {
    const keys = splitIds(ec).map((s) => s.toLowerCase());
    for (const k of keys) {
      for (const row of ecIndex.get(k) ?? []) push(row.kind, row.rec);
    }
  }
  if (name) {
    const q = name.toLowerCase();
    for (const rec of allSvhc()) {
      const hay = [rec.name, ...(rec.members ?? []).map((m) => m.name)].join("\n").toLowerCase();
      if (hay.includes(q)) push("svhc", rec);
    }
    for (const rec of allOel()) {
      if (rec.name.toLowerCase().includes(q)) push("oel", rec);
    }
  }

  return {
    hits: hits.slice(0, limit),
    note: SVHC_PROVENANCE.note,
  };
}

export function formatLimit(lv: LimitValue): string {
  const unit =
    lv.unit === "mg/m3" ? "mg/m³" : lv.unit === "ug/m3" ? "µg/m³" : lv.unit;
  const bits = [`${lv.value} ${unit}`];
  if (lv.fraction) bits.push(lv.fraction);
  if (lv.measuredAs) bits.push(`as ${lv.measuredAs}`);
  return bits.join(", ");
}

export function formatLimits(list: LimitValue[]): string {
  return list.length ? list.map(formatLimit).join("; ") : "—";
}
