/**
 * Module 5 dataset — Regulation (EU) 2024/2847 (Cyber Resilience Act).
 * Single source of truth imported by Astro routes and the /mcp Pages Function.
 * Legal text is copied verbatim from the verified primary-source JSON
 * (consolidation 02024R2847-20241120; unconsolidated EHDS amendment 32025R0327 Art. 104).
 * Do not paraphrase that text here.
 */
import { SITE } from "../site";
import { CRA_SLUG } from "./meta";
import raw from "./source.json";

export type Origin = string;

export type CraDefinition = {
  number: string;
  label: string;
  term: string;
  origin: Origin;
  text: string;
};

export type TimelineEntry = {
  date: string;
  source: string;
  event: string;
  scope: string;
  origin: Origin;
};

export type RelativeDeadline = {
  source: string;
  rule: string;
};

export type AnnexItem = {
  class: string | null;
  number: string;
  text: string;
};

export type AnnexPoint = {
  label: string;
  text: string;
};

export type LegalArticle = {
  id: string;
  number: string;
  title: string;
  chapter: string[];
  verbatim: string;
};

export type ArticleBundle = {
  content: LegalArticle;
  summary?: string[];
  pending_amendment?: string;
};

type SourceFile = {
  module: string;
  verification_date: string;
  verified_by: string;
  metadata: {
    title: string;
    title_note: string;
    base_celex: string;
    document_date: string;
    oj_publication: string;
    entry_into_force: string;
    eli: string;
    pinned_text: string;
    pinned_text_label: string;
    pinned_text_url: string;
    pinned_text_note: string;
    source_sha256: Record<string, string>;
    consolidations: Array<{
      celex: string;
      date: string;
      english_expression: boolean;
      version_label: string;
      note: string;
    }>;
    amending_acts: Array<{
      celex: string;
      title: string;
      document_date: string;
      oj: string;
      entry_into_force: string;
      application: string;
      eli: string;
      url: string;
      amending_provision: string;
      changes: string[];
      affects_timeline: boolean;
      reflected_in_pinned_consolidation: boolean;
      verbatim_article_104: string;
    }>;
    delegated_acts: Array<{
      celex: string;
      type: string;
      legal_basis: string;
      document_date: string;
      oj: string;
      entry_into_force: string;
      title: string;
      effect: string;
      url: string;
    }>;
    implementing_acts: Array<{
      celex: string;
      type: string;
      legal_basis: string;
      document_date: string;
      oj: string;
      entry_into_force: string;
      title: string;
      effect: string;
      url: string;
    }>;
    structure: {
      articles: number;
      annexes: number;
      chapters: Record<string, string>;
      annex_titles: Record<string, string>;
    };
  };
  timeline: TimelineEntry[];
  relative_deadlines: RelativeDeadline[];
  article_71: LegalArticle;
  article_69: LegalArticle;
  article_3_definitions: {
    count: number;
    numbering: string;
    intro: string;
    definitions: CraDefinition[];
  };
  annex_III: {
    title: string;
    class_I_count: number;
    class_II_count: number;
    class_I: AnnexItem[];
    class_II: AnnexItem[];
    verbatim: string;
  };
  annex_IV: {
    title: string;
    count: number;
    items: AnnexItem[];
    verbatim: string;
  };
  annex_I: {
    title: string;
    part_I_heading: string;
    part_I: AnnexPoint[];
    part_I_point_2_requirements: AnnexPoint[];
    part_II_heading: string;
    part_II_intro: string;
    part_II: AnnexPoint[];
    verbatim: string;
  };
  article_13: ArticleBundle;
  article_14: ArticleBundle;
  article_24: ArticleBundle;
  article_31: ArticleBundle;
  article_32: ArticleBundle;
  ehds_amendment_article_104: {
    source: string;
    verbatim: string;
  };
  counts: {
    definitions: number;
    annex_III_class_I_items: number;
    annex_III_class_II_items: number;
    annex_IV_items: number;
    annex_I_part_I_points: number;
    annex_I_part_I_point_2_lettered_requirements: number;
    annex_I_part_II_points: number;
    timeline_entries: number;
    relative_deadlines: number;
    articles: number;
    annexes: number;
    corrigenda: number;
    corrigenda_with_english_expression: number;
  };
};

