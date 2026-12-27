/**
 * Module 1 deep-dive dataset — Regulation (EU) 2023/1230.
 * Definitions, Annex I, and source metadata imported by Astro routes and /mcp.
 * Per-article verbatim texts live in articles.json and are not imported here
 * (the Worker loads them via env.ASSETS.fetch).
 */
import { SITE } from "../site";
import {
  articleRouteSlug as sharedArticleRouteSlug,
  articleSitePath as sharedArticleSitePath,
  articleUrls as sharedArticleUrls,
  articlesIndexPath as sharedArticlesIndexPath,
  articlesIndexUrls as sharedArticlesIndexUrls,
  type CanonicalUrls,
} from "../../lib/articles";
import { MACHINERY_SLUG, MACHINERY_SOURCE } from "./meta";
import raw from "./deepdive.json";

export type DeepDiveSubpoint = {
  label: string;
  text: string;
};

export type DeepDiveDefinition = {
  number: number;
  label: string;
  term: string;
  verbatim_text: string;
  subpoints: DeepDiveSubpoint[];
  inserted_by: string | null;
  highlight: boolean;
};

export type DeepDiveCrossReferences = {
  articles_of_this_regulation: string[];
  annexes: string[];
  chapters: string[];
  external_provisions_and_eu_acts: string[];
};

export type DeepDiveArticle = {
  id: string;
  article: string;
  article_number: string;
  title: string;
  chapter: string;
  chapter_title: string;
  section: string | null;
  inserted_by: string | null;
  amendment_markers_in_text: string[];
  c1_corrected_dates_in_article: string[];
  core_obligation_or_scope: string;
  exemptions_or_carve_outs: string;
  cross_references: DeepDiveCrossReferences;
  dates_mentioned_in_article: string[];
  transition_application_review_dates: string;
  verbatim_text: string;
  verbatim_text_with_consolidation_markers: string;
};

export type DeepDiveAnnexItem = {
  number: string;
  text: string;
  full_text: string;
  subitems: DeepDiveAnnexItem[];
  amendment_markers: string[];
};

export type DeepDiveAnnexPart = {
  part: string;
  intro: string;
  top_level_item_count: number;
  subitem_count: number;
  items: DeepDiveAnnexItem[];
};

export type DeepDiveAnnexI = {
  heading: string;
  title: string;
  amendment_markers_in_annex: string[];
  identical_to_original_oj_text_32023R1230: boolean;
  parts: DeepDiveAnnexPart[];
};

export type DeepDiveSource = {
  consolidation_celex: string;
  language_version: string;
  consolidation_date: string;
  base_act_celex: string;
  cellar_url: string;
  eurlex_url: string;
  base_act_url: string;
  retrieved: string;
  sha256_xhtml: string;
  verified_as_of: string;
  legal_status_note: string;
};

export type DeepDiveDataset = {
  spec: string;
  source: DeepDiveSource;
  method: string;
  counts: {
    articles_total: number;
    articles_numbered_1_to_54: number;
    inserted_articles: string[];
    chapters: number;
    sections: number;
    article_3_definitions: number;
    annex_i_part_a_items: number;
    annex_i_part_b_top_level_items: number;
    annex_i_part_b_subitems: number;
  };
  notes: string[];
  article_3_definitions: DeepDiveDefinition[];
  annex_i: DeepDiveAnnexI;
};

export type { CanonicalUrls };

export const DEEPDIVE = raw as DeepDiveDataset;

export const DEEPDIVE_SOURCE = DEEPDIVE.source;
export const DEEPDIVE_COUNTS = DEEPDIVE.counts;
export const MACHINERY_DEFINITIONS: DeepDiveDefinition[] = DEEPDIVE.article_3_definitions;
export const MACHINERY_ANNEX_I: DeepDiveAnnexI = DEEPDIVE.annex_i;

export const CONSOLIDATION_ID = DEEPDIVE_SOURCE.consolidation_celex;
export const EURLEX_CONSOLIDATED_URL = DEEPDIVE_SOURCE.eurlex_url;

if (MACHINERY_DEFINITIONS.length !== DEEPDIVE_COUNTS.article_3_definitions) {
  throw new Error("Deep-dive definition count does not match counts.article_3_definitions");
}

export function articleRouteSlug(articleNumber: string): string {
  return sharedArticleRouteSlug(articleNumber);
}

export function articleSitePath(articleNumber: string): string {
  return sharedArticleSitePath(MACHINERY_SLUG, articleNumber);
}

export function articleUrls(articleNumber: string): CanonicalUrls {
  return sharedArticleUrls(MACHINERY_SLUG, articleNumber);
}

export function articlesIndexPath(): string {
  return sharedArticlesIndexPath(MACHINERY_SLUG);
}

export function articlesIndexUrls(): CanonicalUrls {
  return sharedArticlesIndexUrls(MACHINERY_SLUG);
}

export function definitionsSitePath(): string {
  return `/modules/${MACHINERY_SLUG}/definitions`;
}

export function definitionAnchor(number: number): string {
  return `art-3-${number}`;
}

export function definitionSlug(term: string): string {
  return term
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function definitionUrls(def: DeepDiveDefinition): CanonicalUrls & { fragment: string } {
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

export function findDefinition(query: string): DeepDiveDefinition | undefined {
  const rawQuery = query.trim();
  if (!rawQuery) return undefined;
  const lower = rawQuery.toLowerCase();
  const compact = lower.replace(/\s+/g, "");

  const pointMatch = compact.match(/^(?:article|art)?3?(?:point)?\(?(\d{1,2})\)?$/);
  const numbered = rawQuery.match(/^\(?(\d{1,2})\)?$/) ?? pointMatch;
  if (numbered) {
    const n = Number(numbered[1]);
    const byNumber = MACHINERY_DEFINITIONS.find((d) => d.number === n);
    if (byNumber) return byNumber;
  }

  const art3 = compact.match(/^art-?3-(\d{1,2})$/);
  if (art3) {
    const n = Number(art3[1]);
    return MACHINERY_DEFINITIONS.find((d) => d.number === n);
  }

  const slug = definitionSlug(rawQuery);
  return MACHINERY_DEFINITIONS.find((d) => {
    if (d.term.toLowerCase() === lower) return true;
    if (definitionSlug(d.term) === slug) return true;
    if (d.label.toLowerCase() === lower || d.label.toLowerCase() === `(${lower})`) return true;
    return false;
  });
}

export function annexPart(letter: "A" | "B"): DeepDiveAnnexPart | undefined {
  return MACHINERY_ANNEX_I.parts.find((p) => p.part === `PART ${letter}`);
}

export function machinerySourceRef() {
  return {
    name: MACHINERY_SOURCE.name,
    url: EURLEX_CONSOLIDATED_URL,
    celex: CONSOLIDATION_ID,
  };
}

export function formattedDefinitionText(def: DeepDiveDefinition): string {
  if (!def.subpoints.length) return def.verbatim_text;
  const body = def.subpoints.map((s) => `${s.label} ${s.text}`).join("\n");
  const intro = def.verbatim_text.split(" (a)")[0]?.trim() ?? `‘${def.term}’ means:`;
  return `${intro}\n${body}`;
}
