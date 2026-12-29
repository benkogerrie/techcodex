/**
 * Shared per-article catalog used by Astro routes and the /mcp Worker.
 *
 * The Worker imports only slim article indexes (no verbatim_text). Full
 * article JSON is published as static assets and loaded at request time via
 * env.ASSETS.fetch. Do not import articles-full.ts (or the full JSON files)
 * from MCP handler code.
 */
import { SITE } from "../data/site";
import {
  AI_ACT_CONSOLIDATION_ID,
  AI_ACT_EURLEX_CONSOLIDATED,
  AI_ACT_SLUG,
  aiActSourceRef,
} from "../data/ai-act/meta";
import aiActIndex from "../data/ai-act/articles-index.json";
import {
  CRA_CONSOLIDATION_ID,
  CRA_EURLEX_CONSOLIDATED,
  CRA_SLUG,
  craSourceRef,
} from "../data/cra/meta";
import craIndex from "../data/cra/articles-index.json";
import { SOURCE_PIN } from "../data/site";
import { MACHINERY_SLUG, MACHINERY_SOURCE } from "../data/machinery/meta";
import machineryIndex from "../data/machinery/articles-index.json";
import type { SourceRef } from "./types";
import { written } from "./exceptions.js";
import { withText } from "./pending-amendments.js";

export type ArticleCrossReferences = {
  articles_of_this_regulation: string[];
  annexes: string[];
  chapters: string[];
  external_provisions_and_eu_acts: string[];
};

export type ArticleKeyPoint = {
  paragraph: string | null;
  text: string;
  /** Added at build time: text of this paragraph is left out. */
  truncated?: boolean;
};

export type ArticleApplicationDates = {
  general_application_date?: string;
  source?: string;
  applies_from?: string;
  basis?: string;
  exceptions?: string[];
  [key: string]: unknown;
};

export type ArticleAmendedBy = {
  celex: string | null;
  marker: string | null;
  change: string;
};

export type ArticleCorrectedBy = {
  marker: string;
  celex: string;
};

export type UnconsolidatedAmendment = {
  amending_act_celex: string;
  amending_act: string;
  amending_provision: string;
  status: string;
  amending_act_entry_into_force?: string;
  amending_act_application?: string;
  source_sha256_32025R0327_EN_xhtml?: string;
  source_sha256_en_xhtml?: string;
  article_104_verbatim?: string;
  point?: string;
  effect: string;
  replacement_text_verbatim?: string;
  inserted_text_verbatim?: string;
};

export type ArticleIndexEntry = {
  id: string;
  article: string;
  article_number: string;
  title: string;
  chapter: string;
  chapter_title: string;
  section: string | null;
  section_title?: string | null;
  inserted_by: string | null;
  amended_by: ArticleAmendedBy[];
  amendment_markers_in_text: string[];
  core_obligation_or_scope: string;
  exemptions_or_carve_outs: string;
  /** Added at build time: quoted sentences with exception wording. */
  exception_passages_note?: string;
  exception_passages?: { paragraph: string | null; point: string | null; text: string; list_follows?: boolean }[];
  key_points_note?: string;
  key_points?: ArticleKeyPoint[];
  title_note?: string | null;
  corrected_by: ArticleCorrectedBy[];
  application_dates?: ArticleApplicationDates | null;
  unconsolidated_amendment: UnconsolidatedAmendment | null;
};

export type CodexArticle = ArticleIndexEntry & {
  number?: string;
  core_obligation?: string;
  exemptions?: string;
  consolidation_markers?: unknown;
  preceding_consolidation_marker?: string | null;
  paragraph_count?: number;
  paragraph_labels?: string[];
  cross_references: ArticleCrossReferences;
  dates_mentioned_in_article: string[];
  transition_application_review_dates: string;
  transition_dates?: string;
  verbatim_text: string;
  verbatim_text_with_consolidation_markers: string;
  c1_corrected_dates_in_article?: string[];
};

export type CanonicalUrls = {
  html: string;
  md: string;
  json: string;
  canonical: string;
};

export type ArticleModuleMeta = {
  slug: string;
  consolidationId: string;
  eurlex: string;
  source: SourceRef;
  articles: ArticleIndexEntry[];
  inserted: string[];
  total: number;
};

function asIndex(slug: string, raw: { articles: ArticleIndexEntry[] }): ArticleIndexEntry[] {
  return raw.articles.map((a) => ({ ...a, unconsolidated_amendment: withText(slug, a.article_number, a.unconsolidated_amendment) as UnconsolidatedAmendment | null, exemptions_or_carve_outs: written(a.exemptions_or_carve_outs) }));
}

const MACHINERY_ARTICLES_INDEX = asIndex(MACHINERY_SLUG, machineryIndex);
const AI_ACT_ARTICLES_INDEX = asIndex(AI_ACT_SLUG, aiActIndex);
const CRA_ARTICLES_INDEX = asIndex(CRA_SLUG, craIndex);

export const ARTICLE_MODULE_SLUGS = [MACHINERY_SLUG, AI_ACT_SLUG, CRA_SLUG] as const;
export type ArticleModuleSlug = (typeof ARTICLE_MODULE_SLUGS)[number];