export const SOURCE = raw as SourceFile;
export const META = SOURCE.metadata;
export const COUNTS = SOURCE.counts;
export const TIMELINE: TimelineEntry[] = SOURCE.timeline;
export const RELATIVE_DEADLINES: RelativeDeadline[] = SOURCE.relative_deadlines;
export const DEFINITIONS: CraDefinition[] = SOURCE.article_3_definitions.definitions;
export const ARTICLE_71 = SOURCE.article_71;
export const ARTICLE_69 = SOURCE.article_69;
export const ARTICLE_13 = SOURCE.article_13;
export const ARTICLE_14 = SOURCE.article_14;
export const ARTICLE_24 = SOURCE.article_24;
export const ARTICLE_31 = SOURCE.article_31;
export const ARTICLE_32 = SOURCE.article_32;
export const ANNEX_III = SOURCE.annex_III;
export const ANNEX_IV = SOURCE.annex_IV;
export const ANNEX_I = SOURCE.annex_I;
export const EHDS_ART_104 = SOURCE.ehds_amendment_article_104;
export const EHDS = META.amending_acts[0];

if (TIMELINE.length !== COUNTS.timeline_entries) {
  throw new Error("CRA timeline count does not match counts.timeline_entries");
}
if (DEFINITIONS.length !== COUNTS.definitions) {
  throw new Error("CRA definition count does not match counts.definitions");
}
if (ANNEX_III.class_I.length !== COUNTS.annex_III_class_I_items) {
  throw new Error("CRA Annex III Class I count does not match counts.annex_III_class_I_items");
}
if (ANNEX_III.class_II.length !== COUNTS.annex_III_class_II_items) {
  throw new Error("CRA Annex III Class II count does not match counts.annex_III_class_II_items");
}
if (ANNEX_IV.items.length !== COUNTS.annex_IV_items) {
  throw new Error("CRA Annex IV count does not match counts.annex_IV_items");
}
if (ANNEX_I.part_I.length !== COUNTS.annex_I_part_I_points) {
  throw new Error("CRA Annex I Part I count does not match counts.annex_I_part_I_points");
}
if (ANNEX_I.part_I_point_2_requirements.length !== COUNTS.annex_I_part_I_point_2_lettered_requirements) {
  throw new Error(
    "CRA Annex I Part I point (2) lettered requirements count does not match counts.annex_I_part_I_point_2_lettered_requirements",
  );
}
if (ANNEX_I.part_II.length !== COUNTS.annex_I_part_II_points) {
  throw new Error("CRA Annex I Part II count does not match counts.annex_I_part_II_points");
}
if (RELATIVE_DEADLINES.length !== COUNTS.relative_deadlines) {
  throw new Error("CRA relative deadline count does not match counts.relative_deadlines");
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

export function definitionAliases(def: CraDefinition): string[] {
  const aliases: string[] = [];
  if (def.number === "1") aliases.push("PDE", "products with digital elements");
  if (def.number === "14") aliases.push("OSS steward", "open source software steward");
  if (def.number === "19") {
    aliases.push(
      "SME",
      "microenterprises",
      "small enterprises",
      "medium-sized enterprises",
      "microenterprise",
      "small enterprise",
      "medium-sized enterprise",
    );
  }
  if (def.number === "39") aliases.push("SBOM");
  if (def.number === "42") aliases.push("actively exploited");
  if (def.number === "48") aliases.push("FOSS", "open-source software", "open source software");
  if (def.number === "51") aliases.push("CSIRT coordinator", "CSIRT");
  return aliases;
}

export function definitionsSitePath(): string {
  return `/modules/${CRA_SLUG}/definitions`;
}

export function definitionUrls(def: CraDefinition): CanonicalUrls & { fragment: string } {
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

export function findDefinition(query: string): CraDefinition | undefined {
  const rawQuery = query.trim();
  if (!rawQuery) return undefined;
  const lower = rawQuery.toLowerCase();
  const compact = lower.replace(/\s+/g, "");
  const key = normalizeDefKey(rawQuery);

  const numbered = key.match(/^(?:art-?3-)?(\d{1,2})$/);
  if (numbered) {
    const n = numbered[1];
    const byNumber = DEFINITIONS.find((d) => d.number === n);
    if (byNumber) return byNumber;
  }

  const slug = definitionSlug(rawQuery);
  return DEFINITIONS.find((d) => {
    if (d.term.toLowerCase() === lower) return true;
    if (definitionSlug(d.term) === slug) return true;
    if (d.label.toLowerCase() === lower || d.label.toLowerCase() === `(${lower})`) return true;
    if (d.number === key) return true;
    return definitionAliases(d).some((alias) => {
      const a = alias.toLowerCase();
      return a === lower || a === compact || definitionSlug(alias) === slug;
    });
  });
}

export function formattedDefinitionText(def: CraDefinition): string {
  return def.text;
}
