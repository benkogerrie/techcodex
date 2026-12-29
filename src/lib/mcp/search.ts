import { foodHits, notFood, topics as foodTopics } from "../food/index.js";
import { buildRanker, lawsIn } from "../search-rank.js";
import { mainTerms, mayContainAll, missing, summarise, wordSet } from "../search-match.js";
import { liveModules } from "../../data/catalog";
import {
  AI_ACT_CONSOLIDATION_ID,
  AI_ACT_SLUG,
  aiActSourceRef,
} from "../../data/ai-act/meta";
import {
  ARTICLE_113,
  DEFINITIONS as AI_ACT_DEFINITIONS,
  GPAI_ARTICLES,
  definitionUrls as aiActDefinitionUrls,
  formattedDefinitionText,
} from "../../data/ai-act/source";
import {
  CRA_CONSOLIDATION_ID,
  CRA_SLUG,
  craSourceRef,
} from "../../data/cra/meta";
import {
  ARTICLE_13,
  ARTICLE_14,
  ARTICLE_24,
  DEFINITIONS as CRA_DEFINITIONS,
  definitionUrls as craDefinitionUrls,
  formattedDefinitionText as craFormattedDefinitionText,
} from "../../data/cra/source";
import {
  BATTERY_CONSOLIDATION_ID,
  BATTERY_SLUG,
  batterySourceRef,
} from "../../data/battery/meta";
import {
  DEFINITIONS as BATTERY_DEFINITIONS,
  definitionUrls as batteryDefinitionUrls,
  formattedDefinitionText as batteryFormattedDefinitionText,
} from "../../data/battery/source";
import {
  NIS2_CONSOLIDATION_ID,
  NIS2_SLUG,
  nis2SourceRef,
} from "../../data/nis2/meta";
import {
  DEFINITIONS as NIS2_DEFINITIONS,
  definitionAliases as nis2DefinitionAliases,
  definitionUrls as nis2DefinitionUrls,
  formattedDefinitionText as nis2FormattedDefinitionText,
} from "../../data/nis2/source";
import {
  ESPR_CONSOLIDATION_ID,
  ESPR_SLUG,
  esprSourceRef,
} from "../../data/espr/meta";
import {
  DEFINITION_INDEX as ESPR_DEFINITION_INDEX,
  definitionUrls as esprDefinitionUrls,
} from "../../data/espr/lookup";
import {
  PPWR_CELEX_BASE,
  ROHS_CONSOLIDATION_ID,
  ROHS_PPWR_SLUG,
  ppwrSourceRef,
  rohsSourceRef,
} from "../../data/rohs-ppwr/meta";
import {
  DEFINITION_INDEX as ROHS_PPWR_DEFINITION_INDEX,
  definitionUrls as rohsPpwrDefinitionUrls,
} from "../../data/rohs-ppwr/lookup";
import {
  DATA_ACT_CELEX_BASE,
  DATA_ACT_SLUG,
  dataActSourceRef,
} from "../../data/data-act/meta";
import {
  DEFINITION_INDEX as DATA_ACT_DEFINITION_INDEX,
  definitionUrls as dataActDefinitionUrls,
} from "../../data/data-act/lookup";
import {
  CONSOLIDATION_ID,
  MACHINERY_ANNEX_I,
  MACHINERY_DEFINITIONS,
  definitionUrls,
  machinerySourceRef,
} from "../../data/machinery/deepdive";
import {
  ARTICLE_MODULES,
  articleUrls,
  isArticleModuleSlug,
} from "../articles";
import { MACHINERY_SLUG } from "../../data/machinery/meta";
import { SITE } from "../../data/site";
import type { Block, CatalogItem, ModuleDoc, SectionDoc } from "../types";

export type SearchKind = "module" | "section" | "definition" | "annex" | "item" | "article";

export type SearchHit = {
  kind: SearchKind;
  score: number;
  title: string;
  snippet: string;
  module: { id: string; slug: string; title: string };
  section: { id: string; slug: string; title: string } | null;
  itemId: string | null;
  citation: string | null;
  consolidationId: string | null;
  officialSource: { name: string; url: string; celex?: string } | null;
  html: string;
  md: string;
  json: string;
  /** Main words of the question that this result does not contain. */
  missingTerms?: string[];
};

