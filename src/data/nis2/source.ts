/**
 * Module 7 dataset — Directive (EU) 2022/2555 (NIS 2) and
 * Commission Implementing Regulation (EU) 2024/2690.
 * Single source of truth imported by Astro routes and the /mcp Pages Function.
 * Legal text is copied verbatim from the verified primary-source JSON
 * (consolidation 02022L2555-20221227; implementing act 32024R2690).
 * Do not paraphrase that text here.
 */
import { SITE } from "../site";
import { NIS2_SLUG } from "./meta";
import raw from "./source.json";

export type Origin = string;

export type Nis2Definition = {
  number: string;
  label: string;
  term: string;
  origin: Origin;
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

export type AnnexRow = {
  row: number;
  sectorNumber: number;
  sector: string;
  subsector: string;
  type_of_entity_verbatim: string;
  entity_items_verbatim: string[];
  explicit_nace: {
    classification: string;
    section: string;
    division: string;
    verbatim_phrase: string;
  } | null;
};

export type AnnexEntity = AnnexRow & {
  entityIndex: number;
  entityText: string;
};

export type MinimumMeasure = {
  point: string;
  verbatim: string;
};

export type ReportingStep = {
  step: string;
  deadline: string;
  provision: string;
};

export type IrArticle = {
  article: number;
  title: string;
  verbatim: string;
};

export type IrAnnexSection = {
  heading: string;
  subsections: string[];
};

export type NaceReference = {
  location: string;
  verbatim_phrase: string;
  module_3_crosswalk: {
    nace_rev2_division: string;
    nace_rev2_heading: string;
    nace_rev2_1_divisions_reached_when_inverted: string[];
    nace_rev2_1_codes_reached: string[];
    division_level_statements_in_published_table: string[];
    one_to_one_at_division_level: boolean;
  };
};

export type CrossReference = {
  module: string;
  type: string;
  references: string[];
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
    pinned_text_label: string;
    pinned_consolidation_eli: string;
    pinned_consolidation_cellar_uri: string;
    pinned_text_cellar_xhtml: string;
    official_url: string;
    pin_reason: string;
    sha256: Record<string, string>;
    consolidations: Array<{
      cellar_uri: string;
      id: string;
      consolidation_version: string;
      languages: string[];
      incorporates: string[];
    }>;
    amending_acts: unknown[];
    unconsolidated_amending_acts: unknown[];
    amendment_check_note: string;
    corrigenda: Array<{
      celex: string;
      date: string;
      languages: string[];
      english_impact: boolean;
    }>;
    implementing_regulation: {
      celex: string;
      title: string;
      document_date: string;
      oj_reference: string;
      publication_date: string;
      entry_into_force: string;
      application_date_note: string;
      eli: string;
      official_url: string;
      legal_basis: string;
      pinned_text: string;
      consolidation: string;
      repeals: string;
      scope_verbatim: string;
      corrigenda: Array<{
        celex: string;
        date: string;
        languages: string[];
        english_impact: boolean;
      }>;
      amending_acts: unknown[];
      annex_sections: IrAnnexSection[];
    };
    other_acts_based_on_32022L2555: Array<{
      celex: string;
      type: string;
      title?: string;
      date?: string;
    }>;
    delegated_acts_based_on_32022L2555: unknown[];
    legislative_proposals: Array<{
      celex: string;
      date: string;
      status: string;
    }>;
    repeals: string;
    cellar_deadlines: {
      directive_date_transposition: string[];
      resource_legal_date_deadline: string[];
    };
  };
  timeline: TimelineEntry[];
  relative_deadlines: RelativeDeadline[];
  scope: {
    art_1_verbatim: string;
    art_2_verbatim: string;
    art_3_verbatim: string;
    size_threshold: {
      rule: string;
      recommendation_2003_361_annex_art_2_1: string;
      recommendation_2003_361_annex_art_2_2: string;
      art_3_4_of_annex_disapplied: string;
      source: string;
    };
    essential_entities_art_3_1: string[];
    important_entities_art_3_2: string;
  };
  annex_I: {
    title: string;
    sectors: Array<{
      number: number;
      sector: string;
      rows: Array<{
        row: number;
        subsector: string;
        type_of_entity_verbatim: string;
        entity_items_verbatim: string[];
        explicit_nace: AnnexRow["explicit_nace"];
      }>;
    }>;
    verbatim: string;
  };
  annex_II: {
    title: string;
    sectors: Array<{
      number: number;
      sector: string;
      rows: Array<{
        row: number;
        subsector: string;
        type_of_entity_verbatim: string;
        entity_items_verbatim: string[];
        explicit_nace: AnnexRow["explicit_nace"];
      }>;
    }>;
    verbatim: string;
  };
  nace_references: NaceReference[];
  article_6_definitions: {
    count: number;
    intro: string;
    definitions: Array<{
      point: number;
      term: string;
      verbatim: string;
    }>;
    verbatim: string;
  };
  article_21: {
    title: string;
    verbatim: string;
    minimum_measures: MinimumMeasure[];
  };
  article_23: {
    title: string;
    verbatim: string;
    reporting_steps: ReportingStep[];
    significant_incident_criteria_art_23_3: string;
  };
  article_34: {
    title: string;
    verbatim: string;
    essential_entities_cap: {
      provision: string;
      amount: string;
      turnover: string;
      rule: string;
    };
    important_entities_cap: {
      provision: string;
      amount: string;
      turnover: string;
      rule: string;
    };
  };
  implementing_regulation_2024_2690: {
    articles: IrArticle[];
    significant_incident_provisions: IrArticle[];
    annex_verbatim: string;
    annex_sections: IrAnnexSection[];
  };
  cross_references: CrossReference[];
  chapters: Array<{ chapter: string; title: string; articles: number[] }>;
  articles_index: Array<{ article: number; chapter: string; title: string }>;
  annexes_index: Array<{ annex: string; title: string }>;
  counts: {
    nis2_articles: number;
    nis2_chapters: number;
    nis2_annexes: number;
    article_6_definitions: number;
    annex_I_sectors: number;
    annex_I_table_rows: number;
    annex_I_subsectors: number;
    annex_I_entity_entries: number;
    annex_II_sectors: number;
    annex_II_table_rows: number;
    annex_II_subsectors: number;
    annex_II_entity_entries: number;
    article_21_minimum_measures: number;
    timeline_entries: number;
    relative_deadlines: number;
    corrigenda_to_32022L2555: number;
    corrigenda_to_32022L2555_with_english: number;
    corrigenda_to_32024R2690: number;
    corrigenda_to_32024R2690_with_english: number;
    amending_acts_to_32022L2555: number;
    amending_acts_to_32024R2690: number;
    consolidation_works_32022L2555: number;
    implementing_regulation_articles: number;
    implementing_regulation_annexes: number;
    implementing_regulation_annex_top_level_sections: number;
    implementing_regulation_annex_subsections: number;
    explicit_nace_rev2_references: number;
    legislative_proposals_proposing_to_amend_32022L2555: number;
    sparql_checks: number;
  };
  verification_notes: string[];
};

