/**
 * Module 6 dataset — Regulation (EU) 2023/1542 (EU Battery Regulation).
 * Single source of truth imported by Astro routes and the /mcp Pages Function.
 * Legal text is copied verbatim from the verified primary-source JSON
 * (consolidation 02023R1542-20261111, amending acts M1–M4 in the pin;
 * 32026R2810 and 32026R2835 unconsolidated).
 * Do not paraphrase that text here.
 */
import { SITE } from "../site";
import { BATTERY_SLUG } from "./meta";
import raw from "./source.json";

export type Origin = string;

export type BatteryDefinition = {
  number: string;
  label: string;
  term: string;
  phrases: string[];
  origin: Origin;
  text: string;
};

export type TimelineEntry = {
  date: string;
  source: string;
  event: string;
  scope: string;
  origin: Origin;
  kind: string;
};

export type RelativeDeadline = {
  provision: string;
  rule: string;
};

export type Art32Group = {
  point: string;
  source: string;
  terms: string[];
};

export type AnnexIEntry = {
  entry: string;
  substance: string;
  limit: string;
  scope: string;
  date: string;
  derogations: string[];
};

export type RecycledContentTarget = {
  phase: string;
  provision: string;
  from: string;
  cobalt: string;
  lead: string;
  lithium: string;
  nickel: string;
  scope: string;
};

export type CollectionTarget = {
  provision: string;
  waste_stream: string;
  target: string;
  by: string;
};

export type RecyclingEfficiencyTarget = {
  phase: string;
  by: string;
  chemistry: string;
  target: string;
};

export type MaterialRecoveryTarget = {
  phase: string;
  by: string;
  material: string;
  target: string;
};

export type AnnexXiiiPoint = {
  point: number | string;
  heading: string;
  access: string;
  items: string[];
  item_count: number;
  text: string;
  sub_items_of_c?: number;
};

export type AnnexXiiiItem = {
  point: number | string;
  letter: string;
  heading: string;
  access: string;
  text: string;
};

export type LegalArticle = {
  article: string;
  title: string;
  verbatim: string;
};