type IndexedRecord = {
  kind: SearchKind;
  id: string;
  slug: string;
  title: string;
  citation: string;
  text: string;
  haystack: string;
  module: ModuleDoc;
  section: SectionDoc | null;
  item: CatalogItem | null;
  loc?: { html: string; md: string; json: string };
};

const TOKEN_RE = /[^a-z0-9]+/g;

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/['’]/g, "")
    .split(TOKEN_RE)
    .filter((t) => t.length >= 2 || /^\d+[a-z]?$/.test(t));
}

function blockText(block: Block): string {
  switch (block.type) {
    case "p":
    case "h2":
    case "h3":
      return block.text;
    case "excerpt":
      return `${block.text}\n${block.citation}`;
    case "note":
      return `${block.title ?? ""}\n${block.text}`;
    case "ul":
    case "ol":
      return block.items.join("\n");
    case "table":
      return [block.caption ?? "", ...block.columns, ...block.rows.flat()].join("\n");
    case "deflist":
      return block.items
        .map((item) => `${item.term}\n${item.citation}\n${item.definition}`)
        .join("\n");
    case "meta":
      return block.fields.map((f) => `${f.label}: ${f.value}`).join("\n");
  }
}

function itemKind(section: SectionDoc): SearchKind {
  if (section.slug === "definitions") return "definition";
  if (section.slug.startsWith("annex-") || /^annex\b/i.test(section.title)) return "annex";
  return "item";
}

function urls(
  mod: ModuleDoc,
  section?: SectionDoc,
  extra?: { html: string; md: string; json: string },
): { html: string; md: string; json: string } {
  if (extra) return extra;
  const path = section
    ? `/modules/${mod.slug}/${section.slug}`
    : `/modules/${mod.slug}`;
  return {
    html: `${SITE.url}${path}`,
    md: `${SITE.url}${path}.md`,
    json: `${SITE.url}${path}.json`,
  };
}

function record(
  partial: Omit<IndexedRecord, "haystack">,
): IndexedRecord {
  const haystack = [
    partial.id,
    partial.slug,
    partial.title,
    partial.citation,
    partial.text,
  ]
    .join("\n")
    .toLowerCase();
  return { ...partial, haystack };
}