export const SOURCE = raw as SourceFile;
export const META = SOURCE.metadata;
export const COUNTS = SOURCE.counts;
export const TIMELINE: TimelineEntry[] = SOURCE.timeline;
export const RELATIVE_DEADLINES: RelativeDeadline[] = SOURCE.relative_deadlines;
export const SCOPE = SOURCE.scope;
export const NACE_REFERENCES: NaceReference[] = SOURCE.nace_references;
export const CROSS_REFERENCES: CrossReference[] = SOURCE.cross_references;
export const ARTICLE_21 = SOURCE.article_21;
export const ARTICLE_23 = SOURCE.article_23;
export const ARTICLE_34 = SOURCE.article_34;
export const IMPLEMENTING = SOURCE.implementing_regulation_2024_2690;
export const IR_META = META.implementing_regulation;
export const CHAPTERS = SOURCE.chapters;
export const ARTICLES_INDEX = SOURCE.articles_index;
export const ANNEXES_INDEX = SOURCE.annexes_index;

export const DEFINITIONS: Nis2Definition[] =
  SOURCE.article_6_definitions.definitions.map((d) => ({
    number: String(d.point),
    label: `(${d.point})`,
    term: d.term,
    origin: "pinned",
    text: d.verbatim,
  }));

function flattenAnnex(
  annex: SourceFile["annex_I"] | SourceFile["annex_II"],
): AnnexRow[] {
  return annex.sectors.flatMap((sector) =>
    sector.rows.map((row) => ({
      row: row.row,
      sectorNumber: sector.number,
      sector: sector.sector,
      subsector: row.subsector,
      type_of_entity_verbatim: row.type_of_entity_verbatim,
      entity_items_verbatim: row.entity_items_verbatim,
      explicit_nace: row.explicit_nace,
    })),
  );
}

