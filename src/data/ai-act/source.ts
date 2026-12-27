/**
 * Module 4 dataset — Regulation (EU) 2024/1689 (AI Act).
 * Single source of truth imported by Astro routes and the /mcp Pages Function.
 * Legal text is copied verbatim from the verified primary-source JSON
 * (consolidation 02024R1689-20260727, including Digital Omnibus on AI 32026R1744).
 * Do not paraphrase that text here.
 */
import { SITE } from "../site";
import { AI_ACT_SLUG } from "./meta";
import raw from "./source.json";

export type Origin = string;

export type LegalPoint = {
  label: string;
  origin: Origin;
  text: string;
  summary?: string;
  points?: LegalPoint[];
  subparagraphs_after_points?: string[];
};

export type LegalArticle = {
  id: string;
  title: string;
  subtitle: string;
  intro: string[];
  items: LegalPoint[];
  verbatim: string;
};

export type AiActDefinition = {
  number: string;
  label: string;
  term: string;
  origin: Origin;
  text: string;
  subpoints: { label: string; text: string }[];
};

export type TimelineEntry = {
  date: string;
  source: string;
  event: string;
  scope: string;
  origin: Origin;
};

export type AnnexIAct = {
  point: string;
  text: string;
  section: "A" | "B";
};

export type GpaiArticle = {
  key: string;
  content: LegalArticle;
  summary: string[];
};

type SourceFile = {
  module: string;
  verification_date: string;
  metadata: {
    title: string;
    base_celex: string;
    document_date: string;
    oj_publication: string;
    entry_into_force: string;
    eli: string;
    pinned_text: string;
    pinned_text_label: string;
    pinned_text_url: string;
    source_sha256: Record<string, string>;
    consolidations: Array<{
      celex: string;
      date: string;
      english_expression: boolean;
      note: string;
    }>;
    amending_acts: Array<{
      celex: string;
      marker: string;
      title: string;
      document_date: string;
      oj_publication: string;
      entry_into_force: string;
      url: string;
      also_amends: string[];
      changes_to_ai_act_article_1_points: number;
      key_changes: string[];
    }>;
    structure: {
      articles_in_consolidation: number;
      inserted_articles: string[];
      annexes: number;
      chapters: Record<string, string>;
    };
  };
  timeline: TimelineEntry[];
  article_113: LegalArticle;
  article_111: LegalArticle;
  article_3_definitions: {
    count: number;
    numbering: string;
    intro: string[];
    definitions: AiActDefinition[];
  };
  article_5: {
    paragraph_labels: string[];
    prohibition_points: string[];
    content: LegalArticle;
  };
  article_6: LegalArticle;
  annex_III: {
    category_count: number;
    lettered_subitem_count: number;
    content: LegalArticle;
  };
  annex_I: {
    section_A: Array<{ point: string; text: string }>;
    section_B: Array<{ point: string; text: string }>;
    deleted: Array<{ section: string; point: string; note: string }>;
  };
  gpai_articles_51_56: Record<string, { content: LegalArticle; summary: string[] }>;
  counts: {
    definitions: number;
    article_5_paragraphs: number;
    article_5_1_points: number;
    annex_III_categories: number;
    annex_III_lettered_subitems: number;
    timeline_entries: number;
    annex_I_listed_acts: number;
  };
};

export const SOURCE = raw as SourceFile;
export const META = SOURCE.metadata;
export const COUNTS = SOURCE.counts;
export const TIMELINE: TimelineEntry[] = SOURCE.timeline;
export const DEFINITIONS: AiActDefinition[] = SOURCE.article_3_definitions.definitions;
export const ARTICLE_5 = SOURCE.article_5;
export const ARTICLE_6 = SOURCE.article_6;
export const ARTICLE_111 = SOURCE.article_111;
export const ARTICLE_113 = SOURCE.article_113;
export const ANNEX_III = SOURCE.annex_III;
export const ANNEX_I = SOURCE.annex_I;

export const ANNEX_I_ACTS: AnnexIAct[] = [
  ...ANNEX_I.section_A.map((a) => ({ ...a, section: "A" as const })),
  ...ANNEX_I.section_B.map((a) => ({ ...a, section: "B" as const })),
];

export const GPAI_ARTICLES: GpaiArticle[] = Object.entries(SOURCE.gpai_articles_51_56).map(
  ([key, value]) => ({ key, content: value.content, summary: value.summary }),
);

export const ARTICLE_5_POINTS: LegalPoint[] =
  ARTICLE_5.content.items.find((p) => p.label === "1.")?.points ?? [];

export const ANNEX_III_CATEGORIES: LegalPoint[] = ANNEX_III.content.items;

export const ANNEX_III_SUBITEMS: Array<LegalPoint & { category: string }> =
  ANNEX_III_CATEGORIES.flatMap((cat) =>
    (cat.points ?? []).map((p) => ({ ...p, category: cat.label.replace(/\.$/, "") })),
  );

