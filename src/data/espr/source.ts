/**
 * Module 8 dataset — Regulation (EU) 2024/1781 (ESPR).
 * Imported by Astro page generation only. The /mcp Worker must not import this
 * file (it would inline ~435 KiB of verbatim text). MCP uses lookup.ts + slim.ts
 * and env.ASSETS.fetch for section/definition payloads.
 */
import { SITE } from "../site";
import { ESPR_SLUG } from "./meta";
import {
  definitionAnchor as lookupAnchor,
  definitionSlug as lookupSlug,
  definitionUrls as lookupUrls,
  definitionsSitePath,
  type CanonicalUrls,
} from "./lookup";
import raw from "./source.json";

export type EsprDefinition = {
  number: string;
  label: string;
  term: string;
  text: string;
};

export type TimelineEntry = {
  date: string;
  provision: string;
  event: string;
  kind: string;
};

export type RelativeDeadline = {
  provision: string;
  rule: string;
};

export type AnnexLetterItem = {
  point: string;
  verbatim: string;
};

export type AnnexViiEntry = {
  commodity_code: string;
  description: string;
  group: number;
  group_name: string;
};

export type ChapterIndex = {
  chapter: string;
  title: string;
  articles: number[];
  first_article: number;
  last_article: number;
};

export type ArticleIndexRow = {
  article: number;
  chapter: string;
  title: string;
};

export type SecondaryAct = {
  celex: string;
  type: string;
  title: string;
  document_date: string;
  oj?: string;
  entry_into_force: string;
  application?: string;
  eli: string;
  legal_basis?: string;
  annex_standards?: string[];
  scope_art_1?: string;
  key_provisions?: Record<string, string | null>;
  effect?: string;
};

type SourceFile = {
  module: string;
  verification_date: string;
  verified_by: string;
  metadata: {
    base_celex: string;
    title: string;
    document_date: string;
    oj_reference: string;
    publication_date: string;
    entry_into_force: string;
    eli: string;
    cellar_uri: string;
    pinned_consolidation: string;
    pinned_consolidation_label: string;
    pinned_consolidation_eli: string;
    pinned_consolidation_cellar_uri: string;
    pinned_text_cellar_xhtml: string;
    official_url: string;
    sha256: Record<string, string>;
    pin_reason: string;
    amending_acts: unknown[];
    unconsolidated_amending_acts: unknown[];
    amendment_check_note: string;
    corrigenda: Array<{
      celex: string;
      marker?: string;
      date: string;
      oj?: string;
      eli?: string;
      languages: string[];
      english_impact: boolean;
      incorporated_in_pinned_consolidation: boolean;
      english_effect?: string;
      note?: string;
    }>;
    delegated_and_implementing_acts: SecondaryAct[];
    working_plan_2025_2030: {
      celex: string;
      document: string;
      date: string;
      title: string;
      status: string;
      accompanying: string;
    };
    legislative_proposals_proposing_to_amend: Array<{
      celex: string;
      date: string;
      title: string;
    }>;
    repeals: string[];
    amends: string[];
    implicitly_repeals: string[];
  };
  timeline: TimelineEntry[];
  relative_deadlines: RelativeDeadline[];
  scope: {
    art_1_verbatim: string;
    art_3_verbatim: string;
  };
  article_2_definitions: {
    count: number;
    definitions: Array<{ point: number; term: string; verbatim: string }>;
  };
  ecodesign_requirements: {
    articles: Record<string, { title: string; verbatim: string }>;
    product_aspects_art_5_1: string[];
    annex_I: { title: string; count: number; items: AnnexLetterItem[]; verbatim: string };
    annex_II_verbatim: string;
  };
  digital_product_passport: {
    chapter: string;
    articles: Record<string, { title: string; verbatim: string }>;
    annex_III: { title: string; count: number; items: AnnexLetterItem[]; verbatim: string };
    registry_deadline: string;
    registry_implementing_regulation: string;
    harmonised_standards_decision: string;
  };
  destruction_unsold_consumer_products: {
    chapter: string;
    articles: Record<string, { title: string; verbatim: string }>;
    annex_VII: {
      title: string;
      groups: Array<{
        group: number;
        name: string;
        entries: Array<{ commodity_code: string; description: string }>;
      }>;
      entries: AnnexViiEntry[];
      verbatim: string;
    };
    application: {
      prohibition_start: string;
      micro_small: string;
      medium_sized: string;
      large: string;
    };
    delegated_derogations: string;
    implementing_disclosure: string;
  };
  market_surveillance_conformity_penalties: {
    chapters: ChapterIndex[];
    articles: Record<string, { title: string; verbatim: string }>;
    penalties_art_74: {
      article: number;
      title: string;
      verbatim: string;
      minimum_penalty_types: string[];
      note: string;
    };
    annex_IV_verbatim: string;
    annex_V_verbatim: string;
  };
  cross_references: Array<{ module: string; type: string; references: string[] }>;
  chapters: ChapterIndex[];
  articles_index: ArticleIndexRow[];
  annexes_index: Array<{ annex: string; title: string }>;
  verbatim_articles: Record<string, string>;
  counts: Record<string, number>;
};