export type LetteredItem = {
  letter: string;
  text: string;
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
    pinned_consolidation: string;
    pinned_consolidation_label: string;
    pinned_consolidation_eli: string;
    pinned_consolidation_cellar_uri: string;
    pinned_text_cellar_xhtml: string;
    official_url: string;
    sha256: Record<string, string>;
    latest_amendment: {
      celex: string;
      document_date: string;
      entry_into_force: string;
      consolidation_date: string;
    };
    consolidations: Array<{
      celex: string;
      date: string;
      layer: string;
      work_version: string;
      english: boolean;
      incorporates: string[];
      header_version_label?: string;
      cellar_uri?: string;
      note?: string;
    }>;
    amending_acts: Array<{
      marker: string;
      celex: string;
      type: string;
      title: string;
      document_date: string;
      oj: string;
      entry_into_force: string;
      amending_provision: string;
      amended_provisions: string[];
      effect: string;
      consolidated_in: string[];
      unconsolidated: boolean;
      url: string;
      corrigenda: unknown[];
    }>;
    unconsolidated_amending_acts: unknown[];
    corrigenda: Array<{
      celex: string;
      document_date?: string;
      oj?: string;
      languages?: string[];
      english_expression?: boolean;
      affects_english_text?: boolean;
      consolidation_marker?: string;
      english_effect?: string;
    }>;
    corrigendum_to_amending_act_affecting_battery_text: string;
    delegated_and_implementing_acts: Array<{
      celex: string;
      type: string;
      title: string;
      legal_basis: string;
      document_date: string;
      oj: string;
      entry_into_force: string;
      amends_base_text: boolean;
      note?: string;
    }>;
    guidance_and_reports_based_on: unknown[];
    legislative_proposals_proposing_to_amend: unknown[];
    cellar_urls_http_200: Record<string, string>;
    eurlex_web_status: string;
  };
  timeline: TimelineEntry[];
  relative_deadlines: RelativeDeadline[];
  scope_and_categories: {
    art_1_verbatim: string;
    art_2_verbatim: string;
    categories: Array<{
      category: string;
      definition: string;
      thresholds: string;
      subcategory?: string;
    }>;
    capacity_threshold_note: string;
    exemptions: { art_1_5: string; art_1_6: string };
    multi_category_rule: string;
  };
  article_3_definitions: {
    count_art_3_1: number;
    art_3_1: Array<{ number: number; term: string; text: string }>;
    art_3_2_verbatim: string;
    art_3_2_groups: Art32Group[];
  };
  quantitative: {
    annex_I_substance_restrictions: {
      status: string;
      verbatim: string;
      entries: AnnexIEntry[];
      art_6_verbatim: string;
      original_annex_I_note: string;
    };
    article_8_recycled_content: {
      verbatim: string;
      scope: string;
      documentation: {
        provision: string;
        start: string;
        start_LMT: string;
        commission_delegated_act_deadline: string;
      };
      targets: RecycledContentTarget[];
      exemption: string;
    };
    articles_59_60_collection_targets: {
      art_59_verbatim: string;
      art_60_verbatim: string;
      targets: CollectionTarget[];
      calculation: string;
      member_state_obligation: string;
      other_categories: string;
    };
    annex_XII_recycling: {
      verbatim: string;
      part_B: RecyclingEfficiencyTarget[];
      part_C: MaterialRecoveryTarget[];
      art_70_verbatim: string;
      art_71_verbatim: string;
    };
  };
  battery_passport: {
    art_77_verbatim: string;
    art_78_verbatim: string;
    application: string;
    access_tiers: Array<{ tier: string; art_77_2: string; annex_XIII: string }>;
    annex_XIII: {
      verbatim: string;
      points: AnnexXiiiPoint[];
      item_count_total: number;
    };
    qr_link: string;
    amendment: string;
  };
  conformity_assessment_ce_marking: {
    articles: {
      art_17: { title: string; verbatim: string };
      art_18: { title: string; verbatim: string };
      art_19: { title: string; verbatim: string };
      art_20: { title: string; verbatim: string };
    };
    application: string;
    annex_VIII: {
      title: string;
      parts: Array<{ part: string; module: string; use: string }>;
      verbatim: string;
    };
    annex_IX_title: string;
  };
  economic_operators_chapter_VI: {
    chapter: string;
    application: string;
    articles: LegalArticle[];
  };
  due_diligence_chapter_VII: {
    deferral: string;
    articles: LegalArticle[];
    annex_X_verbatim: string;
  };
  article_95_verbatim: string;
  article_96_verbatim: string;
  article_11_verbatim: string;
  cross_references: Array<{
    module: string;
    type: string;
    references: string[];
  }>;
  counts: {
    articles: number;
    annexes: number;
    article_3_1_definitions: number;
    article_3_2_cross_referenced_groups: number;
    timeline_entries: number;
    relative_deadlines: number;
    annex_I_substance_entries: number;
    article_8_target_values: number;
    article_8_target_rows: number;
    article_59_60_collection_targets: number;
    annex_XII_part_B_targets: number;
    annex_XII_part_C_targets: number;
    annex_XIII_items: number;
    annex_XIII_points: number;
    consolidations: number;
    amending_acts: number;
    unconsolidated_amending_acts: number;
    corrigenda_to_base_act: number;
    corrigenda_to_base_act_with_english_expression: number;
    delegated_and_implementing_acts: number;
    legislative_proposals: number;
  };
  verification_notes: string[];
  check_sources: {
    endpoint: string;
    method_note: string;
    queries: Record<string, string>;
    known_instability: string;
    pins: Record<string, unknown>;
  };
};