function flattenEntities(rows: AnnexRow[]): AnnexEntity[] {
  return rows.flatMap((row) =>
    row.entity_items_verbatim.map((entityText, entityIndex) => ({
      ...row,
      entityIndex,
      entityText,
    })),
  );
}

export const ANNEX_I_ROWS: AnnexRow[] = flattenAnnex(SOURCE.annex_I);
export const ANNEX_I_ENTITIES: AnnexEntity[] = flattenEntities(ANNEX_I_ROWS);
export const ANNEX_II_ROWS: AnnexRow[] = flattenAnnex(SOURCE.annex_II);
export const ANNEX_II_ENTITIES: AnnexEntity[] = flattenEntities(ANNEX_II_ROWS);

export const ANNEX_I_VERBATIM = SOURCE.annex_I.verbatim;
export const ANNEX_II_VERBATIM = SOURCE.annex_II.verbatim;
export const ANNEX_I_TITLE = SOURCE.annex_I.title;
export const ANNEX_II_TITLE = SOURCE.annex_II.title;
export const DEFINITIONS_INTRO = SOURCE.article_6_definitions.intro;

function irAnnexSubsectionCount(sections: IrAnnexSection[]): number {
  return sections.reduce((n, s) => n + s.subsections.length, 0);
}

if (TIMELINE.length !== COUNTS.timeline_entries) {
  throw new Error("NIS2 timeline count does not match counts.timeline_entries");
}
if (RELATIVE_DEADLINES.length !== COUNTS.relative_deadlines) {
  throw new Error("NIS2 relative deadline count does not match counts.relative_deadlines");
}
if (DEFINITIONS.length !== COUNTS.article_6_definitions) {
  throw new Error("NIS2 definition count does not match counts.article_6_definitions");
}
if (SOURCE.annex_I.sectors.length !== COUNTS.annex_I_sectors) {
  throw new Error("NIS2 Annex I sector count does not match counts.annex_I_sectors");
}
if (ANNEX_I_ROWS.length !== COUNTS.annex_I_table_rows) {
  throw new Error("NIS2 Annex I row count does not match counts.annex_I_table_rows");
}
if (ANNEX_I_ENTITIES.length !== COUNTS.annex_I_entity_entries) {
  throw new Error("NIS2 Annex I entity count does not match counts.annex_I_entity_entries");
}
if (SOURCE.annex_II.sectors.length !== COUNTS.annex_II_sectors) {
  throw new Error("NIS2 Annex II sector count does not match counts.annex_II_sectors");
}
if (ANNEX_II_ROWS.length !== COUNTS.annex_II_table_rows) {
  throw new Error("NIS2 Annex II row count does not match counts.annex_II_table_rows");
}
if (ANNEX_II_ENTITIES.length !== COUNTS.annex_II_entity_entries) {
  throw new Error("NIS2 Annex II entity count does not match counts.annex_II_entity_entries");
}
if (ARTICLE_21.minimum_measures.length !== COUNTS.article_21_minimum_measures) {
  throw new Error("NIS2 Art. 21 measures count does not match counts.article_21_minimum_measures");
}
if (NACE_REFERENCES.length !== COUNTS.explicit_nace_rev2_references) {
  throw new Error("NIS2 NACE reference count does not match counts.explicit_nace_rev2_references");
}
if (IMPLEMENTING.articles.length !== COUNTS.implementing_regulation_articles) {
  throw new Error("NIS2 IR article count does not match counts.implementing_regulation_articles");
}
if (IMPLEMENTING.annex_sections.length !== COUNTS.implementing_regulation_annex_top_level_sections) {
  throw new Error("NIS2 IR annex section count does not match");
}
if (irAnnexSubsectionCount(IMPLEMENTING.annex_sections) !== COUNTS.implementing_regulation_annex_subsections) {
  throw new Error("NIS2 IR annex subsection count does not match");
}
if (META.amending_acts.length !== COUNTS.amending_acts_to_32022L2555) {
  throw new Error("NIS2 amending-act count does not match pin");
}
if (IR_META.amending_acts.length !== COUNTS.amending_acts_to_32024R2690) {
  throw new Error("NIS2 IR amending-act count does not match pin");
}