if (TIMELINE.length !== COUNTS.timeline_entries) {
  throw new Error("AI Act timeline count does not match counts.timeline_entries");
}
if (DEFINITIONS.length !== COUNTS.definitions) {
  throw new Error("AI Act definition count does not match counts.definitions");
}
if (ARTICLE_5_POINTS.length !== COUNTS.article_5_1_points) {
  throw new Error("AI Act Article 5 point count does not match counts.article_5_1_points");
}
if (ARTICLE_5.content.items.length !== COUNTS.article_5_paragraphs) {
  throw new Error("AI Act Article 5 paragraph count does not match counts.article_5_paragraphs");
}
if (ANNEX_III_CATEGORIES.length !== COUNTS.annex_III_categories) {
  throw new Error("AI Act Annex III category count does not match counts.annex_III_categories");
}
if (ANNEX_III_SUBITEMS.length !== COUNTS.annex_III_lettered_subitems) {
  throw new Error("AI Act Annex III sub-item count does not match counts.annex_III_lettered_subitems");
}
if (ANNEX_I_ACTS.length !== COUNTS.annex_I_listed_acts) {
  throw new Error("AI Act Annex I act count does not match counts.annex_I_listed_acts");
}
if (GPAI_ARTICLES.length !== 6) {
  throw new Error("AI Act GPAI article count is not 6 (Arts. 51–56)");
}

export type CanonicalUrls = {
  html: string;
  md: string;
  json: string;
  canonical: string;
};

export function definitionAnchor(number: string): string {
  return `art-3-${number}`;
}

export function definitionSlug(term: string): string {
  return term
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function definitionAliases(def: AiActDefinition): string[] {
  const aliases: string[] = [];
  const quoted = [...def.text.matchAll(/[‘']([^’']+)[’']/g)].map((m) => m[1]);
  for (const q of quoted) {
    const slug = definitionSlug(q);
    if (slug && slug !== definitionSlug(def.term)) aliases.push(q);
  }
  if (def.number === "63") aliases.push("GPAI", "GPAI model");
  if (def.number === "66") aliases.push("GPAI system");
  return aliases;
}

export function definitionsSitePath(): string {
  return `/modules/${AI_ACT_SLUG}/definitions`;
}

export function definitionUrls(def: AiActDefinition): CanonicalUrls & { fragment: string } {
  const path = definitionsSitePath();
  const fragment = definitionAnchor(def.number);
  return {
    html: `${SITE.url}${path}#${fragment}`,
    md: `${SITE.url}${path}.md`,
    json: `${SITE.url}${path}.json`,
    canonical: `${SITE.url}${path}#${fragment}`,
    fragment,
  };
}

function normalizeDefKey(query: string): string {
  return query
    .trim()
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/^article\s*/, "")
    .replace(/^art\.?\s*/, "")
    .replace(/^3[.\s-]*/, "")
    .replace(/^point\s*/, "")
    .replace(/[()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function findDefinition(query: string): AiActDefinition | undefined {
  const rawQuery = query.trim();
  if (!rawQuery) return undefined;
  const lower = rawQuery.toLowerCase();
  const compact = lower.replace(/\s+/g, "");
  const key = normalizeDefKey(rawQuery);

  const numbered = key.match(/^(?:art-?3-)?(\d{1,2}[a-z]?)$/);
  if (numbered) {
    const n = numbered[1];
    const byNumber = DEFINITIONS.find((d) => d.number.toLowerCase() === n);
    if (byNumber) return byNumber;
  }

  const slug = definitionSlug(rawQuery);
  return DEFINITIONS.find((d) => {
    if (d.term.toLowerCase() === lower) return true;
    if (definitionSlug(d.term) === slug) return true;
    if (d.label.toLowerCase() === lower || d.label.toLowerCase() === `(${lower})`) return true;
    if (d.number.toLowerCase() === key) return true;
    return definitionAliases(d).some((alias) => {
      const a = alias.toLowerCase();
      return a === lower || a === compact || definitionSlug(alias) === slug;
    });
  });
}

export function originInsertedBy(origin: Origin): string | null {
  if (/inserted/i.test(origin)) return "M1";
  return null;
}

export function originReplaced(origin: Origin): boolean {
  return /replaced/i.test(origin);
}

export function flattenPoints(points: LegalPoint[] | undefined, indent = 0): string {
  if (!points?.length) return "";
  return points
    .map((p) => {
      const pad = "  ".repeat(indent);
      const nested = flattenPoints(p.points, indent + 1);
      const after = (p.subparagraphs_after_points ?? []).map((s) => `${pad}${s}`).join("\n");
      return [`${pad}${p.label} ${p.text}`, nested, after].filter(Boolean).join("\n");
    })
    .join("\n");
}

export function formattedDefinitionText(def: AiActDefinition): string {
  if (!def.subpoints.length) return def.text;
  const body = def.subpoints.map((s) => `${s.label} ${s.text}`).join("\n");
  return `${def.text}\n${body}`;
}
