import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import { aiActArticlesSection } from "../article-sections";
import { MACHINERY_SLUG } from "../machinery/meta";
import {
  AI_ACT_AMENDING_CELEX,
  AI_ACT_BASE_SOURCE,
  AI_ACT_CONSOLIDATION_ID,
  AI_ACT_ELI_PAGE,
  AI_ACT_EURLEX_BASE,
  AI_ACT_EURLEX_CONSOLIDATED,
  AI_ACT_EURLEX_OMNIBUS,
  AI_ACT_ID,
  AI_ACT_SLUG,
  AI_ACT_SOURCE,
  MACHINERY_MODULE_PATH,
} from "./meta";
import {
  ANNEX_I,
  ANNEX_I_ACTS,
  ANNEX_III,
  ANNEX_III_CATEGORIES,
  ANNEX_III_SUBITEMS,
  ARTICLE_5,
  ARTICLE_5_POINTS,
  ARTICLE_6,
  ARTICLE_111,
  ARTICLE_113,
  COUNTS,
  DEFINITIONS,
  GPAI_ARTICLES,
  META,
  SOURCE,
  TIMELINE,
  definitionAnchor,
  definitionUrls,
  flattenPoints,
  formattedDefinitionText,
  originInsertedBy,
} from "./source";

const omnibus = META.amending_acts[0];

