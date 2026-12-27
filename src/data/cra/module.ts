import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import { craArticlesSection } from "../article-sections";
import {
  CRA_AMENDING_CELEX,
  CRA_BASE_SOURCE,
  CRA_CONSOLIDATION_ID,
  CRA_ELI_PAGE,
  CRA_EURLEX_BASE,
  CRA_EURLEX_CONSOLIDATED,
  CRA_EURLEX_EHDS,
  CRA_ID,
  CRA_SLUG,
  CRA_SOURCE,
} from "./meta";
import {
  ANNEX_I,
  ANNEX_III,
  ANNEX_IV,
  ARTICLE_13,
  ARTICLE_14,
  ARTICLE_24,
  ARTICLE_31,
  ARTICLE_32,
  ARTICLE_69,
  ARTICLE_71,
  COUNTS,
  DEFINITIONS,
  EHDS,
  EHDS_ART_104,
  META,
  RELATIVE_DEADLINES,
  SOURCE,
  TIMELINE,
  definitionAnchor,
  definitionUrls,
  formattedDefinitionText,
} from "./source";

const overview: SectionDoc = {
  id: "overview",
  slug: "overview",
  title: "Overview & legal basis",
  summary:
    "Regulation (EU) 2024/2847 (Cyber Resilience Act) as consolidated in 02024R2847-20241120. Horizontal cybersecurity requirements for products with digital elements. The pinned consolidation does not incorporate Regulation (EU) 2025/327 (EHDS) Article 104.",
  citations: [
    "Regulation (EU) 2024/2847 (CELEX 32024R2847)",
    "consolidated 02024R2847-20241120",
    "Regulation (EU) 2025/327 (CELEX 32025R0327) — Article 104",
    "Article 71",
    "Article 69",
  ],
  source: CRA_SOURCE,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Instrument", value: "Regulation (EU) 2024/2847" },
        { label: "Full title", value: META.title },
        { label: "Title note", value: META.title_note },
        { label: "Date of the act", value: META.document_date },
        { label: "OJ publication", value: META.oj_publication },
        {
          label: "CELEX (authentic act)",
          value: META.base_celex,
          href: CRA_EURLEX_BASE,
        },
        {
          label: "CELEX (consolidated)",
          value: META.pinned_text,
          href: META.pinned_text_url,
        },
        { label: "Consolidation label", value: META.pinned_text_label },
        { label: "ELI", value: META.eli, href: CRA_ELI_PAGE },
        { label: "Entry into force", value: META.entry_into_force },
        { label: "General application", value: "2027-12-11 (Article 71(2), first subparagraph)" },
        { label: "Art. 14 reporting obligations", value: "2026-09-11 (Article 71(2), second subparagraph)" },
        {
          label: "EHDS amendment (unconsolidated)",
          value: `${EHDS.celex} Article 104; entry into force ${EHDS.entry_into_force}; application ${EHDS.application}`,
          href: EHDS.url,
        },
        { label: "Articles", value: String(META.structure.articles) },
        { label: "Annexes", value: String(META.structure.annexes) },
        { label: "Last verified", value: SOURCE.verification_date },
        {
          label: "SHA-256 (EN XHTML 02024R2847-20241120)",
          value: META.source_sha256["consolidation_02024R2847-20241120_EN_xhtml"],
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
      text: `This module follows the English CELLAR XHTML of consolidated text ${META.pinned_text} (${META.pinned_text_label}). The authentic act is CELEX ${META.base_celex}, OJ ${META.oj_publication}, document date ${META.document_date}. Entry into force: ${META.entry_into_force} (Article 71(1)). ${META.pinned_text_note}`,
    },
    {
      type: "h2",
      id: "ehds-amendment",
      text: "Unconsolidated amendment — Regulation (EU) 2025/327, Article 104",
    },
    {
      type: "note",
      title: "Not in the pinned consolidation",
      text: `${EHDS.title} Document date ${EHDS.document_date}; ${EHDS.oj}; entry into force ${EHDS.entry_into_force}; application ${EHDS.application}. ${EHDS.amending_provision} amends the CRA and is not reflected in ${META.pinned_text}. It does not change any CRA application date (affects_timeline: ${String(EHDS.affects_timeline)}).`,
    },
    {
      type: "ul",
      items: EHDS.changes,
    },
    {
      type: "h2",
      id: "structure",
      text: "Structure",
    },
    {
      type: "table",
      caption: `${META.structure.articles} articles in 8 chapters; ${META.structure.annexes} annexes.`,
      columns: ["Chapter", "Contents"],
      rows: Object.entries(META.structure.chapters).map(([k, v]) => [k, v]),
    },
    {
      type: "table",
      caption: "Annex titles from the pinned consolidation.",
      columns: ["Annex", "Title"],
      rows: Object.entries(META.structure.annex_titles).map(([k, v]) => [k.replace("anx_", ""), v]),
    },
    {
      type: "h2",
      id: "what-this-module-publishes",
      text: "What this module publishes",
    },
    {
      type: "ul",
      items: [
        `Application timeline: all ${COUNTS.timeline_entries} verified dates 2024–2030, including 11 September 2026 (Art. 14 reporting obligations) and 11 December 2027 (general application).`,
        `All ${COUNTS.definitions} Article 3 definitions (points (1)–(51)).`,
        `Annex III important products: ${COUNTS.annex_III_class_I_items} Class I items and ${COUNTS.annex_III_class_II_items} Class II items.`,
        `Annex IV critical products: ${COUNTS.annex_IV_items} items.`,
        `Annex I essential cybersecurity requirements: Part I (${COUNTS.annex_I_part_I_points} points, of which point (2) has ${COUNTS.annex_I_part_I_point_2_lettered_requirements} lettered requirements (a)–(m)) and Part II (${COUNTS.annex_I_part_II_points} points).`,
        `All ${META.structure.articles} articles (1–71) as HTML, Markdown and JSON, with unconsolidated EHDS 32025R0327 Art. 104 on Articles 13, 31 and 32.`,
        "Key articles: Article 13 (manufacturer obligations, with the unconsolidated EHDS Article 104 flag), Article 14 (reporting obligations), Article 24 (open-source software stewards).",
      ],
    },
    {
      type: "h2",
      id: "delegated-and-implementing",
      text: "Delegated and implementing acts (supplement; do not amend the CRA text)",
    },
    {
      type: "ul",
      items: [
        ...META.delegated_acts.map((a) => `${a.celex}: ${a.title} In force ${a.entry_into_force}. ${a.effect}`),
        ...META.implementing_acts.map((a) => `${a.celex}: ${a.title} In force ${a.entry_into_force}. ${a.effect}`),
      ],
    },
  ],
};