function buildIndex(): IndexedRecord[] {
  const out: IndexedRecord[] = [];
  for (const mod of liveModules) {
    if (mod.slug === "eu-food-law") continue; // Indexed with edition and language identifiers in foodHits.
    const moduleText = [
      mod.title,
      mod.shortTitle,
      mod.summary,
      mod.officialCitation ?? "",
      mod.version ?? "",
      mod.officialSource?.celex ?? "",
      ...mod.sections.map((s) => s.title),
    ].join("\n");
    out.push(
      record({
        kind: "module",
        id: mod.id,
        slug: mod.slug,
        title: mod.title,
        citation: mod.officialCitation ?? "",
        text: moduleText,
        module: mod,
        section: null,
        item: null,
      }),
    );
    for (const section of mod.sections) {
      const sectionText = [
        section.summary,
        section.citations.join("\n"),
        ...section.blocks.map(blockText),
      ].join("\n");
      out.push(
        record({
          kind: "section",
          id: section.id,
          slug: section.slug,
          title: section.title,
          citation: section.citations.join("; "),
          text: `${section.title}\n${sectionText}`,
          module: mod,
          section,
          item: null,
        }),
      );
      for (const block of section.blocks) {
        if (block.type !== "deflist") continue;
        if (section.slug === "definitions") continue;
        for (const def of block.items) {
          out.push(
            record({
              kind: "definition",
              id: def.term,
              slug: section.slug,
              title: def.term,
              citation: def.citation,
              text: def.definition,
              module: mod,
              section,
              item: null,
            }),
          );
        }
      }
      if (section.slug !== "articles" && section.slug !== "definitions") {
        for (const item of section.items ?? []) {
          const loc =
            item.html && item.md && item.json
              ? { html: item.html, md: item.md, json: item.json }
              : undefined;
          out.push(
            record({
              kind: itemKind(section),
              id: item.id,
              slug: item.id,
              title: item.title,
              citation: item.citation,
              text: item.text,
              module: mod,
              section,
              item,
              loc,
            }),
          );
        }
      }
    }
    if (mod.slug === AI_ACT_SLUG) {
      const definitionsSection = mod.sections.find((s) => s.slug === "definitions") ?? null;
      const gpaiSection = mod.sections.find((s) => s.slug === "gpai") ?? null;
      for (const d of AI_ACT_DEFINITIONS) {
        const loc = aiActDefinitionUrls(d);
        out.push(
          record({
            kind: "definition",
            id: `art-3-${d.number}`,
            slug: `art-3-${d.number}`,
            title: d.term,
            citation: `Article 3, point ${d.label}`,
            text: formattedDefinitionText(d),
            module: mod,
            section: definitionsSection,
            item: null,
            loc: { html: loc.html, md: loc.md, json: loc.json },
          }),
        );
      }
      for (const a of GPAI_ARTICLES) {
        out.push(
          record({
            kind: "article",
            id: a.content.id,
            slug: a.content.id.replace(/_/g, "-"),
            title: `${a.content.title} — ${a.content.subtitle}`,
            citation: a.content.title,
            text: [a.content.verbatim, ...a.summary].join("\n"),
            module: mod,
            section: gpaiSection,
            item: null,
          }),
        );
      }
    }
    if (mod.slug === CRA_SLUG) {
      const definitionsSection = mod.sections.find((s) => s.slug === "definitions") ?? null;
      for (const d of CRA_DEFINITIONS) {
        const loc = craDefinitionUrls(d);
        out.push(
          record({
            kind: "definition",
            id: `art-3-${d.number}`,
            slug: `art-3-${d.number}`,
            title: d.term,
            citation: `Article 3, point ${d.label}`,
            text: craFormattedDefinitionText(d),
            module: mod,
            section: definitionsSection,
            item: null,
            loc: { html: loc.html, md: loc.md, json: loc.json },
          }),
        );
      }
      for (const a of [
        { bundle: ARTICLE_13, sectionSlug: "article-13" },
        { bundle: ARTICLE_14, sectionSlug: "article-14" },
        { bundle: ARTICLE_24, sectionSlug: "article-24" },
      ]) {
        const section = mod.sections.find((s) => s.slug === a.sectionSlug) ?? null;
        out.push(
          record({
            kind: "article",
            id: a.bundle.content.id,
            slug: a.sectionSlug,
            title: `${a.bundle.content.number} — ${a.bundle.content.title}`,
            citation: a.bundle.content.number,
            text: [a.bundle.content.verbatim, ...(a.bundle.summary ?? [])].join("\n"),
            module: mod,
            section,
            item: null,
          }),
        );
      }
    }
    if (mod.slug === BATTERY_SLUG) {
      const definitionsSection = mod.sections.find((s) => s.slug === "definitions") ?? null;
      for (const d of BATTERY_DEFINITIONS) {
        const loc = batteryDefinitionUrls(d);
        out.push(
          record({
            kind: "definition",
            id: `art-3-${d.number}`,
            slug: `art-3-${d.number}`,
            title: d.term,
            citation: `Article 3(1), point ${d.label}`,
            text: batteryFormattedDefinitionText(d),
            module: mod,
            section: definitionsSection,
            item: null,
            loc: { html: loc.html, md: loc.md, json: loc.json },
          }),
        );
      }
    }
    if (mod.slug === NIS2_SLUG) {
      const definitionsSection = mod.sections.find((s) => s.slug === "definitions") ?? null;
      for (const d of NIS2_DEFINITIONS) {
        const loc = nis2DefinitionUrls(d);
        out.push(
          record({
            kind: "definition",
            id: `art-6-${d.number}`,
            slug: `art-6-${d.number}`,
            title: d.term,
            citation: `Article 6, point ${d.label}`,
            text: [nis2FormattedDefinitionText(d), ...nis2DefinitionAliases(d)].join("\n"),
            module: mod,
            section: definitionsSection,
            item: null,
            loc: { html: loc.html, md: loc.md, json: loc.json },
          }),
        );
      }
    }
    if (mod.slug === ESPR_SLUG) {
      const definitionsSection = mod.sections.find((s) => s.slug === "definitions") ?? null;
      for (const d of ESPR_DEFINITION_INDEX) {
        const loc = esprDefinitionUrls(d);
        out.push(
          record({
            kind: "definition",
            id: `art-2-${d.number}`,
            slug: `art-2-${d.number}`,
            title: d.term,
            citation: `Article 2, point ${d.label}`,
            text: [d.term, d.label, `art-2-${d.number}`, ...d.aliases].join("\n"),
            module: mod,
            section: definitionsSection,
            item: null,
            loc: { html: loc.html, md: loc.md, json: loc.json },
          }),
        );
      }
    }
    if (mod.slug === DATA_ACT_SLUG) {
      const definitionsSection = mod.sections.find((s) => s.slug === "definitions") ?? null;
      for (const d of DATA_ACT_DEFINITION_INDEX) {
        const loc = dataActDefinitionUrls(d);
        out.push(
          record({
            kind: "definition",
            id: `art-2-${d.number}`,
            slug: `art-2-${d.number}`,
            title: d.term,
            citation: `Article 2, point ${d.label}`,
            text: [d.term, d.label, `art-2-${d.number}`, ...d.aliases].join("\n"),
            module: mod,
            section: definitionsSection,
            item: null,
            loc: { html: loc.html, md: loc.md, json: loc.json },
          }),
        );
      }
    }
    if (mod.slug === ROHS_PPWR_SLUG) {
      for (const d of ROHS_PPWR_DEFINITION_INDEX) {
        const loc = rohsPpwrDefinitionUrls(d);
        const definitionsSection =
          mod.sections.find((s) => s.slug === d.section) ?? null;
        out.push(
          record({
            kind: "definition",
            id: `${d.instrument}-art-3-${d.number}`,
            slug: `${d.instrument}-art-3-${d.number}`,
            title: d.term,
            citation:
              d.instrument === "ppwr"
                ? `PPWR Article 3(1), point ${d.label}`
                : `RoHS Article 3, point ${d.label}`,
            text: [
              d.instrument,
              d.term,
              d.label,
              `${d.instrument}-${d.number}`,
              ...d.aliases,
            ].join("\n"),
            module: mod,
            section: definitionsSection,
            item: null,
            loc: { html: loc.html, md: loc.md, json: loc.json },
          }),
        );
      }
    }
    if (isArticleModuleSlug(mod.slug)) {
      const articlesSection = mod.sections.find((s) => s.slug === "articles") ?? null;
      const bundle = ARTICLE_MODULES[mod.slug];
      for (const a of bundle.articles) {
        const ua = a.unconsolidated_amendment;
        out.push(
          record({
            kind: "article",
            id: `article-${a.article_number}`,
            slug: `article-${a.article_number}`,
            title: `${a.article} — ${a.title}`,
            citation: a.article,
            text: [
              a.article,
              a.title,
              a.chapter,
              a.chapter_title,
              a.inserted_by ?? "",
              a.core_obligation_or_scope,
              a.exemptions_or_carve_outs,
              ...(a.key_points ?? []).map((p) => p.text),
              ua
                ? [
                    ua.amending_act_celex,
                    ua.amending_act,
                    ua.amending_provision,
                    ua.effect,
                    ua.status,
                    "unconsolidated_amendment",
                  ].join("\n")
                : "",
            ].join("\n"),
            module: mod,
            section: articlesSection,
            item: null,
            loc: articleUrls(mod.slug, a.article_number),
          }),
        );
      }
    }
    if (mod.slug === MACHINERY_SLUG) {
      const annexSection = mod.sections.find((s) => s.slug === "annex-i") ?? null;
      for (const d of MACHINERY_DEFINITIONS) {
        const loc = definitionUrls(d);
        const definitionsSection = mod.sections.find((s) => s.slug === "definitions") ?? null;
        out.push(
          record({
            kind: "definition",
            id: `art-3-${d.number}`,
            slug: `art-3-${d.number}`,
            title: d.term,
            citation: `Article 3, point ${d.label}`,
            text: d.verbatim_text,
            module: mod,
            section: definitionsSection,
            item: null,
            loc: { html: loc.html, md: loc.md, json: loc.json },
          }),
        );
      }
      for (const part of MACHINERY_ANNEX_I.parts) {
        const letter = part.part.replace(/^PART\s+/i, "");
        for (const it of part.items) {
          for (const sub of it.subitems) {
            out.push(
              record({
                kind: "annex",
                id: `annex-i-${letter.toLowerCase()}-${sub.number.replace(/\./g, "-")}`,
                slug: sub.number,
                title: sub.text,
                citation: `Annex I, Part ${letter}, point ${sub.number}`,
                text: sub.full_text,
                module: mod,
                section: annexSection,
                item: null,
              }),
            );
          }
        }
      }
    }
  }
  return out;
}