const overview: SectionDoc = {
  id: "overview",
  slug: "overview",
  title: "Overview & legal basis",
  summary:
    "Regulation (EU) 2024/1689 (Artificial Intelligence Act) as consolidated in 02024R1689-20260727, including the Digital Omnibus on AI (Regulation (EU) 2026/1744). Harmonised rules on AI systems and general-purpose AI models.",
  citations: [
    "Regulation (EU) 2024/1689 (CELEX 32024R1689)",
    "consolidated 02024R1689-20260727",
    "Regulation (EU) 2026/1744 (CELEX 32026R1744) — Digital Omnibus on AI",
    "Article 113",
    "Article 111",
  ],
  source: AI_ACT_SOURCE,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Instrument", value: "Regulation (EU) 2024/1689" },
        { label: "Full title", value: META.title },
        { label: "Date of the act", value: META.document_date },
        { label: "OJ publication", value: META.oj_publication },
        {
          label: "CELEX (authentic act)",
          value: META.base_celex,
          href: AI_ACT_EURLEX_BASE,
        },
        {
          label: "CELEX (consolidated)",
          value: META.pinned_text,
          href: META.pinned_text_url,
        },
        { label: "Consolidation label", value: META.pinned_text_label },
        { label: "ELI", value: META.eli, href: AI_ACT_ELI_PAGE },
        { label: "Entry into force", value: META.entry_into_force },
        { label: "General application", value: "2026-08-02 (Article 113, second paragraph)" },
        {
          label: "Digital Omnibus on AI",
          value: `${omnibus.celex} (M1), entry into force ${omnibus.entry_into_force}`,
          href: omnibus.url,
        },
        { label: "Articles in consolidation", value: String(META.structure.articles_in_consolidation) },
        { label: "Annexes", value: String(META.structure.annexes) },
        { label: "Last verified", value: SOURCE.verification_date },
        {
          label: "SHA-256 (EN XHTML 02024R1689-20260727)",
          value: META.source_sha256["consolidation_02024R1689-20260727_EN_xhtml"],
        },
      ],
    },
    {
      type: "h2",
      id: "pinned-text",
      text: "Pinned consolidated text",
    },
    {
      type: "p",
      text: `This module follows the English CELLAR XHTML of consolidated text ${META.pinned_text} (${META.pinned_text_label}). The authentic act is CELEX ${META.base_celex}, OJ ${META.oj_publication}, document date ${META.document_date}. Entry into force: ${META.entry_into_force} (Article 113, first paragraph).`,
    },
    {
      type: "h2",
      id: "digital-omnibus",
      text: "Digital Omnibus on AI — Regulation (EU) 2026/1744",
    },
    {
      type: "p",
      text: omnibus.title + ` Document date ${omnibus.document_date}; ${omnibus.oj_publication}; entry into force ${omnibus.entry_into_force}. Also amends ${omnibus.also_amends.join(" and ")}. Article 1 contains ${omnibus.changes_to_ai_act_article_1_points} amendment points to Regulation (EU) 2024/1689.`,
    },
    {
      type: "ul",
      items: omnibus.key_changes,
    },
    {
      type: "note",
      title: "Corrigenda",
      text: "Four corrigenda to 32024R1689 (R(01)–R(04)) have no English expression. Corrigendum 32026R1744R(01) is German only. The English TechCodex text is unaffected.",
    },
    {
      type: "h2",
      id: "structure",
      text: "Structure of the consolidation",
    },
    {
      type: "table",
      caption: `119 article subdivisions (Articles 1–113 plus inserted ${META.structure.inserted_articles.join(", ")}); ${META.structure.annexes} annexes.`,
      columns: ["Chapter / section", "Articles"],
      rows: Object.entries(META.structure.chapters).map(([k, v]) => [k, v]),
    },
    {
      type: "h2",
      id: "what-this-module-publishes",
      text: "What this module publishes",
    },
    {
      type: "ul",
      items: [
        `Application timeline: all ${COUNTS.timeline_entries} verified dates 2024–2030, including Digital Omnibus deferrals (2 December 2026 new Art. 5 prohibitions, 2 December 2027 Annex III high-risk, 2 August 2028 Annex I high-risk, 2 August 2030 public authorities).`,
        `All ${COUNTS.definitions} Article 3 definitions (points (1)–(68), plus inserted (14a) and (14b)).`,
        `Article 5 prohibited AI practices: ${COUNTS.article_5_1_points} points of the first subparagraph of Art. 5(1), including (ba) and (bb).`,
        `Annex III high-risk AI systems: ${COUNTS.annex_III_categories} categories and ${COUNTS.annex_III_lettered_subitems} lettered sub-items.`,
        `Annex I: ${COUNTS.annex_I_listed_acts} Union harmonisation acts (Section A points 2–12; Section B points 13–21), with Section B point 21 cross-linking Module 1 EU Machinery Regulation ${MACHINERY_SLUG}.`,
        `All ${META.structure.articles_in_consolidation} articles (1–113 plus 4a, 60a, 75a–75d) as HTML, Markdown and JSON.`,
        "GPAI: Articles 51–56 (Chapter V), including Art. 56(6) as replaced by 32026R1744.",
      ],
    },
    {
      type: "h2",
      id: "cross-link-module-1",
      text: "Cross-link to Module 1 (Machinery Regulation)",
    },
    {
      type: "p",
      text: `Annex I, Section A, point 1 (Directive 2006/42/EC on machinery) was deleted by 32026R1744, Art. 1, point (41)(a). Regulation (EU) 2023/1230 was added as Annex I, Section B, point 21 by Art. 1, point (41)(b). See ${MACHINERY_MODULE_PATH}.`,
    },
  ],
};

const articles = aiActArticlesSection();

const timelineItems: CatalogItem[] = TIMELINE.map((t, i) => ({
  id: `timeline-${t.date}-${String(i + 1).padStart(2, "0")}`,
  citation: t.source,
  title: `${t.date} — ${t.event}`,
  text: [t.date, t.event, t.scope, t.source, t.origin].join(". "),
  part: t.origin,
}));

