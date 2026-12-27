/**
 * Module 10 dataset — Regulation (EU) 2023/2854 (Data Act).
 * Imported by Astro page generation only. The /mcp Worker must not import this
 * file (it would inline ~237 KiB of verbatim text). MCP uses lookup.ts + slim.ts
 * and env.ASSETS.fetch for section/definition payloads.
 */
import { SITE } from "../site";
import { DATA_ACT_SLUG } from "./meta";
import {
  definitionAnchor as lookupAnchor,
  definitionSlug as lookupSlug,
  definitionUrls as lookupUrls,
  type CanonicalUrls,
} from "./lookup";
import raw from "./source.json";

export type DataActDefinition = {
  number: string;
  label: string;
  term: string;
  text: string;
  qualifier?: string;
  source_note?: string;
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

export type ObligationPoint = {
  ref: string;
  point: string;
};

export type ChapterIndex = {
  chapter: string;
  title: string;
  articles: string[];
};

export type ArticleIndexRow = {
  article: number;
  chapter: string;
  title: string;
};

export type RelatedAct = {
  celex: string;
  kind: string;
  date: string;
  published?: string;
  title: string;
  basis?: string;
  sha256_en_xhtml?: string;
};

export type Corrigendum = {
  celex: string;
  document_date: string;
  oj: string;
  languages: string[];
  english_impact: boolean;
  english_effect?: string;
  effect_native?: string;
  incorporated_in_consolidated_celex: boolean;
  sha256_en_xhtml?: string;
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
    pinned_text: string;
    pinned_text_language: string;
    pinned_text_kind: string;
    official_url: string;
    sha256: string;
    pin_reason: string;
    english_corrigendum_incorporated_in_pinned_text: boolean;
    amendment_check_note: string;
    amends: string[];
    corrigenda: Corrigendum[];
    implementing_acts: unknown[];
    delegated_acts: unknown[];
    acts_based_on_or_completing: RelatedAct[];
    legislative_proposals: Array<{
      celex: string;
      date: string;
      title: string;
      status: string;
    }>;
  };
  timeline: TimelineEntry[];
  relative_deadlines: RelativeDeadline[];
  scope: { art_1_verbatim: string };
  article_2_definitions: {
    count: number;
    intro: string;
    definitions: Array<{
      number: number;
      term: string;
      text: string;
      qualifier?: string;
      source_note?: string;
    }>;
    verbatim: string;
  };
  chapters: ChapterIndex[];
  articles_index: ArticleIndexRow[];
  core_obligations: Record<
    string,
    {
      chapter: string;
      title: string;
      articles: number[];
      points: ObligationPoint[];
      black_list_art_13_4?: string[];
      grey_list_art_13_5?: string[];
    }
  >;
  final_provisions: {
    art_49_verbatim: string;
    art_50_verbatim: string;
  };
  cross_references: Array<{
    target: string;
    explicit: boolean;
    references: string[];
    note?: string;
  }>;
  verbatim_articles: Record<string, string>;
  counts: Record<string, number>;
  verification_notes: string[];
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
export const CORE = SOURCE.core_obligations;
export const FINAL = SOURCE.final_provisions;
export const VERBATIM_ARTICLES = SOURCE.verbatim_articles;
export const RELATED_ACTS = META.acts_based_on_or_completing;
export const VERIFICATION_DATE = SOURCE.verification_date;

export const DEFINITIONS: DataActDefinition[] = SOURCE.article_2_definitions.definitions.map(
  (d) => ({
    number: String(d.number),
    label: `(${d.number})`,
    term: d.term,
    text: d.text,
    qualifier: d.qualifier,
    source_note: d.source_note,
  }),
);

function extractLetterPoints(
  text: string,
  startMarker: string,
  endMarker: string,
): Array<{ point: string; text: string }> {
  const start = text.indexOf(startMarker);
  const end = text.indexOf(endMarker, start + startMarker.length);
  const slice = text.slice(start, end === -1 ? undefined : end);
  return [...slice.matchAll(/\(([a-g])\)\n([^\n]+(?:\n(?!\([a-g]\)|\d\.)[^\n]+)*)/g)].map((m) => ({
    point: m[1],
    text: m[2].replace(/\n/g, " ").trim(),
  }));
}

const art13 = VERBATIM_ARTICLES.art_13;
export const ART_13_BLACKLIST = extractLetterPoints(
  art13,
  "if its object or effect is to:\n(a)",
  "\n5. A contractual term shall be presumed",
);
export const ART_13_GREYLIST = extractLetterPoints(
  art13,
  "shall be presumed to be unfair for the purposes of paragraph 3 if its object or effect is to:\n(a)",
  "\n6. A contractual term shall be considered",
);

if (TIMELINE.length !== COUNTS.timeline_entries) {
  throw new Error("Data Act timeline count does not match counts.timeline_entries");
}
if (RELATIVE_DEADLINES.length !== COUNTS.relative_deadlines) {
  throw new Error("Data Act relative deadline count does not match counts.relative_deadlines");
}
if (DEFINITIONS.length !== COUNTS.article_2_definitions) {
  throw new Error("Data Act Art. 2 definition count does not match counts.article_2_definitions");
}
if (CHAPTERS.length !== COUNTS.chapters) {
  throw new Error("Data Act chapter count does not match");
}
if (ARTICLES_INDEX.length !== COUNTS.articles) {
  throw new Error("Data Act article index count does not match");
}
if (META.amends.length !== 2) {
  throw new Error("Data Act amends count is not 2");
}
if (ART_13_BLACKLIST.length !== COUNTS.art_13_4_black_list_terms) {
  throw new Error("Data Act Art. 13(4) blacklist count does not match");
}
if (ART_13_GREYLIST.length !== COUNTS.art_13_5_grey_list_terms) {
  throw new Error("Data Act Art. 13(5) greylist count does not match");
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

export function formattedDefinitionText(def: DataActDefinition): string {
  return def.text;
}

export { SITE, DATA_ACT_SLUG };
