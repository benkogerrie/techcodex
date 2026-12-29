import lookupJson from "./generated/lookup.json";
import manifestJson from "./generated/manifest.json";
import { CONCEPT_URI, NACE_LEVEL_LABEL } from "./meta";
import { cnOrder, cnValidity, codesUnder, CN_NOTE } from "../../lib/cn-edition.js";

export type NaceLevel = 1 | 2 | 3 | 4;
export type Cardinality = "1:1" | "1:n" | "n:1" | "n:m" | "1:0" | "0:1";
export type GoodsScheme = "CN2026" | "CN2027" | "HS2022";
export type ClassificationScheme =
  | "NACE21"
  | "NACE2"
  | "CPA22"
  | GoodsScheme;
export type NaceLinkMethod =
  | "structural_class_identity"
  | "structural_ancestor"
  | "not_covered_by_cpa";

export type Nace21Node = {
  code: string;
  id: string;
  uri: string;
  level: NaceLevel;
  parentCode: string | null;
  section: string;
  order: number;
  labelEn: string;
  labelNote?: string;
};

export type NaceCrosswalkRow = {
  level: NaceLevel;
  nace2Code: string | null;
  nace21Code: string | null;
  nace2Heading: string | null;
  nace21Heading: string | null;
  cardinalityRev2ToRev21: Cardinality;
  cardinalityRev21ToRev2: Cardinality;
  blockLabel: string | null;
  flags: { split: boolean; merge: boolean; unmapped: boolean };
};

export type GoodsToNaceRow = {
  goodsScheme: GoodsScheme;
  goodsCode: string;
  goodsCodeDigits: string;
  cnKey: string | null;
  goodsText: string | null;
  cpa22Code: string | null;
  cpa22Heading: string | null;
  cpaToCnCardinality: Cardinality | null;
  cnToCpaCardinality: Cardinality | null;
  hsToCpaCardinality: Cardinality | null;
  nace21Class: string | null;
  nace21Nearest: string | null;
  naceLinkMethod: NaceLinkMethod;
  derived: true;
};

export type Cpa22Node = {
  code: string;
  level: number;
  parentCode: string | null;
  heading: string;
};

type RawNace = {
  c: string;
  i: string;
  l: number;
  p: string | null;
  s: string;
  o: number;
  e: string;
  n?: string;
};

type LookupFile = {
  nace21: RawNace[];
  corr: Array<[string | null, string, number, string, string, string | null]>;
  nace2h: Record<string, string>;
  cpa: Array<[string, number, string | null, string]>;
  cn2026: Record<string, string | null>;
  cn2027: Record<string, string | null>;
  hs: Array<[string, string | null]>;
};

const data = lookupJson as unknown as LookupFile;
export const MANIFEST = manifestJson;

const nace21Nodes: Nace21Node[] = data.nace21.map((n) => ({
  code: n.c,
  id: n.i,
  uri: CONCEPT_URI(n.i),
  level: n.l as NaceLevel,
  parentCode: n.p,
  section: n.s,
  order: n.o,
  labelEn: n.e,
  ...(n.n ? { labelNote: n.n } : {}),
}));

const nace21ByCode = new Map(nace21Nodes.map((n) => [n.code, n]));
const nace21ById = new Map(nace21Nodes.map((n) => [n.id, n]));
const naceCodes = new Set(nace21Nodes.map((n) => n.code));

const cpaNodes: Cpa22Node[] = data.cpa.map(([c, l, p, e]) => ({
  code: c,
  level: l,
  parentCode: p,
  heading: e,
}));
const cpaByCode = new Map(cpaNodes.map((n) => [n.code, n]));

const nace2Headings = data.nace2h as Record<string, string>;

const corrRows: NaceCrosswalkRow[] = data.corr.map(([a, b, l, c2, c21, bl]) => {
  const unmapped = !a;
  return {
    level: l as NaceLevel,
    nace2Code: a,
    nace21Code: b,
    nace2Heading: a ? nace2Headings[a] ?? null : null,
    nace21Heading: nace21ByCode.get(b)?.labelEn ?? null,
    cardinalityRev2ToRev21: c2 as Cardinality,
    cardinalityRev21ToRev2: c21 as Cardinality,
    blockLabel: bl,
    flags: {
      split: c2 === "1:n" || c2 === "n:m",
      merge: c2 === "n:1" || c2 === "n:m",
      unmapped,
    },
  };
});