const timeline: SectionDoc = {
  id: "timeline",
  slug: "timeline",
  title: "Application timeline",
  summary: `All ${COUNTS.timeline_entries} verified dates in Articles 113 and 111 and related provisions of 02024R1689-20260727, including Digital Omnibus deferrals: 2 December 2026 (Art. 5(1)(ba)/(bb)), 2 December 2027 (Annex III high-risk), 2 August 2028 (Annex I high-risk), and 2 August 2030 (public authorities).`,
  citations: [
    "Article 113",
    "Article 111",
    "Article 56(9)",
    "Article 6(5)",
    "Article 2(13)",
    "Article 96(1), point (g)",
    "Regulation (EU) 2026/1744",
  ],
  source: AI_ACT_SOURCE,
  items: timelineItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Entries", value: String(COUNTS.timeline_entries) },
        { label: "Entry into force", value: "2024-08-01" },
        { label: "General application", value: "2026-08-02" },
        { label: "New Art. 5 prohibitions (ba)/(bb)", value: "2026-12-02" },
        { label: "Annex III high-risk (deferred)", value: "2027-12-02" },
        { label: "Annex I high-risk (deferred)", value: "2028-08-02" },
        { label: "Public authorities (high-risk)", value: "2030-08-02" },
      ],
    },
    {
      type: "note",
      title: "Digital Omnibus deferrals",
      text: "In the original act, Art. 113, third paragraph, point (c) read: “Article 6(1) and the corresponding obligations in this Regulation shall apply from 2 August 2027.” Regulation (EU) 2026/1744 replaced it with the split dates 2 December 2027 (Annex III high-risk) and 2 August 2028 (Annex I high-risk). Art. 113, third paragraph, point (c) defers only Chapter III, Sections 1, 2 and 3 (except Art. 6(5)). Chapter III Section 5 (Arts. 40–49) is not named in any derogation, so on the literal text it follows the general date of 2 August 2026.",
    },
    {
      type: "h2",
      id: "dates",
      text: "Verified dates (2024–2030)",
    },
    {
      type: "table",
      caption: `Every date in the Module 4 primary-source timeline (${COUNTS.timeline_entries} entries).`,
      columns: ["Date", "Type", "Source", "Scope", "Origin"],
      rows: TIMELINE.map((t) => [t.date, t.event, t.source, t.scope, t.origin]),
    },
    {
      type: "h2",
      id: "article-113",
      text: `${ARTICLE_113.title} — ${ARTICLE_113.subtitle}`,
    },
    {
      type: "excerpt",
      citation: "Article 113",
      text: ARTICLE_113.verbatim,
    },
    {
      type: "h2",
      id: "article-111",
      text: `${ARTICLE_111.title} — ${ARTICLE_111.subtitle}`,
    },
    {
      type: "note",
      title: "Official title",
      text: "The consolidated heading prints “placed on the marked” (as in the official English text).",
    },
    {
      type: "excerpt",
      citation: "Article 111",
      text: ARTICLE_111.verbatim,
    },
  ],
};

const definitionItems: CatalogItem[] = DEFINITIONS.map((d) => {
  const urls = definitionUrls(d);
  return {
    id: definitionAnchor(d.number),
    citation: `Article 3, point ${d.label}`,
    title: d.term,
    text: formattedDefinitionText(d),
    href: `${definitionsPath()}#${urls.fragment}`,
    html: urls.html,
    md: urls.md,
    json: urls.json,
    part: d.origin,
  };
});

function definitionsPath(): string {
  return `/modules/${AI_ACT_SLUG}/definitions`;
}

const definitions: SectionDoc = {
  id: "definitions",
  slug: "definitions",
  title: "Article 3 definitions",
  summary: `All ${COUNTS.definitions} official Article 3 definitions from consolidated text ${AI_ACT_CONSOLIDATION_ID}. Numbered (1) to (68), plus inserted (14a) SME and (14b) SMC. Point (14) ‘safety component’ was replaced by 32026R1744.`,
  citations: ["Article 3", "Regulation (EU) 2026/1744, Art. 1, point (4)"],
  source: AI_ACT_SOURCE,
  items: definitionItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Definitions", value: String(COUNTS.definitions) },
        { label: "Numbering", value: SOURCE.article_3_definitions.numbering },
        { label: "Consolidation", value: AI_ACT_CONSOLIDATION_ID, href: AI_ACT_EURLEX_CONSOLIDATED },
        {
          label: "(14) safety component",
          value: "replaced by 32026R1744",
          href: AI_ACT_EURLEX_OMNIBUS,
        },
        { label: "(14a) SME", value: "inserted by 32026R1744" },
        { label: "(14b) SMC", value: "inserted by 32026R1744" },
      ],
    },
    {
      type: "p",
      text: SOURCE.article_3_definitions.intro[0],
    },
    {
      type: "deflist",
      items: DEFINITIONS.map((d) => ({
        term: `${d.label} ${d.term}`,
        citation: `Article 3, point ${d.label}${originInsertedBy(d.origin) ? ` · ${d.origin}` : d.origin.includes("replaced") ? ` · ${d.origin}` : ""}`,
        definition: formattedDefinitionText(d),
      })),
    },
  ],
};

