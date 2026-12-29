/**
 * Module 9 dataset — Directive 2011/65/EU (RoHS) and Regulation (EU) 2025/40 (PPWR).
 * Imported by Astro page generation only. The /mcp Worker must not import this
 * file (it would inline ~758 KiB of source JSON). MCP uses lookup.ts + slim.ts
 * and env.ASSETS.fetch for section/definition payloads.
 */
import { SITE } from "../site";
import {
  definitionAnchor as lookupAnchor,
  definitionSlug as lookupSlug,
  definitionUrls as lookupUrls,
  type CanonicalUrls,
  type RohsPpwrInstrument,
} from "./lookup";
import raw from "./source.json";

export type RohsPpwrDefinition = {
  instrument: RohsPpwrInstrument;
  number: string;
  label: string;
  term: string;
  text: string;
};

type SourceFile = {
  metadata: { verification_date: string; verified_by: string };
  part_A_rohs: {
    source: {
      base_celex: string;
      title: string;
      document_date: string;
      oj_reference: string;
      entry_into_force: string;
      eli: string;
      pinned_text: string;
      pinned_text_label: string;
      sha256_pinned_en_xhtml: string;
      pin_reason: string;
      future_consolidation: {
        celex: string;
        label: string;
        consolidation_date: string;
        sha256_en_xhtml: string;
        incorporates: string[];
        status: string;
      };
      consolidating_note?: string;
      delegated_amending_directives_2024_2026: Array<{
        celex: string;
        marker: string;
        title: string;
        oj: string;
        entry_into_force: string;
        applies_from: string;
        annex_effect: string;
        consolidated_in_pin: boolean;
      }>;
      unconsolidated_amending_acts_relative_to_pin: Array<{
        celex: string;
        marker: string;
        title: string;
        oj: string;
        applies_from: string;
        effect: string;
        incorporated_in: string;
      }>;
      corrigenda_base_act: Array<{ celex: string; english: boolean; oj?: string; note?: string }>;
      consolidation_corrected_by_list: string[];
      legislative_proposals_listed_only: string[];
      amending_acts_count: number;
      amending_acts_incorporated_in_pin: string;
      no_2026_delegated_amending_directive: boolean;
    };
    timeline: Array<{ date: string; event: string; source: string }>;
    scope_article_2: { number: string; title: string; text: string };
    article_4: { number: string; title: string; text: string };
    article_5: { number: string; title: string; text: string };
    article_3_definitions: Array<{ number: number; term: string; text: string }>;
    annex_I: { verbatim: string; categories: number };
    annex_II: { substances_verbatim: string[]; verbatim: string; notes_in_annex: string };
    annex_III: {
      entries: Array<{
        entry: string;
        status_as_of_2026_12_27: string;
        dates_found: string[];
        text: string;
        scope_and_dates: string;
      }>;
      counts: Record<string, number>;
      classification_rule: string;
    };
    annex_IV: {
      entries: Array<{
        entry: string;
        status_as_of_2026_12_27: string;
        dates_found: string[];
        text: string;
      }>;
      counts: Record<string, number>;
      note: string;
    };
    articles_index: Array<{ article: string; title: string }>;
    annexes_index: Array<{ annex: string; title: string }>;
  };
  part_B_ppwr: {
    source: {
      base_celex: string;
      title: string;
      document_date: string;
      oj_reference: string;
      publication_date: string;
      entry_into_force: string;
      general_application: string;
      article_67_5_application: string;
      eli: string;
      pinned_text: string;
      pinned_text_kind: string;
      sha256_pinned_en_xhtml: string;
      pin_reason: string;
      english_consolidation_available: boolean;
      amending_acts: unknown[];
      amending_acts_count: number;
      corrigenda: Array<{ celex: string; languages?: string[] }>;
      english_corrigenda_count: number;
      delegated_and_related_acts: Array<{
        celex: string;
        title: string;
        oj_publication?: string;
        publication?: string;
        entry_into_force?: string;
        effect?: string;
        binding?: boolean;
        note?: string;
      }>;
      suspending_act: {
        celex: string;
        title: string;
        oj: string;
        entry_into_force: string;
        cellar_uri: string;
        sha256_en_xhtml: string;
        amends_ppwr: boolean;
        effect: string;
      };
      legislative_proposals_listed_only: string[];
      proposal_note?: string;
    };
    timeline: Array<{ date: string; event: string; source: string }>;
    structure: Array<{ chapter?: string; section?: string; title: string; within?: string }>;
    article_3_definitions: Array<{ number: number; term: string; text: string }>;
    article_3_closing_text: string;
    quantitative: Record<string, { id?: string; number?: string; title?: string; text: string }>;
    articles_index: Array<{ article: string; title: string }>;
    annexes_index: Array<{ annex: string; title: string }>;
  };
  cross_references: {
    rohs_to_reach: Array<{ provision: string; note: string }>;
    rohs_to_battery_regulation: { explicit_reference_found: boolean; note: string };
    ppwr_to_reach: Array<{ provision: string; note: string }>;
    ppwr_to_espr: Array<{ provision: string; note: string }>;
  };
  counts: Record<string, number | Record<string, number>>;
};