const nace2Index = new Map<string, NaceCrosswalkRow[]>();
const nace21CorrIndex = new Map<string, NaceCrosswalkRow[]>();
for (const row of corrRows) {
  if (row.nace2Code) {
    const list = nace2Index.get(row.nace2Code) ?? [];
    list.push(row);
    nace2Index.set(row.nace2Code, list);
  }
  if (row.nace21Code) {
    const list = nace21CorrIndex.get(row.nace21Code) ?? [];
    list.push(row);
    nace21CorrIndex.set(row.nace21Code, list);
  }
}

const cn2026 = data.cn2026;
const cn2027 = data.cn2027;

const hsPairs = data.hs;
const hsIndex = new Map<string, Array<string | null>>();
for (const [hs, cpa] of hsPairs) {
  const list = hsIndex.get(hs) ?? [];
  list.push(cpa);
  hsIndex.set(hs, list);
  const digits = hs.replace(/\D/g, "");
  if (digits !== hs) {
    const alt = hsIndex.get(digits) ?? [];
    alt.push(cpa);
    hsIndex.set(digits, alt);
  }
}

function countByValue(map: Record<string, string | null>): Map<string, number> {
  const out = new Map<string, number>();
  for (const cpa of Object.values(map)) {
    const key = cpa ?? "";
    out.set(key, (out.get(key) ?? 0) + 1);
  }
  return out;
}

const cn2026CpaCounts = countByValue(cn2026);
const cn2027CpaCounts = countByValue(cn2027);

const hsCpaCounts = new Map<string, number>();
const hsPerCode = new Map<string, number>();
for (const [hs, cpa] of hsPairs) {
  const k = cpa ?? "";
  hsCpaCounts.set(k, (hsCpaCounts.get(k) ?? 0) + 1);
  hsPerCode.set(hs, (hsPerCode.get(hs) ?? 0) + 1);
}

function dottedParent(code: string): string | null {
  if (!code) return null;
  if (/^[A-Z]$/i.test(code) || /^\d{2}$/.test(code)) return null;
  const parts = code.split(".");
  if (parts.length === 3) {
    const last = parts[2];
    if (last.length > 1) return `${parts[0]}.${parts[1]}.${last.slice(0, -1)}`;
    return `${parts[0]}.${parts[1]}`;
  }
  if (parts.length === 2) {
    if (parts[1].length > 1) return `${parts[0]}.${parts[1].slice(0, -1)}`;
    return parts[0];
  }
  return null;
}

export function cpaToNace(cpaCode: string | null): {
  nace21Class: string | null;
  nace21Nearest: string | null;
  naceLinkMethod: NaceLinkMethod;
} {
  if (!cpaCode || cpaCode === "00.00.00") {
    return {
      nace21Class: null,
      nace21Nearest: null,
      naceLinkMethod: "not_covered_by_cpa",
    };
  }
  const cls = cpaCode.length >= 5 ? cpaCode.slice(0, 5) : cpaCode;
  if (naceCodes.has(cls) && /^\d{2}\.\d{2}$/.test(cls)) {
    return {
      nace21Class: cls,
      nace21Nearest: cls,
      naceLinkMethod: "structural_class_identity",
    };
  }
  let cur: string | null = cls;
  const seen = new Set<string>();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    if (naceCodes.has(cur)) {
      return {
        nace21Class: /^\d{2}\.\d{2}$/.test(cur) ? cur : null,
        nace21Nearest: cur,
        naceLinkMethod: "structural_ancestor",
      };
    }
    const node = cpaByCode.get(cur);
    cur = node?.parentCode || dottedParent(cur);
  }
  return {
    nace21Class: null,
    nace21Nearest: null,
    naceLinkMethod: "not_covered_by_cpa",
  };
}