const art5Items: CatalogItem[] = ARTICLE_5_POINTS.map((p) => ({
  id: `art-5-1-${p.label.replace(/[()]/g, "")}`,
  citation: `Article 5(1), first subparagraph, point ${p.label}`,
  title: `Article 5(1) ${p.label}`,
  text: [p.summary ?? "", p.text, flattenPoints(p.points), p.origin].filter(Boolean).join("\n"),
  part: p.origin,
}));

const article5: SectionDoc = {
  id: "article-5",
  slug: "article-5",
  title: "Article 5 — Prohibited AI practices",
  summary: `All ${COUNTS.article_5_1_points} points of Article 5(1), first subparagraph, including inserted (ba) and (bb), plus paragraphs 1a, 1b and 2–8. Points (ba) and (bb) apply from 2 December 2026.`,
  citations: [
    "Article 5",
    "Article 113, third paragraph, point (a)",
    "Regulation (EU) 2026/1744, Art. 1, point (7)",
  ],
  source: AI_ACT_SOURCE,
  items: art5Items,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Paragraphs", value: ARTICLE_5.paragraph_labels.join(" ") },
        { label: "Art. 5(1) points", value: ARTICLE_5.prohibition_points.join(" ") },
        { label: "(ba) and (bb) application", value: "2026-12-02" },
      ],
    },
    {
      type: "h2",
      id: "prohibitions",
      text: "Structured summary of prohibitions",
    },
    {
      type: "deflist",
      items: ARTICLE_5_POINTS.map((p) => ({
        term: p.label,
        citation: `Article 5(1), first subparagraph, point ${p.label}${p.origin.includes("inserted") ? ` · ${p.origin}` : ""}`,
        definition: p.summary ?? p.text,
      })),
    },
    {
      type: "h2",
      id: "verbatim",
      text: "Article 5 — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Article 5",
      text: ARTICLE_5.content.verbatim,
    },
  ],
};

const annexIiiCategoryItems: CatalogItem[] = ANNEX_III_CATEGORIES.map((c) => ({
  id: `annex-iii-${c.label.replace(/\.$/, "")}`,
  citation: `Annex III, point ${c.label}`,
  title: c.summary ?? c.text,
  text: [c.summary ?? "", c.text, flattenPoints(c.points), c.origin].filter(Boolean).join("\n"),
  part: "category",
}));

const annexIiiSubItems: CatalogItem[] = ANNEX_III_SUBITEMS.map((s) => ({
  id: `annex-iii-${s.category}-${s.label.replace(/[()]/g, "")}`,
  citation: `Annex III, point ${s.category}${s.label}`,
  title: `Annex III ${s.category}${s.label}`,
  text: s.text,
  part: "sub-item",
}));