export const SOURCE = raw as SourceFile;
export const META = SOURCE.metadata;
export const COUNTS = SOURCE.counts;
export const TIMELINE: TimelineEntry[] = SOURCE.timeline;
export const RELATIVE_DEADLINES: RelativeDeadline[] = SOURCE.relative_deadlines;
export const SCOPE = SOURCE.scope_and_categories;
export const ART_3_2_GROUPS: Art32Group[] = SOURCE.article_3_definitions.art_3_2_groups;
export const ART_3_2_VERBATIM = SOURCE.article_3_definitions.art_3_2_verbatim;
export const ANNEX_I = SOURCE.quantitative.annex_I_substance_restrictions;
export const ARTICLE_8 = SOURCE.quantitative.article_8_recycled_content;
export const COLLECTION = SOURCE.quantitative.articles_59_60_collection_targets;
export const ANNEX_XII = SOURCE.quantitative.annex_XII_recycling;
export const PASSPORT = SOURCE.battery_passport;
export const CONFORMITY = SOURCE.conformity_assessment_ce_marking;
export const CHAPTER_VI = SOURCE.economic_operators_chapter_VI;
export const DUE_DILIGENCE = SOURCE.due_diligence_chapter_VII;
export const CROSS_REFERENCES = SOURCE.cross_references;

function quotedPhrases(rawTerm: string): string[] {
  const phrases: string[] = [];
  const re = /[‘']([^‘']+)[’']/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(rawTerm))) phrases.push(m[1]);
  if (phrases.length) return phrases;
  const stripped = rawTerm.replace(/[‘'’]/g, "").trim();
  return stripped ? [stripped] : [rawTerm];
}

export const DEFINITIONS: BatteryDefinition[] = SOURCE.article_3_definitions.art_3_1.map((d) => {
  const phrases = quotedPhrases(d.term);
  return {
    number: String(d.number),
    label: `(${d.number})`,
    term: phrases.join(" or "),
    phrases,
    origin: META.pinned_consolidation,
    text: d.text,
  };
});

export function article48(): LegalArticle | undefined {
  return DUE_DILIGENCE.articles.find((a) => /Article 48/.test(a.article));
}

export function extractLetteredItems(text: string, letters: string[]): LetteredItem[] {
  const items: LetteredItem[] = [];
  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i];
    const needle = `(${letter})`;
    const idx = text.indexOf(needle);
    if (idx === -1) continue;
    const start = idx + needle.length;
    let end = text.length;
    if (i + 1 < letters.length) {
      const next = text.indexOf(`(${letters[i + 1]})`, start);
      if (next !== -1) end = next;
    }
    items.push({
      letter,
      text: text.slice(start, end).replace(/^\s+/, "").replace(/[;\s]+$/g, "").trim(),
    });
  }
  return items;
}

export const ANNEX_XIII_ITEMS: AnnexXiiiItem[] = PASSPORT.annex_XIII.points.flatMap((p) => {
  if (Number(p.point) === 3) {
    return [
      {
        point: p.point,
        letter: "",
        heading: p.heading,
        access: p.access,
        text: "results of test reports proving compliance with the requirements laid down in this Regulation or any delegated or implementing act adopted pursuant to this Regulation",
      },
    ];
  }
  return extractLetteredItems(p.text, p.items).map((it) => ({
    point: p.point,
    letter: it.letter,
    heading: p.heading,
    access: p.access,
    text: it.text,
  }));
});

const ARTICLE_8_TARGET_VALUES = ARTICLE_8.targets.flatMap((row) => [
  row.cobalt,
  row.lead,
  row.lithium,
  row.nickel,
]);