const articles = craArticlesSection();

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
  summary: `All ${COUNTS.timeline_entries} verified dates in Articles 71 and 69 and related provisions of 02024R2847-20241120, including 11 September 2026 (Article 14 reporting obligations) and 11 December 2027 (general application). Regulation (EU) 2025/327 does not defer any CRA date.`,
  citations: [
    "Article 71",
    "Article 69",
    "Article 14",
    "Article 61(2)",
    "Article 7(4)",
    "Article 35(2)",
    "Article 70",
    "Regulation (EU) 2025/327, Article 105",
  ],
  source: CRA_SOURCE,
  items: timelineItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Entries", value: String(COUNTS.timeline_entries) },
        { label: "Entry into force", value: "2024-12-10" },
        { label: "Chapter IV (Arts. 35–51)", value: "2026-06-11" },
        { label: "Article 14 reporting", value: "2026-09-11" },
        { label: "General application", value: "2027-12-11" },
        { label: "EHDS CRA amendments (application reading)", value: "2027-03-26" },
      ],
    },
    {
      type: "note",
      title: "No CRA date deferral",
      text: "No amendment or deferral of any CRA date exists as of 2026-12-27: the only amending act (32025R0327) changes Art. 13(4), Art. 31(3) and Art. 32 only.",
    },
    {
      type: "h2",
      id: "dates",
      text: "Verified dates (2024–2030)",
    },
    {
      type: "table",
      caption: `Every date in the Module 5 primary-source timeline (${COUNTS.timeline_entries} entries).`,
      columns: ["Date", "Type", "Source", "Scope", "Origin"],
      rows: TIMELINE.map((t) => [t.date, t.event, t.source, t.scope, t.origin]),
    },
    {
      type: "h2",
      id: "relative-deadlines",
      text: "Relative deadlines and periods",
    },
    {
      type: "table",
      caption: `${COUNTS.relative_deadlines} relative rules (not calendar dates).`,
      columns: ["Source", "Rule"],
      rows: RELATIVE_DEADLINES.map((r) => [r.source, r.rule]),
    },
    {
      type: "h2",
      id: "article-71",
      text: `${ARTICLE_71.number} — ${ARTICLE_71.title}`,
    },
    {
      type: "excerpt",
      citation: "Article 71",
      text: ARTICLE_71.verbatim,
    },
    {
      type: "h2",
      id: "article-69",
      text: `${ARTICLE_69.number} — ${ARTICLE_69.title}`,
    },
    {
      type: "excerpt",
      citation: "Article 69",
      text: ARTICLE_69.verbatim,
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
  return `/modules/${CRA_SLUG}/definitions`;
}