const INDEX = buildIndex();

// Food topics are ranked with the rest. foodHits still decides on food terms and identifiers.
const foodRecords = foodHits("food") as SearchHit[];
const foodText = (id?: string) => {
  const { sources, ...card } = foodTopics.find((t: { id: string }) => t.id === id) as any;
  return JSON.stringify([card, sources.map((s: any) => [s.celex, s.provision])]);
};
let ranker: ReturnType<typeof buildRanker> | undefined;
const rankerFor = () => (ranker ??= buildRanker([
  ...INDEX.map((r) => ({
    title: r.title, body: [r.id, r.citation, r.text].join("\n"), module: r.module.slug,
    cites: r.citation.toLowerCase(),
    defines: r.kind === "definition" && Boolean(r.section?.slug.endsWith("definitions")),
    whole: r.kind === "module",
    dated: r.section?.slug === "timeline",
    // Two laws share one module. A section, an identifier or the citation shows which.
    part: r.module.slug === ROHS_PPWR_SLUG && r.kind !== "module" ? /\b(rohs|ppwr)\b/i.exec([r.section?.slug === "timeline" ? "" : r.section?.slug, r.id, r.citation].join(" ").replace(/-/g, " "))?.[1].toLowerCase() : undefined,
    place: r.kind === "article" || r.kind === "section" ? r.slug.replace(/^(rohs|ppwr)-/, "").replace(/[-_]/g, " ").match(/^(?:annex [ivx]+|article \d+[a-z]?)(?= |$)/)?.[0] : undefined,
    // Whole laws and sections are the way in, not the answer, when a provision matches as well.
    weight: r.kind === "module" ? 0.6 : r.kind === "section" ? 0.85 : r.section?.slug === "nace-correspondence" ? 0.8 : 1,
  })),
  ...foodRecords.map((h) => ({ title: h.title, body: foodText(h.section?.id), module: h.module.slug, dated: false, weight: 1 })),
]));