export function naceCrosswalkForDivision(division: string): NaceReference | undefined {
  return NACE_REFERENCES.find((n) => n.module_3_crosswalk.nace_rev2_division === division);
}

export function naceCell(row: AnnexRow): string {
  if (!row.explicit_nace) return "—";
  const xref = naceCrosswalkForDivision(row.explicit_nace.division);
  const reached = xref
    ? xref.module_3_crosswalk.nace_rev2_1_divisions_reached_when_inverted.join(", ")
    : row.explicit_nace.division;
  return `${row.explicit_nace.verbatim_phrase} → NACE Rev. 2.1 divisions ${reached} (/modules/eu-nace-rev-2-1-hs-cn)`;
}

export type CanonicalUrls = {
  html: string;
  md: string;
  json: string;
  canonical: string;
};

export function definitionAnchor(number: string): string {
  return `art-6-${number}`;
}

export function definitionSlug(term: string): string {
  return term
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function definitionAliases(def: Nis2Definition): string[] {
  const aliases: string[] = [];
  if (def.number === "1") aliases.push("NIS", "network and information systems");
  if (def.number === "5") aliases.push("near-miss", "near miss");
  if (def.number === "6") aliases.push("incidents");
  if (def.number === "7") aliases.push("large scale cybersecurity incident");
  if (def.number === "18") aliases.push("IXP", "IXP provider");
  if (def.number === "19") aliases.push("DNS");
  if (def.number === "20") aliases.push("DNS provider", "DNS service providers");
  if (def.number === "21") aliases.push("TLD", "TLD registry", "TLD name registry");
  if (def.number === "22") aliases.push("registrar", "domain name registration");
  if (def.number === "28") aliases.push("marketplace", "online market place");
  if (def.number === "29") aliases.push("search engine");
  if (def.number === "30") aliases.push("cloud", "cloud computing");
  if (def.number === "31") aliases.push("data centre", "data center", "data centre service");
  if (def.number === "32") aliases.push("CDN", "content delivery network");
  if (def.number === "33") aliases.push("social network", "social media", "social networking");
  if (def.number === "36") aliases.push("PECN", "public electronic communications networks");
  if (def.number === "37") aliases.push("ECS", "electronic communications services");
  if (def.number === "39") aliases.push("MSP");
  if (def.number === "40") aliases.push("MSSP");
  if (def.number === "41") aliases.push("research organization", "research organisations");
  return aliases;
}

export function definitionsSitePath(): string {
  return `/modules/${NIS2_SLUG}/definitions`;
}

export function definitionUrls(def: Nis2Definition): CanonicalUrls & { fragment: string } {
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

export function findDefinition(query: string): Nis2Definition | undefined {
  const rawQuery = query.trim();
  if (!rawQuery) return undefined;
  const lower = rawQuery.toLowerCase();
  const compact = lower.replace(/\s+/g, "");
  const stripped = rawQuery
    .trim()
    .replace(/^art(?:icle)?\s*6[.\s:-]*/i, "")
    .replace(/^point\s*/i, "")
    .replace(/[()]/g, "")
    .trim();
  if (/^\d{1,2}$/.test(stripped)) {
    const byNumber = DEFINITIONS.find((d) => d.number === stripped);
    if (byNumber) return byNumber;
  }

  const slug = definitionSlug(rawQuery);
  return DEFINITIONS.find((d) => {
    if (d.term.toLowerCase() === lower) return true;
    if (definitionSlug(d.term) === slug) return true;
    if (d.label.toLowerCase() === lower || d.label.toLowerCase() === `(${lower})`) return true;
    if (d.number === stripped) return true;
    return definitionAliases(d).some((alias) => {
      const a = alias.toLowerCase();
      return a === lower || a === compact || definitionSlug(alias) === slug;
    });
  });
}

export function formattedDefinitionText(def: Nis2Definition): string {
  return def.text;
}