const SOURCE = raw as SourceFile;
export { SOURCE };

export const META_ROHS = SOURCE.part_A_rohs.source;
export const META_PPWR = SOURCE.part_B_ppwr.source;
export const COUNTS = SOURCE.counts;
export const CROSS_REFERENCES = SOURCE.cross_references;
export const ROHS_TIMELINE = SOURCE.part_A_rohs.timeline;
export const PPWR_TIMELINE = SOURCE.part_B_ppwr.timeline;
export const ANNEX_I = SOURCE.part_A_rohs.annex_I;
export const ANNEX_II = SOURCE.part_A_rohs.annex_II;
export const ANNEX_III = SOURCE.part_A_rohs.annex_III;
export const ANNEX_IV = SOURCE.part_A_rohs.annex_IV;
export const PPWR_QUANTITATIVE = SOURCE.part_B_ppwr.quantitative;
export const PPWR_STRUCTURE = SOURCE.part_B_ppwr.structure;
export const VERIFICATION_DATE = SOURCE.metadata.verification_date;

export const ANNEX_I_CATEGORIES = [
  "Large household appliances.",
  "Small household appliances.",
  "IT and telecommunications equipment.",
  "Consumer equipment.",
  "Lighting equipment.",
  "Electrical and electronic tools.",
  "Toys, leisure and sports equipment.",
  "Medical devices.",
  "Monitoring and control instruments including industrial monitoring and control instruments.",
  "Automatic dispensers.",
  "Other EEE not covered by any of the categories above.",
] as const;

export const ROHS_DEFINITIONS: RohsPpwrDefinition[] = SOURCE.part_A_rohs.article_3_definitions.map(
  (d) => ({
    instrument: "rohs" as const,
    number: String(d.number),
    label: `(${d.number})`,
    term: d.term,
    text: d.text,
  }),
);

export const PPWR_DEFINITIONS: RohsPpwrDefinition[] = SOURCE.part_B_ppwr.article_3_definitions.map(
  (d) => ({
    instrument: "ppwr" as const,
    number: String(d.number),
    label: `(${d.number})`,
    term: d.term,
    text: d.text,
  }),
);

if (ROHS_DEFINITIONS.length !== 28) {
  throw new Error("RoHS Art. 3 definition count is not 28");
}
if (PPWR_DEFINITIONS.length !== 71) {
  throw new Error("PPWR Art. 3 definition count is not 71");
}
if (ANNEX_I_CATEGORIES.length !== 11) {
  throw new Error("RoHS Annex I category count is not 11");
}
if (ANNEX_II.substances_verbatim.length !== 10) {
  throw new Error("RoHS Annex II substance count is not 10");
}
if (ANNEX_III.entries.length !== 122) {
  throw new Error("RoHS Annex III row count is not 122");
}
if (ANNEX_IV.entries.length !== 54) {
  throw new Error("RoHS Annex IV numbered entry count is not 54");
}
if (ROHS_TIMELINE.length !== 22) {
  throw new Error("RoHS timeline count is not 22");
}
if (PPWR_TIMELINE.length !== 39) {
  throw new Error("PPWR timeline count is not 39");
}

export function definitionAnchor(instrument: RohsPpwrInstrument, number: string): string {
  return lookupAnchor(instrument, number);
}

export function definitionSlug(term: string): string {
  return lookupSlug(term);
}

export function definitionUrls(def: {
  instrument: RohsPpwrInstrument;
  number: string;
  section?: string;
}): CanonicalUrls & { fragment: string } {
  return lookupUrls({
    instrument: def.instrument,
    number: def.number,
    section: def.section ?? (def.instrument === "rohs" ? "rohs-definitions" : "ppwr-definitions"),
  });
}

export function formattedDefinitionText(def: RohsPpwrDefinition): string {
  return def.text;
}

export { SITE };