const definitions: SectionDoc = {
  id: "definitions",
  slug: "definitions",
  title: "Article 3 definitions",
  summary: `All ${COUNTS.definitions} official Article 3 definitions from consolidated text ${CRA_CONSOLIDATION_ID}. Numbered (1) to (51), no inserted numbers.`,
  citations: ["Article 3"],
  source: CRA_SOURCE,
  items: definitionItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Definitions", value: String(COUNTS.definitions) },
        { label: "Numbering", value: SOURCE.article_3_definitions.numbering },
        { label: "Consolidation", value: CRA_CONSOLIDATION_ID, href: CRA_EURLEX_CONSOLIDATED },
        { label: "(1)", value: "product with digital elements" },
        { label: "(14)", value: "open-source software steward" },
        { label: "(20)", value: "support period" },
        { label: "(30)", value: "substantial modification" },
        { label: "(39)", value: "software bill of materials" },
        { label: "(42)", value: "actively exploited vulnerability" },
      ],
    },
    {
      type: "p",
      text: SOURCE.article_3_definitions.intro,
    },
    {
      type: "deflist",
      items: DEFINITIONS.map((d) => ({
        term: `${d.label} ${d.term}`,
        citation: `Article 3, point ${d.label}`,
        definition: formattedDefinitionText(d),
      })),
    },
  ],
};

const annexIiiItems: CatalogItem[] = [
  ...ANNEX_III.class_I.map((it) => ({
    id: `annex-iii-class-i-${it.number}`,
    citation: `Annex III, Class I, point ${it.number}`,
    title: it.text,
    text: it.text,
    part: "Class I",
  })),
  ...ANNEX_III.class_II.map((it) => ({
    id: `annex-iii-class-ii-${it.number}`,
    citation: `Annex III, Class II, point ${it.number}`,
    title: it.text,
    text: it.text,
    part: "Class II",
  })),
];

const annexIii: SectionDoc = {
  id: "annex-iii",
  slug: "annex-iii",
  title: "Annex III — Important products with digital elements",
  summary: `${COUNTS.annex_III_class_I_items} Class I items and ${COUNTS.annex_III_class_II_items} Class II items. Technical descriptions of these categories are in Commission Implementing Regulation (EU) 2025/2392, which does not amend the CRA text.`,
  citations: ["Annex III", "Article 7", "Commission Implementing Regulation (EU) 2025/2392"],
  source: CRA_SOURCE,
  items: annexIiiItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Class I", value: String(COUNTS.annex_III_class_I_items) },
        { label: "Class II", value: String(COUNTS.annex_III_class_II_items) },
        { label: "Title", value: ANNEX_III.title },
      ],
    },
    {
      type: "h2",
      id: "class-i",
      text: "Class I",
    },
    {
      type: "table",
      caption: `${COUNTS.annex_III_class_I_items} Class I important products with digital elements.`,
      columns: ["Point", "Product"],
      rows: ANNEX_III.class_I.map((it) => [it.number, it.text]),
    },
    {
      type: "h2",
      id: "class-ii",
      text: "Class II",
    },
    {
      type: "table",
      caption: `${COUNTS.annex_III_class_II_items} Class II important products with digital elements.`,
      columns: ["Point", "Product"],
      rows: ANNEX_III.class_II.map((it) => [it.number, it.text]),
    },
    {
      type: "h2",
      id: "verbatim",
      text: "Annex III — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Annex III",
      text: ANNEX_III.verbatim,
    },
  ],
};

const annexIvItems: CatalogItem[] = ANNEX_IV.items.map((it) => ({
  id: `annex-iv-${it.number}`,
  citation: `Annex IV, point ${it.number}`,
  title: it.text,
  text: it.text,
  part: "critical",
}));