const annexIii: SectionDoc = {
  id: "annex-iii",
  slug: "annex-iii",
  title: "Annex III — High-risk AI systems",
  summary: `${COUNTS.annex_III_categories} high-risk areas referred to in Article 6(2), with ${COUNTS.annex_III_lettered_subitems} lettered sub-items. No M1 modification marker appears in Annex III. Application of Chapter III, Sections 1–3 (except Art. 6(5)) for Annex III systems is deferred to 2 December 2027.`,
  citations: [
    "Annex III",
    "Article 6(2)",
    "Article 6(3)",
    "Article 113, third paragraph, point (c)(i)",
  ],
  source: AI_ACT_SOURCE,
  items: [...annexIiiCategoryItems, ...annexIiiSubItems],
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Categories", value: String(COUNTS.annex_III_categories) },
        { label: "Lettered sub-items", value: String(COUNTS.annex_III_lettered_subitems) },
        { label: "Application (deferred)", value: "2027-12-02 (Art. 113(c)(i))" },
      ],
    },
    {
      type: "p",
      text: ANNEX_III.content.intro[0],
    },
    {
      type: "deflist",
      items: ANNEX_III_CATEGORIES.map((c) => ({
        term: c.label.replace(/\.$/, ""),
        citation: `Annex III, point ${c.label}`,
        definition: [c.text, flattenPoints(c.points)].filter(Boolean).join("\n"),
      })),
    },
    {
      type: "h2",
      id: "article-6",
      text: `${ARTICLE_6.title} — ${ARTICLE_6.subtitle}`,
    },
    {
      type: "p",
      text: "Under Art. 6(1), an AI system is high-risk where both conditions are fulfilled: (a) it is intended to be used as a safety component of a product, or is itself a product, covered by the Union harmonisation legislation listed in Annex I; and (b) that product, or the AI system itself as a product, is required to undergo a third-party conformity assessment under that legislation. Regulation (EU) 2026/1744 inserted Art. 6(1a)–(1c). Art. 6(2) adds Annex III systems. Art. 6(3) contains the derogation and the profiling rule.",
    },
    {
      type: "excerpt",
      citation: "Article 6",
      text: ARTICLE_6.verbatim,
    },
    {
      type: "h2",
      id: "verbatim",
      text: "Annex III — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Annex III",
      text: ANNEX_III.content.verbatim,
    },
  ],
};

const annexIItems: CatalogItem[] = ANNEX_I_ACTS.map((a) => {
  const isMachinery = a.section === "B" && a.point === "21";
  return {
    id: `annex-i-${a.section.toLowerCase()}-${a.point}`,
    citation: `Annex I, Section ${a.section}, point ${a.point}`,
    title: a.text,
    text: a.text,
    part: a.section,
    href: isMachinery ? MACHINERY_MODULE_PATH : undefined,
  };
});

const annexI: SectionDoc = {
  id: "annex-i",
  slug: "annex-i",
  title: "Annex I — Union harmonisation legislation",
  summary: `${COUNTS.annex_I_listed_acts} Union acts listed in consolidated Annex I (Section A points 2–12; Section B points 13–21). Section A point 1 (Directive 2006/42/EC) was deleted by 32026R1744; Regulation (EU) 2023/1230 was added as Section B point 21 and is cross-linked to Module 1. Chapter III, Sections 1–3 (except Art. 6(5)) for Annex I high-risk systems apply from 2 August 2028.`,
  citations: [
    "Annex I",
    "Article 6(1)",
    "Article 113, third paragraph, point (c)(ii)",
    "Regulation (EU) 2026/1744, Art. 1, point (41)",
  ],
  source: AI_ACT_SOURCE,
  items: annexIItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Listed acts", value: String(COUNTS.annex_I_listed_acts) },
        { label: "Section A", value: "points 2–12 (point 1 deleted)" },
        { label: "Section B", value: "points 13–21" },
        {
          label: "Section B point 21",
          value: "Regulation (EU) 2023/1230 — Module 1",
          href: MACHINERY_MODULE_PATH,
        },
        { label: "Application (deferred)", value: "2028-08-02 (Art. 113(c)(ii))" },
      ],
    },
    {
      type: "note",
      title: "Point 1 deleted",
      text: ANNEX_I.deleted[0].note,
    },
    {
      type: "h2",
      id: "section-a",
      text: "Section A — New Legislative Framework",
    },
    {
      type: "table",
      caption: "List of Union harmonisation legislation based on the New Legislative Framework.",
      columns: ["Point", "Act"],
      rows: ANNEX_I.section_A.map((a) => [a.point, a.text]),
    },
    {
      type: "h2",
      id: "section-b",
      text: "Section B — Other Union harmonisation legislation",
    },
    {
      type: "table",
      caption: "List of other Union harmonisation legislation. Point 21 was inserted by 32026R1744.",
      columns: ["Point", "Act"],
      rows: ANNEX_I.section_B.map((a) => [a.point, a.text]),
    },
    {
      type: "p",
      text: `Section B, point 21 is Regulation (EU) 2023/1230 on machinery. The TechCodex live dataset for that act is Module 1 at ${MACHINERY_MODULE_PATH} (slug ${MACHINERY_SLUG}).`,
    },
  ],
};