/** Identifiers and exact names go first, whatever the other words weigh. */
function exactBonus(rec: IndexedRecord, queryLower: string): number {
  const titleL = rec.title.toLowerCase();
  let score = 0;
  if (rec.id.toLowerCase() === queryLower || (rec.kind !== "definition" && rec.slug.toLowerCase() === queryLower)) score += 110;
  if (titleL === queryLower) score += 100;
  if (queryLower.length >= 3 && titleL.includes(queryLower)) score += 55;
  if (queryLower.length >= 3 && rec.citation.toLowerCase().includes(queryLower)) score += 40;
  return score;
}

function snippet(text: string, tokens: string[], queryLower: string): string {
  const compact = text.replace(/\s+/g, " ").trim();
  const lower = compact.toLowerCase();
  let idx = queryLower.length >= 3 ? lower.indexOf(queryLower) : -1;
  if (idx < 0) {
    for (const token of tokens) {
      idx = lower.indexOf(token);
      if (idx >= 0) break;
    }
  }
  if (idx < 0) idx = 0;
  const start = Math.max(0, idx - 50);
  const end = Math.min(compact.length, start + 220);
  let out = compact.slice(start, end).trim();
  if (start > 0) out = `…${out}`;
  if (end < compact.length) out = `${out}…`;
  return out;
}