const annexIv: SectionDoc = {
  id: "annex-iv",
  slug: "annex-iv",
  title: "Annex IV — Critical products with digital elements",
  summary: `${COUNTS.annex_IV_items} critical product categories. Technical descriptions of these categories are in Commission Implementing Regulation (EU) 2025/2392, which does not amend the CRA text.`,
  citations: ["Annex IV", "Article 8", "Commission Implementing Regulation (EU) 2025/2392"],
  source: CRA_SOURCE,
  items: annexIvItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Items", value: String(COUNTS.annex_IV_items) },
        { label: "Title", value: ANNEX_IV.title },
      ],
    },
    {
      type: "table",
      caption: `${COUNTS.annex_IV_items} critical products with digital elements.`,
      columns: ["Point", "Product"],
      rows: ANNEX_IV.items.map((it) => [it.number, it.text]),
    },
    {
      type: "h2",
      id: "verbatim",
      text: "Annex IV — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Annex IV",
      text: ANNEX_IV.verbatim,
    },
  ],
};

const annexIItems: CatalogItem[] = [
  ...ANNEX_I.part_I.map((p) => ({
    id: `annex-i-part-i-${p.label.replace(/[()]/g, "")}`,
    citation: `Annex I, Part I, point ${p.label}`,
    title: `Part I ${p.label}`,
    text: p.text,
    part: "Part I",
  })),
  ...ANNEX_I.part_I_point_2_requirements.map((p) => ({
    id: `annex-i-part-i-2-${p.label.replace(/[()]/g, "")}`,
    citation: `Annex I, Part I, point (2)${p.label}`,
    title: `Part I (2)${p.label}`,
    text: p.text,
    part: "Part I point (2)",
  })),
  ...ANNEX_I.part_II.map((p) => ({
    id: `annex-i-part-ii-${p.label.replace(/[()]/g, "")}`,
    citation: `Annex I, Part II, point ${p.label}`,
    title: `Part II ${p.label}`,
    text: p.text,
    part: "Part II",
  })),
];

const annexI: SectionDoc = {
  id: "annex-i",
  slug: "annex-i",
  title: "Annex I — Essential cybersecurity requirements",
  summary: `Part I: ${COUNTS.annex_I_part_I_points} points (cybersecurity requirements relating to the properties of products with digital elements), of which point (2) has ${COUNTS.annex_I_part_I_point_2_lettered_requirements} lettered requirements (a)–(m). Part II: ${COUNTS.annex_I_part_II_points} vulnerability handling requirements.`,
  citations: ["Annex I", "Article 13"],
  source: CRA_SOURCE,
  items: annexIItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Part I points", value: String(COUNTS.annex_I_part_I_points) },
        { label: "Part I point (2) lettered requirements", value: String(COUNTS.annex_I_part_I_point_2_lettered_requirements) },
        { label: "Part II points", value: String(COUNTS.annex_I_part_II_points) },
        { label: "Title", value: ANNEX_I.title },
      ],
    },
    {
      type: "h2",
      id: "part-i",
      text: ANNEX_I.part_I_heading,
    },
    {
      type: "deflist",
      items: ANNEX_I.part_I.map((p) => ({
        term: p.label,
        citation: `Annex I, Part I, point ${p.label}`,
        definition: p.text,
      })),
    },
    {
      type: "h3",
      id: "part-i-point-2",
      text: "Part I, point (2) — lettered requirements (a)–(m)",
    },
    {
      type: "deflist",
      items: ANNEX_I.part_I_point_2_requirements.map((p) => ({
        term: p.label,
        citation: `Annex I, Part I, point (2)${p.label}`,
        definition: p.text,
      })),
    },
    {
      type: "h2",
      id: "part-ii",
      text: ANNEX_I.part_II_heading,
    },
    {
      type: "p",
      text: ANNEX_I.part_II_intro,
    },
    {
      type: "deflist",
      items: ANNEX_I.part_II.map((p) => ({
        term: p.label,
        citation: `Annex I, Part II, point ${p.label}`,
        definition: p.text,
      })),
    },
    {
      type: "h2",
      id: "verbatim",
      text: "Annex I — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Annex I",
      text: ANNEX_I.verbatim,
    },
  ],
};