const gpaiItems: CatalogItem[] = GPAI_ARTICLES.map((a) => ({
  id: a.content.id,
  citation: a.content.title,
  title: `${a.content.title} — ${a.content.subtitle}`,
  text: [a.content.verbatim, ...a.summary].join("\n"),
  part: a.content.title,
}));

const gpai: SectionDoc = {
  id: "gpai",
  slug: "gpai",
  title: "GPAI — Articles 51–56",
  summary:
    "Chapter V (general-purpose AI models) applies from 2 August 2025. Articles 51–55 carry no M1 marker; Article 56(6) was replaced by 32026R1744. Providers of GPAI models placed on the market before 2 August 2025 must comply by 2 August 2027 (Art. 111(3)).",
  citations: [
    "Articles 51–56",
    "Article 113, third paragraph, point (b)",
    "Article 111(3)",
    "Regulation (EU) 2026/1744 (Art. 56(6) replaced)",
  ],
  source: AI_ACT_SOURCE,
  items: gpaiItems,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Chapter V application", value: "2025-08-02" },
        { label: "Legacy GPAI compliance", value: "2027-08-02 (Art. 111(3))" },
        { label: "Codes of practice ready", value: "2025-05-02 (Art. 56(9))" },
        { label: "Art. 51(2) compute threshold", value: "10^25 FLOP" },
        { label: "Art. 56(6)", value: "replaced by 32026R1744", href: AI_ACT_EURLEX_OMNIBUS },
      ],
    },
    ...GPAI_ARTICLES.flatMap((a): SectionDoc["blocks"] => [
      {
        type: "h2",
        id: a.content.id.replace(/_/g, "-"),
        text: `${a.content.title} — ${a.content.subtitle}`,
      },
      {
        type: "ul",
        items: a.summary,
      },
      {
        type: "excerpt",
        citation: a.content.title,
        text: a.content.verbatim,
      },
    ]),
  ],
};

export const aiActModule: ModuleDoc = {
  id: AI_ACT_ID,
  slug: AI_ACT_SLUG,
  title: "EU AI Act (Regulation (EU) 2024/1689)",
  shortTitle: "AI Act 2024/1689",
  status: "live",
  version: `2026-07-27 (consolidated ${AI_ACT_CONSOLIDATION_ID}, M1 Digital Omnibus on AI)`,
  officialCitation: META.title,
  officialSource: AI_ACT_BASE_SOURCE,
  effectiveDate: "2026-08-02",
  lastVerified: SOURCE.verification_date,
  publishedDate: "2024-07-12",
  summary: `Live dataset of Regulation (EU) 2024/1689 as consolidated in ${AI_ACT_CONSOLIDATION_ID}, including the Digital Omnibus on AI (${AI_ACT_AMENDING_CELEX}). Publishes all ${META.structure.articles_in_consolidation} articles (1–113 plus 4a, 60a, 75a–75d), all ${COUNTS.timeline_entries} application dates, all ${COUNTS.definitions} Article 3 definitions, ${COUNTS.article_5_1_points} Article 5 prohibition points, Annex III (${COUNTS.annex_III_categories} categories / ${COUNTS.annex_III_lettered_subitems} sub-items), Annex I (${COUNTS.annex_I_listed_acts} Union acts, Section B point 21 cross-linked to Module 1), and GPAI Articles 51–56.`,
  sections: [overview, articles, timeline, definitions, article5, annexIii, annexI, gpai],
};