function hit(rec: IndexedRecord, score: number, tokens: string[], queryLower: string): SearchHit {
  const section = rec.section;
  const loc = urls(rec.module, section ?? undefined, rec.loc);
  const machinerySource = rec.module.slug === MACHINERY_SLUG ? machinerySourceRef() : null;
  const aiActSource = rec.module.slug === AI_ACT_SLUG ? aiActSourceRef() : null;
  const craSource = rec.module.slug === CRA_SLUG ? craSourceRef() : null;
  const batterySource = rec.module.slug === BATTERY_SLUG ? batterySourceRef() : null;
  const nis2Source = rec.module.slug === NIS2_SLUG ? nis2SourceRef() : null;
  const esprSource = rec.module.slug === ESPR_SLUG ? esprSourceRef() : null;
  const dataActSource = rec.module.slug === DATA_ACT_SLUG ? dataActSourceRef() : null;
  const rohsPpwrIsPpwr =
    rec.module.slug === ROHS_PPWR_SLUG &&
    (section?.slug?.startsWith("ppwr") || rec.id?.startsWith("ppwr-"));
  const rohsPpwrSource =
    rec.module.slug === ROHS_PPWR_SLUG
      ? rohsPpwrIsPpwr
        ? ppwrSourceRef()
        : rohsSourceRef()
      : null;
  const consolidationId =
    rec.module.slug === MACHINERY_SLUG
      ? CONSOLIDATION_ID
      : rec.module.slug === AI_ACT_SLUG
        ? AI_ACT_CONSOLIDATION_ID
        : rec.module.slug === CRA_SLUG
          ? CRA_CONSOLIDATION_ID
          : rec.module.slug === BATTERY_SLUG
            ? BATTERY_CONSOLIDATION_ID
            : rec.module.slug === NIS2_SLUG
              ? NIS2_CONSOLIDATION_ID
              : rec.module.slug === ESPR_SLUG
                ? ESPR_CONSOLIDATION_ID
                : rec.module.slug === ROHS_PPWR_SLUG
                  ? rohsPpwrIsPpwr
                    ? PPWR_CELEX_BASE
                    : ROHS_CONSOLIDATION_ID
                  : rec.module.slug === DATA_ACT_SLUG
                    ? DATA_ACT_CELEX_BASE
                    : section?.source.celex ?? rec.module.officialSource?.celex ?? null;
  const officialSource =
    machinerySource ??
    aiActSource ??
    craSource ??
    batterySource ??
    nis2Source ??
    esprSource ??
    dataActSource ??
    rohsPpwrSource ??
    section?.source ??
    rec.module.officialSource;
  return {
    kind: rec.kind,
    score,
    title: rec.title,
    snippet: snippet(rec.text, tokens, queryLower),
    module: { id: rec.module.id, slug: rec.module.slug, title: rec.module.title },
    section: section ? { id: section.id, slug: section.slug, title: section.title } : null,
    itemId: rec.item?.id ?? null,
    citation: rec.citation || rec.item?.citation || section?.citations[0] || rec.module.officialCitation,
    consolidationId,
    officialSource: officialSource
      ? { name: officialSource.name, url: officialSource.url, celex: officialSource.celex }
      : null,
    ...loc,
  };
}

const wordSets = new WeakMap<object, Set<string>>();
function recordText({ haystack, module: m, section }: IndexedRecord): string {
  return [haystack, m.title, m.shortTitle, m.slug, m.officialCitation ?? "", section?.title ?? ""].join("\n").toLowerCase();
}
function recordWords(rec: IndexedRecord): Set<string> {
  let set = wordSets.get(rec);
  if (!set) wordSets.set(rec, (set = wordSet(recordText(rec))));
  return set;
}