const article13Items: CatalogItem[] = [
  {
    id: "article-13",
    citation: "Article 13",
    title: `${ARTICLE_13.content.number} — ${ARTICLE_13.content.title}`,
    text: [ARTICLE_13.content.verbatim, ...(ARTICLE_13.summary ?? [])].join("\n"),
    part: "pinned",
  },
  {
    id: "ehds-article-104",
    citation: "Regulation (EU) 2025/327, Article 104",
    title: "EHDS Article 104 — unconsolidated amendment to the CRA",
    text: [
      ARTICLE_13.pending_amendment ?? "",
      ARTICLE_31.pending_amendment ?? "",
      ARTICLE_32.pending_amendment ?? "",
      EHDS_ART_104.verbatim,
    ].join("\n"),
    part: "unconsolidated",
  },
];

const article13: SectionDoc = {
  id: "article-13",
  slug: "article-13",
  title: "Article 13 — Obligations of manufacturers",
  summary:
    "Manufacturer obligations in the pinned consolidation 02024R2847-20241120. Article 13(4) is replaced by unconsolidated Regulation (EU) 2025/327 Article 104(1), which also replaces Article 31(3) and inserts Article 32(5a). Those amendments are not in the pinned text.",
  citations: [
    "Article 13",
    "Article 31",
    "Article 32",
    "Regulation (EU) 2025/327, Article 104",
  ],
  source: CRA_SOURCE,
  items: article13Items,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Pinned text", value: CRA_CONSOLIDATION_ID, href: CRA_EURLEX_CONSOLIDATED },
        {
          label: "Unconsolidated amendment",
          value: `${CRA_AMENDING_CELEX} Article 104`,
          href: CRA_EURLEX_EHDS,
        },
        { label: "Art. 13(4) in pinned text", value: "pre-amendment wording" },
        { label: "Reflected in 02024R2847-20241120", value: String(EHDS.reflected_in_pinned_consolidation) },
      ],
    },
    {
      type: "note",
      title: "Unconsolidated EHDS amendment",
      text: `${ARTICLE_13.pending_amendment} ${ARTICLE_31.pending_amendment} ${ARTICLE_32.pending_amendment} The amendment does not change any CRA application date. Application reading of Regulation (EU) 2025/327: ${EHDS.application}.`,
    },
    {
      type: "h2",
      id: "structured-summary",
      text: "Structured summary",
    },
    {
      type: "ul",
      items: ARTICLE_13.summary ?? [],
    },
    {
      type: "h2",
      id: "verbatim",
      text: "Article 13 — verbatim (pinned consolidation, pre-amendment Art. 13(4))",
    },
    {
      type: "excerpt",
      citation: "Article 13",
      text: ARTICLE_13.content.verbatim,
    },
    {
      type: "h2",
      id: "ehds-article-104",
      text: "Regulation (EU) 2025/327, Article 104 — verbatim",
    },
    {
      type: "p",
      text: "CELLAR lists this as the only amending act of the CRA. It is not incorporated in 02024R2847-20241120. It replaces Art. 13(4) and Art. 31(3) and inserts Art. 32(5a).",
    },
    {
      type: "excerpt",
      citation: "Regulation (EU) 2025/327, Article 104",
      text: EHDS_ART_104.verbatim,
    },
    {
      type: "h2",
      id: "article-31",
      text: `${ARTICLE_31.content.number} — ${ARTICLE_31.content.title} (pinned, pre-amendment)`,
    },
    {
      type: "note",
      title: "Pending amendment",
      text: ARTICLE_31.pending_amendment ?? "",
    },
    {
      type: "excerpt",
      citation: "Article 31",
      text: ARTICLE_31.content.verbatim,
    },
    {
      type: "h2",
      id: "article-32",
      text: `${ARTICLE_32.content.number} — ${ARTICLE_32.content.title} (pinned, pre-insertion of (5a))`,
    },
    {
      type: "note",
      title: "Pending amendment",
      text: ARTICLE_32.pending_amendment ?? "",
    },
    {
      type: "excerpt",
      citation: "Article 32",
      text: ARTICLE_32.content.verbatim,
    },
  ],
};

const article14Items: CatalogItem[] = [
  {
    id: "article-14",
    citation: "Article 14",
    title: `${ARTICLE_14.content.number} — ${ARTICLE_14.content.title}`,
    text: [ARTICLE_14.content.verbatim, ...(ARTICLE_14.summary ?? [])].join("\n"),
    part: "reporting",
  },
];