function cnDisplay(digits: string): string {
  if (digits.length === 8) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)}`;
  }
  return digits;
}

function cnKey(digits: string): string {
  return `${digits}0080`;
}

function cpaCnCard(cpa: string | null, counts: Map<string, number>): Cardinality | null {
  if (!cpa || cpa === "00.00.00") return "0:1";
  const n = counts.get(cpa) ?? 0;
  if (n === 1) return "1:1";
  if (n > 1) return "1:n";
  return null;
}

function hsCard(hs: string, cpa: string | null): Cardinality {
  if (!cpa || cpa === "00.00.00") return "0:1";
  const nHs = hsPerCode.get(hs) ?? 1;
  const nCpa = hsCpaCounts.get(cpa) ?? 1;
  if (nHs === 1 && nCpa === 1) return "1:1";
  if (nHs > 1 && nCpa === 1) return "n:1";
  if (nHs === 1 && nCpa > 1) return "1:n";
  return "n:m";
}

function goodsFromCn(
  scheme: "CN2026" | "CN2027",
  digits: string,
  cpa: string | null,
): GoodsToNaceRow {
  const link = cpaToNace(cpa);
  const heading = cpa ? cpaByCode.get(cpa)?.heading ?? null : null;
  const counts = scheme === "CN2026" ? cn2026CpaCounts : cn2027CpaCounts;
  const cpaCard = cpaCnCard(cpa, counts);
  return {
    goodsScheme: scheme,
    goodsCode: cnDisplay(digits),
    goodsCodeDigits: digits,
    cnKey: cnKey(digits),
    goodsText: null,
    cpa22Code: cpa && cpa !== "00.00.00" ? cpa : cpa,
    cpa22Heading: heading,
    cpaToCnCardinality: cpaCard,
    cnToCpaCardinality:
      !cpa || cpa === "00.00.00" ? "1:0" : cpaCard === "1:1" ? "1:1" : "n:1",
    hsToCpaCardinality: null,
    ...link,
    derived: true,
  };
}

function goodsFromHs(hs: string, cpa: string | null): GoodsToNaceRow {
  const link = cpaToNace(cpa);
  const heading = cpa ? cpaByCode.get(cpa)?.heading ?? null : null;
  const digits = hs.replace(/\D/g, "");
  return {
    goodsScheme: "HS2022",
    goodsCode: hs,
    goodsCodeDigits: digits,
    cnKey: null,
    goodsText: null,
    cpa22Code: cpa,
    cpa22Heading: heading,
    cpaToCnCardinality: null,
    cnToCpaCardinality: null,
    hsToCpaCardinality: hsCard(hs, cpa),
    ...link,
    derived: true,
  };
}

function normalizeCode(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

function digitsOnly(raw: string): string {
  return raw.replace(/\D/g, "");
}

function dottedGuess(raw: string): string[] {
  const t = normalizeCode(raw);
  const d = digitsOnly(t);
  const out = new Set<string>([t, t.replace(/\s/g, ""), d]);
  if (/^\d{4}$/.test(d)) {
    out.add(`${d.slice(0, 2)}.${d.slice(2)}`);
    out.add(`${d.slice(0, 2)}.${d.slice(2, 3)}`);
  }
  if (/^\d{6}$/.test(d)) {
    out.add(`${d.slice(0, 2)}.${d.slice(2, 4)}.${d.slice(4)}`);
    out.add(`${d.slice(0, 4)}.${d.slice(4)}`);
    out.add(`${d.slice(0, 2)}.${d.slice(2, 4)}`);
  }
  if (/^\d{2}$/.test(d)) out.add(d);
  return [...out].filter(Boolean);
}

export type ClassificationHit = {
  scheme: ClassificationScheme;
  code: string;
  heading: string | null;
  level?: number;
  parentCode?: string | null;
  uri?: string;
  nace21?: Nace21Node | null;
  correspondence?: NaceCrosswalkRow[];
  goods?: GoodsToNaceRow[];
  naceLink?: {
    nace21Class: string | null;
    nace21Nearest: string | null;
    naceLinkMethod: NaceLinkMethod;
  };
  derived?: boolean;
  /** CN codes only: where the code stands on the day of the question. */
  validity?: ReturnType<typeof cnValidity>;
};

const CN_EDITIONS = { CN2026: cn2026, CN2027: cn2027 };

/** For a code that was not found: CN codes with the same first digits, per edition. */
export function cnCodesUnder(raw: string) {
  return /^[\d\s.]+$/.test(raw.trim()) ? codesUnder(CN_EDITIONS, digitsOnly(raw)) : [];
}

function matchNace21(code: string): Nace21Node | undefined {
  return (
    nace21ByCode.get(code) ||
    nace21ById.get(code) ||
    nace21ByCode.get(code.toUpperCase()) ||
    nace21ById.get(code.toUpperCase())
  );
}

export function lookupByCode(
  raw: string,
  scheme?: ClassificationScheme | "auto",
  now: number = Date.now(),
): ClassificationHit[] {
  const wanted = scheme && scheme !== "auto" ? scheme : null;
  const variants = dottedGuess(raw);
  const hits: ClassificationHit[] = [];
  const seen = new Set<string>();
  const push = (hit: ClassificationHit) => {
    const k = `${hit.scheme}:${hit.code}:${hit.goods?.[0]?.cpa22Code ?? ""}`;
    if (seen.has(k)) return;
    seen.add(k);
    hits.push(hit);
  };

  const tryNace21 = () => {
    for (const v of variants) {
      const node = matchNace21(v);
      if (!node) continue;
      push({
        scheme: "NACE21",
        code: node.code,
        heading: node.labelEn,
        level: node.level,
        parentCode: node.parentCode,
        uri: node.uri,
        nace21: node,
        correspondence: nace21CorrIndex.get(node.code) ?? [],
      });
    }
  };
  const tryNace2 = () => {
    for (const v of variants) {
      const rows = nace2Index.get(v) ?? nace2Index.get(v.toUpperCase());
      if (!rows?.length) continue;
      push({
        scheme: "NACE2",
        code: rows[0].nace2Code!,
        heading: rows[0].nace2Heading,
        correspondence: rows,
      });
    }
  };
  const tryCpa = () => {
    for (const v of variants) {
      const node = cpaByCode.get(v);
      if (!node) continue;
      const link = cpaToNace(node.code);
      push({
        scheme: "CPA22",
        code: node.code,
        heading: node.heading,
        level: node.level,
        parentCode: node.parentCode,
        nace21: link.nace21Nearest ? nace21ByCode.get(link.nace21Nearest) ?? null : null,
        naceLink: link,
        derived: true,
      });
    }
  };
  const tryCn = (sch: "CN2026" | "CN2027") => {
    const map = sch === "CN2026" ? cn2026 : cn2027;
    for (const v of variants) {
      const d = digitsOnly(v);
      const key = d.length >= 8 ? d.slice(0, 8) : d;
      if (!key || !Object.prototype.hasOwnProperty.call(map, key)) continue;
      push({
        scheme: sch,
        code: cnDisplay(key),
        heading: cpaByCode.get(map[key] ?? "")?.heading ?? null,
        goods: [goodsFromCn(sch, key, map[key])],
        derived: true,
        validity: cnValidity(CN_EDITIONS, sch, key, now),
      });
    }
  };
  const tryHs = () => {
    for (const v of variants) {
      const dotted = v.includes(".") ? v : v.length === 6 && /^\d+$/.test(v)
        ? `${v.slice(0, 4)}.${v.slice(4)}`
        : v;
      const pairs = hsIndex.get(dotted) ?? hsIndex.get(v) ?? hsIndex.get(digitsOnly(v));
      if (!pairs?.length) continue;
      const goods = (hsIndex.get(dotted) ?? hsIndex.get(v) ?? [])
        .filter((cpa, i, arr) => arr.indexOf(cpa) === i)
        .map((cpa) => goodsFromHs(dotted.includes(".") ? dotted : `${digitsOnly(v).slice(0, 4)}.${digitsOnly(v).slice(4)}`, cpa));
      if (!goods.length) continue;
      push({
        scheme: "HS2022",
        code: goods[0].goodsCode,
        heading: goods.map((g) => g.cpa22Heading).filter(Boolean).join("; ") || null,
        goods,
        derived: true,
      });
    }
  };

  if (!wanted || wanted === "NACE21") tryNace21();
  if (!wanted || wanted === "NACE2") tryNace2();
  if (!wanted || wanted === "CPA22") tryCpa();
  // The edition that applies on the day of the question comes first.
  for (const sch of cnOrder(["CN2026", "CN2027"] as const, now)) if (!wanted || wanted === sch) tryCn(sch);
  if (!wanted || wanted === "HS2022") tryHs();
  return hits;
}

function textSearch(query: string, limit: number): ClassificationHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const hits: ClassificationHit[] = [];
  for (const node of nace21Nodes) {
    if (
      node.code.toLowerCase().includes(q) ||
      node.labelEn.toLowerCase().includes(q) ||
      node.id.toLowerCase() === q
    ) {
      hits.push({
        scheme: "NACE21",
        code: node.code,
        heading: node.labelEn,
        level: node.level,
        parentCode: node.parentCode,
        uri: node.uri,
        nace21: node,
        correspondence: nace21CorrIndex.get(node.code) ?? [],
      });
    }
    if (hits.length >= limit) return hits;
  }
  for (const [code, heading] of Object.entries(nace2Headings)) {
    if (code.toLowerCase().includes(q) || heading.toLowerCase().includes(q)) {
      hits.push({
        scheme: "NACE2",
        code,
        heading,
        correspondence: nace2Index.get(code) ?? [],
      });
    }
    if (hits.length >= limit) return hits;
  }
  for (const node of cpaNodes) {
    if (node.code.toLowerCase().includes(q) || node.heading.toLowerCase().includes(q)) {
      const link = cpaToNace(node.code);
      hits.push({
        scheme: "CPA22",
        code: node.code,
        heading: node.heading,
        level: node.level,
        parentCode: node.parentCode,
        nace21: link.nace21Nearest ? nace21ByCode.get(link.nace21Nearest) ?? null : null,
        naceLink: link,
        derived: true,
      });
    }
    if (hits.length >= limit) return hits;
  }
  return hits.slice(0, limit);
}

export function lookupClassification(opts: {
  code?: string;
  query?: string;
  scheme?: ClassificationScheme | "auto";
  limit?: number;
  now?: number;
}): { hits: ClassificationHit[]; note: string; cnNote?: string } {
  const limit = Math.min(Math.max(opts.limit ?? 10, 1), 50);
  const scheme = opts.scheme ?? "auto";
  if (opts.code?.trim()) {
    const hits = lookupByCode(opts.code, scheme, opts.now).slice(0, limit);
    return {
      hits,
      note: "CN/HS → NACE Rev. 2.1 links are derived by TechCodex (CN/HS → CPA 2.2 → structural NACE). They are not an official Eurostat correspondence.",
      ...(hits.some((h) => h.validity) ? { cnNote: CN_NOTE } : {}),
    };
  }
  if (opts.query?.trim()) {
    return {
      hits: textSearch(opts.query, limit),
      note: "Text search covers NACE Rev. 2.1, NACE Rev. 2 headings in the official correspondence table, and CPA 2.2. CN/HS lookup is by code.",
    };
  }
  return { hits: [], note: "Provide code or query." };
}

export function allNace21(): Nace21Node[] {
  return nace21Nodes;
}

export function nace21Sections(): Nace21Node[] {
  return nace21Nodes.filter((n) => n.level === 1);
}

export function nace21Divisions(): Nace21Node[] {
  return nace21Nodes.filter((n) => n.level === 2);
}

export function allCorrRows(): NaceCrosswalkRow[] {
  return corrRows;
}

export function allCpaNodes(): Cpa22Node[] {
  return cpaNodes;
}

export function getNace21(code: string): Nace21Node | undefined {
  return matchNace21(code);
}

export function levelLabel(level: NaceLevel): string {
  return NACE_LEVEL_LABEL[level];
}

export const LOOKUP_COUNTS = MANIFEST.counts;
export const LOOKUP_FALLBACKS = MANIFEST.fallbacks as Array<{
  c: string;
  nearest: string;
  e: string;
}>;
export const LOOKUP_SAMPLE = MANIFEST.samples.cn2026_01012100;