if (TIMELINE.length !== COUNTS.timeline_entries) {
  throw new Error("Battery timeline count does not match counts.timeline_entries");
}
if (DEFINITIONS.length !== COUNTS.article_3_1_definitions) {
  throw new Error("Battery Art. 3(1) definition count does not match counts.article_3_1_definitions");
}
if (ART_3_2_GROUPS.length !== COUNTS.article_3_2_cross_referenced_groups) {
  throw new Error("Battery Art. 3(2) group count does not match counts.article_3_2_cross_referenced_groups");
}
if (ANNEX_I.entries.length !== COUNTS.annex_I_substance_entries) {
  throw new Error("Battery Annex I substance count does not match counts.annex_I_substance_entries");
}
if (ARTICLE_8.targets.length !== COUNTS.article_8_target_rows) {
  throw new Error("Battery Art. 8 target row count does not match counts.article_8_target_rows");
}
if (ARTICLE_8_TARGET_VALUES.length !== COUNTS.article_8_target_values) {
  throw new Error("Battery Art. 8 target value count does not match counts.article_8_target_values");
}
if (COLLECTION.targets.length !== COUNTS.article_59_60_collection_targets) {
  throw new Error("Battery collection target count does not match counts.article_59_60_collection_targets");
}
if (ANNEX_XII.part_B.length !== COUNTS.annex_XII_part_B_targets) {
  throw new Error("Battery Annex XII Part B count does not match counts.annex_XII_part_B_targets");
}
if (ANNEX_XII.part_C.length !== COUNTS.annex_XII_part_C_targets) {
  throw new Error("Battery Annex XII Part C count does not match counts.annex_XII_part_C_targets");
}
if (ANNEX_XIII_ITEMS.length !== COUNTS.annex_XIII_items) {
  throw new Error("Battery Annex XIII item count does not match counts.annex_XIII_items");
}
if (PASSPORT.annex_XIII.points.length !== COUNTS.annex_XIII_points) {
  throw new Error("Battery Annex XIII point count does not match counts.annex_XIII_points");
}
if (META.amending_acts.length !== COUNTS.amending_acts) {
  throw new Error("Battery amending act count does not match counts.amending_acts");
}
if (META.unconsolidated_amending_acts.length !== COUNTS.unconsolidated_amending_acts) {
  throw new Error("Battery unconsolidated amending act count does not match counts.unconsolidated_amending_acts");
}
if (RELATIVE_DEADLINES.length !== COUNTS.relative_deadlines) {
  throw new Error("Battery relative deadline count does not match counts.relative_deadlines");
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
    .replace(/['’‘]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function definitionAliases(def: BatteryDefinition): string[] {
  const aliases: string[] = [...def.phrases];
  if (def.number === "11") aliases.push("LMT", "LMT battery", "light means of transport");
  if (def.number === "12") aliases.push("SLI", "SLI battery", "starting lighting and ignition");
  if (def.number === "14") aliases.push("EV battery", "EV", "electric vehicle");
  if (def.number === "15") aliases.push("BESS", "stationary storage");
  if (def.number === "24") aliases.push("QR", "QR-code");
  if (def.number === "25") aliases.push("BMS");
  if (def.number === "36") aliases.push("CE mark");
  if (def.number === "42") aliases.push("due diligence");
  if (def.number === "50") aliases.push("waste batteries");
  if (def.number === "66") aliases.push("unique ID");
  return aliases;
}

export function definitionsSitePath(): string {
  return `/modules/${BATTERY_SLUG}/definitions`;
}

export function definitionUrls(def: BatteryDefinition): CanonicalUrls & { fragment: string } {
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
    .replace(/[‘'’]/g, "")
    .replace(/^article\s*/, "")
    .replace(/^art\.?\s*/, "")
    .replace(/^3[.\s-]*/, "")
    .replace(/^point\s*/, "")
    .replace(/[()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function findDefinition(query: string): BatteryDefinition | undefined {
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
    if (d.phrases.some((p) => p.toLowerCase() === lower || definitionSlug(p) === slug)) return true;
    if (d.label.toLowerCase() === lower || d.label.toLowerCase() === `(${lower})`) return true;
    if (d.number === key) return true;
    return definitionAliases(d).some((alias) => {
      const a = alias.toLowerCase();
      return a === lower || a === compact || definitionSlug(alias) === slug;
    });
  });
}

export function formattedDefinitionText(def: BatteryDefinition): string {
  return def.text;
}