const SOURCE = raw as SourceFile;
export { SOURCE };

export const META = SOURCE.metadata;
export const COUNTS = SOURCE.counts;
export const TIMELINE = SOURCE.timeline;
export const RELATIVE_DEADLINES = SOURCE.relative_deadlines;
export const SCOPE = SOURCE.scope;
export const CROSS_REFERENCES = SOURCE.cross_references;
export const CHAPTERS = SOURCE.chapters;
export const ARTICLES_INDEX = SOURCE.articles_index;
export const ANNEXES_INDEX = SOURCE.annexes_index;
export const ECODESIGN = SOURCE.ecodesign_requirements;
export const DPP = SOURCE.digital_product_passport;
export const DESTRUCTION = SOURCE.destruction_unsold_consumer_products;
export const SURVEILLANCE = SOURCE.market_surveillance_conformity_penalties;
export const SECONDARY_ACTS = META.delegated_and_implementing_acts;
export const WORKING_PLAN = META.working_plan_2025_2030;
export const VERBATIM_ARTICLES = SOURCE.verbatim_articles;

export const DEFINITIONS: EsprDefinition[] = SOURCE.article_2_definitions.definitions.map((d) => ({
  number: String(d.point),
  label: `(${d.point})`,
  term: d.term,
  text: d.verbatim,
}));

const art2 = VERBATIM_ARTICLES.art_2 ?? "";
const closingIdx = art2.indexOf("The definitions of");
export const DEFINITIONS_CLOSING = closingIdx >= 0 ? art2.slice(closingIdx) : "";

export const DPP_STANDARDS =
  SECONDARY_ACTS.find((a) => a.celex === "32026D1736")?.annex_standards ?? [];

if (TIMELINE.length !== COUNTS.timeline_entries) {
  throw new Error("ESPR timeline count does not match counts.timeline_entries");
}
if (RELATIVE_DEADLINES.length !== COUNTS.relative_deadlines) {
  throw new Error("ESPR relative deadline count does not match counts.relative_deadlines");
}
if (DEFINITIONS.length !== COUNTS.article_2_definitions) {
  throw new Error("ESPR Art. 2 definition count does not match counts.article_2_definitions");
}
if (ECODESIGN.annex_I.items.length !== COUNTS.annex_I_product_parameters) {
  throw new Error("ESPR Annex I parameter count does not match");
}
if (DPP.annex_III.items.length !== COUNTS.annex_III_dpp_data_elements) {
  throw new Error("ESPR Annex III data-element count does not match");
}
if (DESTRUCTION.annex_VII.entries.length !== COUNTS.annex_VII_cn_entries) {
  throw new Error("ESPR Annex VII CN entry count does not match");
}
if (CHAPTERS.length !== COUNTS.chapters) {
  throw new Error("ESPR chapter count does not match");
}
if (ANNEXES_INDEX.length !== COUNTS.annexes) {
  throw new Error("ESPR annex count does not match");
}
if (META.amending_acts.length !== COUNTS.amending_acts) {
  throw new Error("ESPR amending-act count does not match pin");
}
if (DPP_STANDARDS.length !== 6) {
  throw new Error("ESPR DPP harmonised standards count is not 6");
}

export function definitionAnchor(number: string): string {
  return lookupAnchor(number);
}

export function definitionSlug(term: string): string {
  return lookupSlug(term);
}

export function definitionUrls(def: { number: string }): CanonicalUrls & { fragment: string } {
  return lookupUrls(def);
}

export function formattedDefinitionText(def: EsprDefinition): string {
  return def.text;
}

export { definitionsSitePath, SITE };