/** Results in the usual order, with the words of the question that each one lacks. */
export function searchWithMatch(query: string, opts: { limit?: number; module?: string } = {}) {
  const terms = mainTerms(query);
  const notHeld: string[] = rankerFor().notHeld(query);
  for (const place of notHeld) terms.set(place, place);
  const { ranked, records, limit } = rank(query, opts);
  const lacks = (h: SearchHit) => {
    const rec = records.get(h);
    return missing(terms, rec ? recordWords(rec)
      : wordSet(JSON.stringify([h, foodTopics.find((t: { id: string }) => t.id === h.section?.id)])));
  };
  const hits = ranked.slice(0, limit).map((h) => ({ ...h, missingTerms: lacks(h) }));
  const lower = hits.length && hits.every((h) => h.missingTerms.length)
    ? ranked.slice(limit).filter((h) => {
        const rec = records.get(h);
        return (!rec || mayContainAll(terms, recordText(rec))) && !lacks(h).length;
      }) : [];
  return {
    hits: hits.map(({ missingTerms, ...h }) => (missingTerms.length ? { ...h, missingTerms } : h)) as SearchHit[],
    match: summarise(terms, hits, lower, [...new Set<string>(lawsIn(query).map((l: { module: string }) => l.module))]),
  };
}

function rank(query: string, opts: { limit?: number; module?: string }) {
  const records = new Map<SearchHit, IndexedRecord>();
  const q = query.trim();
  const queryLower = q.toLowerCase();
  const tokens = tokenize(q);
  const limit = Math.min(Math.max(opts.limit ?? 10, 1), 50);
  if (!q) return { ranked: [] as SearchHit[], records, limit };
  const moduleFilter = opts.module?.trim();

  // The date provision has a generic title. Keep ordinary classification and
  // provider searches lexical, and show both branches of point (c) together.
  const highRiskDates = /\bhigh[\s‑–-]+risk\b/.test(queryLower) &&
    /\b(ai|artificial intelligence)\b/.test(queryLower) &&
    (/\b(application dates?|dates? of application|apply from|deadlines?|timeline)\b/.test(queryLower) ||
      (/\bwhen\b/.test(queryLower) && /\b(apply|applies|applicable|start|effect|mandatory)\b/.test(queryLower)));

  const ranked: SearchHit[] = [];
  const relevance = rankerFor()(q);
  for (const [i, rec] of INDEX.entries()) {
    if (moduleFilter && rec.module.slug !== moduleFilter && rec.module.id !== moduleFilter) {
      continue;
    }
    const dateProvision = highRiskDates && rec.module.slug === AI_ACT_SLUG &&
      rec.kind === "article" && rec.id === "article-113";
    const score = Math.round(relevance[i] + exactBonus(rec, queryLower) + (dateProvision ? 200 : 0));
    if (score <= 0) continue;
    const result = hit(rec, score, tokens, queryLower);
    if (dateProvision) {
      const c = ARTICLE_113.items.find(item => item.label === "(c)");
      if (c?.points?.length) result.snippet = [c.text, ...c.points.map(p => p.text)].join(" ");
    }
    records.set(result, rec);
    ranked.push(result);
  }
  const direct = foodHits(q, moduleFilter) as SearchHit[];
  ranked.push(...direct);
  if (moduleFilter ? moduleFilter === "food" || moduleFilter === "eu-food-law" : !notFood(q))
    foodRecords.forEach((h, i) => {
      const score = Math.round(relevance[INDEX.length + i]);
      if (score > 0 && !direct.some((d) => d.section?.id === h.section?.id)) ranked.push({ ...h, score });
    });
  ranked.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return { ranked, records, limit };
}

/** Stable keys of the results, for the ranking test. Not used by a tool. */
export function searchKeys(query: string, count = 10): string[] {
  const { ranked, records } = rank(query, {});
  return ranked.slice(0, count).map((h) => {
    const r = records.get(h);
    return r ? [r.module.slug, r.section?.slug ?? "", r.kind, r.id].join("|") : `eu-food-law|${h.section?.id}|section|${h.section?.id}`;
  });
}

export function searchIndexSize(): number {
  return INDEX.length + foodHits("food").length;
}