export const ARTICLE_MODULES: Record<ArticleModuleSlug, ArticleModuleMeta> = {
  [MACHINERY_SLUG]: {
    slug: MACHINERY_SLUG,
    consolidationId: SOURCE_PIN.consolidatedCelex,
    eurlex: SOURCE_PIN.eurlexConsolidated,
    source: MACHINERY_SOURCE,
    articles: MACHINERY_ARTICLES_INDEX,
    inserted: (machineryIndex.counts.inserted_articles as string[]) ?? [],
    total: MACHINERY_ARTICLES_INDEX.length,
  },
  [AI_ACT_SLUG]: {
    slug: AI_ACT_SLUG,
    consolidationId: AI_ACT_CONSOLIDATION_ID,
    eurlex: AI_ACT_EURLEX_CONSOLIDATED,
    source: aiActSourceRef(),
    articles: AI_ACT_ARTICLES_INDEX,
    inserted: (aiActIndex.counts.inserted_articles as string[]) ?? [],
    total: AI_ACT_ARTICLES_INDEX.length,
  },
  [CRA_SLUG]: {
    slug: CRA_SLUG,
    consolidationId: CRA_CONSOLIDATION_ID,
    eurlex: CRA_EURLEX_CONSOLIDATED,
    source: craSourceRef(),
    articles: CRA_ARTICLES_INDEX,
    inserted: (craIndex.counts.inserted_articles as string[]) ?? [],
    total: CRA_ARTICLES_INDEX.length,
  },
};

export const ARTICLE_TOTAL =
  ARTICLE_MODULES[MACHINERY_SLUG].total +
  ARTICLE_MODULES[AI_ACT_SLUG].total +
  ARTICLE_MODULES[CRA_SLUG].total;

export function isArticleModuleSlug(slug: string): slug is ArticleModuleSlug {
  return slug === MACHINERY_SLUG || slug === AI_ACT_SLUG || slug === CRA_SLUG;
}

export function articleModuleMeta(slug: string): ArticleModuleMeta | undefined {
  if (!isArticleModuleSlug(slug)) return undefined;
  return ARTICLE_MODULES[slug];
}

export function articleRouteSlug(articleNumber: string): string {
  return `article-${articleNumber}`;
}

export function articleSitePath(moduleSlug: string, articleNumber: string): string {
  return `/modules/${moduleSlug}/articles/${articleRouteSlug(articleNumber)}`;
}

export function articleUrls(moduleSlug: string, articleNumber: string): CanonicalUrls {
  const path = articleSitePath(moduleSlug, articleNumber);
  return {
    html: `${SITE.url}${path}`,
    md: `${SITE.url}${path}.md`,
    json: `${SITE.url}${path}.json`,
    canonical: `${SITE.url}${path}`,
  };
}

export function articlesIndexPath(moduleSlug: string): string {
  return `/modules/${moduleSlug}/articles`;
}

export function articlesIndexUrls(moduleSlug: string): CanonicalUrls {
  const path = articlesIndexPath(moduleSlug);
  return {
    html: `${SITE.url}${path}`,
    md: `${SITE.url}${path}.md`,
    json: `${SITE.url}${path}.json`,
    canonical: `${SITE.url}${path}`,
  };
}

export function articleAssetPath(moduleSlug: string, articleNumber: string): string {
  return `${articleSitePath(moduleSlug, articleNumber)}.json`;
}

export function normalizeArticleKey(rawQuery: string): string {
  return rawQuery
    .trim()
    .toLowerCase()
    .replace(/^article-/, "")
    .replace(/[_./]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^(articles?|art)\s+/, "")
    .replace(/^\(/, "")
    .replace(/\)$/, "")
    .trim();
}

function indexByNumber(articles: ArticleIndexEntry[]): Map<string, ArticleIndexEntry> {
  return new Map(articles.map((a) => [a.article_number.toLowerCase(), a]));
}

const INDEX_BY_SLUG: Record<ArticleModuleSlug, Map<string, ArticleIndexEntry>> = {
  [MACHINERY_SLUG]: indexByNumber(MACHINERY_ARTICLES_INDEX),
  [AI_ACT_SLUG]: indexByNumber(AI_ACT_ARTICLES_INDEX),
  [CRA_SLUG]: indexByNumber(CRA_ARTICLES_INDEX),
};

export function findArticleMeta(
  moduleSlug: string,
  query: string,
): ArticleIndexEntry | undefined {
  if (!isArticleModuleSlug(moduleSlug)) return undefined;
  const key = normalizeArticleKey(query);
  if (!key) return undefined;
  const byNumber = INDEX_BY_SLUG[moduleSlug];
  const hit = byNumber.get(key);
  if (hit) return hit;
  const articles = ARTICLE_MODULES[moduleSlug].articles;
  return articles.find(
    (a) => a.id.toLowerCase() === key || a.id.toLowerCase() === `art_${key}`,
  );
}

export const MACHINERY_ARTICLES_META = MACHINERY_ARTICLES_INDEX;
export const AI_ACT_ARTICLES_META = AI_ACT_ARTICLES_INDEX;
export const CRA_ARTICLES_META = CRA_ARTICLES_INDEX;