const article14: SectionDoc = {
  id: "article-14",
  slug: "article-14",
  title: "Article 14 — Reporting obligations of manufacturers",
  summary:
    "Applies from 11 September 2026 (Article 71(2), second subparagraph), including to products placed on the market before 11 December 2027 (Article 69(3)). Actively exploited vulnerabilities and severe incidents having an impact on the security of the product are notified via the single reporting platform.",
  citations: ["Article 14", "Article 71(2)", "Article 69(3)", "Article 16", "Article 24(3)"],
  source: CRA_SOURCE,
  items: article14Items,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Application", value: "2026-09-11" },
        { label: "Early warning", value: "within 24 hours of becoming aware" },
        { label: "Vulnerability / incident notification", value: "within 72 hours of becoming aware" },
        { label: "Vulnerability final report", value: "no later than 14 days after a corrective or mitigating measure is available" },
        { label: "Incident final report", value: "within one month after the incident notification" },
      ],
    },
    {
      type: "h2",
      id: "structured-summary",
      text: "Structured summary",
    },
    {
      type: "ul",
      items: ARTICLE_14.summary ?? [],
    },
    {
      type: "h2",
      id: "verbatim",
      text: "Article 14 — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Article 14",
      text: ARTICLE_14.content.verbatim,
    },
  ],
};

const article24Items: CatalogItem[] = [
  {
    id: "article-24",
    citation: "Article 24",
    title: `${ARTICLE_24.content.number} — ${ARTICLE_24.content.title}`,
    text: [ARTICLE_24.content.verbatim, ...(ARTICLE_24.summary ?? [])].join("\n"),
    part: "open-source",
  },
];

const article24: SectionDoc = {
  id: "article-24",
  slug: "article-24",
  title: "Article 24 — Obligations of open-source software stewards",
  summary:
    "Documented, verifiable cybersecurity policy; cooperation with market surveillance authorities; partial application of Article 14(1), (3) and (8) to open-source software stewards.",
  citations: ["Article 24", "Article 14", "Article 15", "Article 3, point (14)"],
  source: CRA_SOURCE,
  items: article24Items,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Definition", value: "Article 3, point (14) — open-source software steward" },
        { label: "Art. 14(1)", value: "applies to the extent stewards are involved in development" },
        { label: "Art. 14(3) and (8)", value: "apply to the extent severe incidents affect network and information systems they provide for development" },
      ],
    },
    {
      type: "h2",
      id: "structured-summary",
      text: "Structured summary",
    },
    {
      type: "ul",
      items: ARTICLE_24.summary ?? [],
    },
    {
      type: "h2",
      id: "verbatim",
      text: "Article 24 — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Article 24",
      text: ARTICLE_24.content.verbatim,
    },
  ],
};

export const craModule: ModuleDoc = {
  id: CRA_ID,
  slug: CRA_SLUG,
  title: "EU Cyber Resilience Act (Regulation (EU) 2024/2847)",
  shortTitle: "CRA 2024/2847",
  status: "live",
  version: `2024-11-20 (consolidated ${CRA_CONSOLIDATION_ID}; unconsolidated EHDS ${CRA_AMENDING_CELEX} Art. 104)`,
  officialCitation: META.title,
  officialSource: CRA_BASE_SOURCE,
  effectiveDate: "2027-12-11",
  lastVerified: SOURCE.verification_date,
  publishedDate: "2024-11-20",
  summary: `Live dataset of Regulation (EU) 2024/2847 as consolidated in ${CRA_CONSOLIDATION_ID}. Publishes all ${META.structure.articles} articles (1–71), all ${COUNTS.timeline_entries} application dates (including 11 September 2026 Art. 14 reporting and 11 December 2027 general application), all ${COUNTS.definitions} Article 3 definitions, Annex III (${COUNTS.annex_III_class_I_items} Class I / ${COUNTS.annex_III_class_II_items} Class II), Annex IV (${COUNTS.annex_IV_items} critical products), Annex I Part I and Part II, and Articles 13, 14 and 24, with the unconsolidated EHDS amendment ${CRA_AMENDING_CELEX} Article 104 flagged on Articles 13, 31 and 32.`,
  sections: [
    overview,
    articles,
    timeline,
    definitions,
    annexIii,
    annexIv,
    annexI,
    article13,
    article14,
    article24,
  ],
};
