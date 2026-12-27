import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import { CRA_SLUG } from "../cra/meta";
import { NACE_SLUG } from "../nace/meta";
import { REACH_SLUG } from "../reach/meta";
import {
  AI_ACT_MODULE_PATH,
  BATTERY_MODULE_PATH,
  CRA_MODULE_PATH,
  MACHINERY_MODULE_PATH,
  NACE_MODULE_PATH,
  NIS2_BASE_SOURCE,
  NIS2_CONSOLIDATION_ID,
  NIS2_ELI_PAGE,
  NIS2_EURLEX_BASE,
  NIS2_EURLEX_CONSOLIDATED,
  NIS2_EURLEX_IR,
  NIS2_ID,
  NIS2_IR_CELEX,
  NIS2_SLUG,
  NIS2_SOURCE,
  REACH_MODULE_PATH,
} from "./meta";
import {
  ANNEX_I_ENTITIES,
  ANNEX_I_ROWS,
  ANNEX_I_TITLE,
  ANNEX_I_VERBATIM,
  ANNEX_II_ENTITIES,
  ANNEX_II_ROWS,
  ANNEX_II_TITLE,
  ANNEX_II_VERBATIM,
  ANNEXES_INDEX,
  ARTICLE_21,
  ARTICLE_23,
  ARTICLE_34,
  CHAPTERS,
  COUNTS,
  CROSS_REFERENCES,
  DEFINITIONS,
  DEFINITIONS_INTRO,
  IMPLEMENTING,
  IR_META,
  META,
  NACE_REFERENCES,
  RELATIVE_DEADLINES,
  SCOPE,
  SOURCE,
  TIMELINE,
  definitionAnchor,
  definitionUrls,
  formattedDefinitionText,
  naceCell,
} from "./source";

function definitionsPath(): string {
  return `/modules/${NIS2_SLUG}/definitions`;
}

const englishCorrigenda = META.corrigenda.filter((c) => c.english_impact);

const overview: SectionDoc = {
  id: "overview",
  slug: "overview",
  title: "Overview & legal basis",
  summary:
    "Directive (EU) 2022/2555 (NIS 2 Directive) as consolidated in 02022L2555-20221227, together with Commission Implementing Regulation (EU) 2024/2690. Measures for a high common level of cybersecurity across the Union. Unconsolidated amending acts: none.",
  citations: [
    "Directive (EU) 2022/2555 (CELEX 32022L2555)",
    "consolidated 02022L2555-20221227",
    "Commission Implementing Regulation (EU) 2024/2690 (CELEX 32024R2690)",
    "Article 41",
    "Article 44",
    "Article 45",
  ],
  source: NIS2_SOURCE,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Instrument", value: "Directive (EU) 2022/2555" },
        { label: "Full title", value: META.title },
        { label: "Date of the act", value: META.document_date },
        { label: "OJ publication", value: META.oj_reference },
        {
          label: "CELEX (authentic act)",
          value: META.base_celex,
          href: NIS2_EURLEX_BASE,
        },
        {
          label: "CELEX (consolidated)",
          value: META.pinned_text,
          href: META.official_url,
        },
        { label: "Consolidation label", value: META.pinned_text_label },
        { label: "ELI", value: META.eli, href: NIS2_ELI_PAGE },
        {
          label: "Consolidation ELI",
          value: META.pinned_consolidation_eli,
          href: META.pinned_consolidation_eli,
        },
        { label: "Entry into force", value: `${META.entry_into_force} (Article 45)` },
        { label: "Transposition deadline", value: "2024-10-17 (Article 41(1))" },
        { label: "Application of transposition measures", value: "2024-10-18 (Article 41(1))" },
        { label: "NIS1 repeal", value: META.repeals },
        {
          label: "Implementing Regulation",
          value: `${IR_META.celex}; entry into force ${IR_META.entry_into_force}`,
          href: NIS2_EURLEX_IR,
        },
        { label: "Articles", value: String(COUNTS.nis2_articles) },
        { label: "Chapters", value: String(COUNTS.nis2_chapters) },
        { label: "Annexes", value: String(COUNTS.nis2_annexes) },
        { label: "Amending acts in pin", value: "none (unconsolidated amending acts: none)" },
        { label: "Last verified", value: SOURCE.verification_date },
        {
          label: "SHA-256 (EN XHTML 02022L2555-20221227)",
          value: META.sha256["pinned_consolidation_02022L2555-20221227_EN_xhtml"],
        },
        {
          label: "SHA-256 (EN XHTML 32024R2690)",
          value: META.sha256["implementing_32024R2690_EN_xhtml"],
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
      text: `This module follows the English CELLAR XHTML of consolidated text ${META.pinned_text} (${META.pinned_text_label}). The authentic act is CELEX ${META.base_celex}, ${META.oj_reference}, document date ${META.document_date}. Entry into force: ${META.entry_into_force} (Article 45). ${META.pin_reason}`,
    },
    {
      type: "note",
      title: "No amending act",
      text: META.amendment_check_note,
    },
    {
      type: "h2",
      id: "english-corrigendum",
      text: "English corrigendum 32022L2555R(04)",
    },
    {
      type: "p",
      text: `${COUNTS.corrigenda_to_32022L2555_with_english} English corrigendum to the base act (${englishCorrigenda.map((c) => c.celex).join(", ") || "none"}), incorporated in the pinned text. Effect: Article 19(1), first sentence, “on 17 January 2025” replaced by “by 17 January 2025”. The other eight corrigenda have no English CELLAR expression.`,
    },
    {
      type: "h2",
      id: "implementing-regulation",
      text: "Commission Implementing Regulation (EU) 2024/2690",
    },
    {
      type: "p",
      text: `${IR_META.title} Document date ${IR_META.document_date}; ${IR_META.oj_reference}; entry into force ${IR_META.entry_into_force}. Legal basis: ${IR_META.legal_basis}. ${IR_META.application_date_note} ${IR_META.consolidation} Repeals: ${IR_META.repeals}.`,
    },
    {
      type: "excerpt",
      citation: "Implementing Regulation (EU) 2024/2690, Article 1",
      text: IR_META.scope_verbatim,
    },
    {
      type: "h2",
      id: "structure",
      text: "Structure",
    },
    {
      type: "table",
      caption: `${COUNTS.nis2_articles} articles in ${COUNTS.nis2_chapters} chapters; ${COUNTS.nis2_annexes} annexes.`,
      columns: ["Chapter", "Title", "Articles"],
      rows: CHAPTERS.map((c) => [
        c.chapter,
        c.title,
        `${c.articles[0]}–${c.articles[c.articles.length - 1]}`,
      ]),
    },
    {
      type: "table",
      caption: "Annex titles from the pinned consolidation.",
      columns: ["Annex", "Title"],
      rows: ANNEXES_INDEX.map((a) => [a.annex, a.title]),
    },
    {
      type: "h2",
      id: "what-this-module-publishes",
      text: "What this module publishes",
    },
    {
      type: "ul",
      items: [
        `Application timeline: all ${COUNTS.timeline_entries} verified dates plus ${COUNTS.relative_deadlines} relative deadlines, including transposition 17 October 2024 / application 18 October 2024 and Implementing Regulation entry into force 7 November 2024.`,
        `Scope: Articles 2–3 essential vs important entities, size threshold from Recommendation 2003/361/EC.`,
        `Annex I sectors of high criticality: ${COUNTS.annex_I_sectors} sectors / ${COUNTS.annex_I_table_rows} rows / ${COUNTS.annex_I_entity_entries} entity types.`,
        `Annex II other critical sectors: ${COUNTS.annex_II_sectors} sectors / ${COUNTS.annex_II_table_rows} rows / ${COUNTS.annex_II_entity_entries} entity types.`,
        `All ${COUNTS.article_6_definitions} Article 6 definitions (points (1)–(41)).`,
        `Article 21: ${COUNTS.article_21_minimum_measures} minimum cybersecurity risk-management measures (a)–(j).`,
        `Article 23 reporting: early warning 24 hours / incident notification 72 hours / final report one month; Implementing Regulation ${NIS2_IR_CELEX} significant-incident thresholds and annex.`,
        `Article 34 administrative fines: EUR 10 000 000 or 2 % (essential entities); EUR 7 000 000 or 1,4 % (important entities).`,
      ],
    },
    {
      type: "h2",
      id: "other-acts",
      text: "Other acts based on 32022L2555 (do not amend the Directive text)",
    },
    {
      type: "ul",
      items: [
        `Delegated acts based on 32022L2555: none in CELLAR. Implementing acts based on 32022L2555: ${NIS2_IR_CELEX} only.`,
        ...META.other_acts_based_on_32022L2555.map((a) =>
          a.title
            ? `${a.celex}: ${a.type} — ${a.title}`
            : `${a.celex}: ${a.type}${a.date ? ` (${a.date})` : ""}`,
        ),
      ],
    },
    {
      type: "note",
      title: "Legislative proposals (not law)",
      text: META.legislative_proposals
        .map((p) => `${p.celex} (${p.date}): ${p.status}`)
        .join(" "),
    },
    {
      type: "h2",
      id: "cross-references",
      text: "Cross-references to existing TechCodex modules",
    },
    {
      type: "meta",
      fields: [
        {
          label: "Module 5 — Cyber Resilience Act (CRA cites NIS2; 9 articles)",
          value: CRA_SLUG,
          href: CRA_MODULE_PATH,
        },
        {
          label: "Module 3 — NACE Rev. 2.1 / HS-CN (6 explicit Rev. 2 citations)",
          value: NACE_SLUG,
          href: NACE_MODULE_PATH,
        },
        {
          label: "Module 2 — REACH SVHC / OEL (NIS2 cites REACH)",
          value: REACH_SLUG,
          href: REACH_MODULE_PATH,
        },
        {
          label: "Module 4 — AI Act (no explicit citation)",
          value: "eu-ai-act-2024-1689",
          href: AI_ACT_MODULE_PATH,
        },
        {
          label: "Module 1 — Machinery Regulation (no explicit citation)",
          value: "eu-machinery-regulation-2023-1230",
          href: MACHINERY_MODULE_PATH,
        },
        {
          label: "Module 6 — Battery Regulation (no explicit citation)",
          value: "eu-battery-regulation-2023-1542",
          href: BATTERY_MODULE_PATH,
        },
      ],
    },
    {
      type: "ul",
      items: CROSS_REFERENCES.flatMap((cr) =>
        cr.references.map((r) => `${cr.module} (${cr.type}): ${r}`),
      ),
    },
  ],
};

const timelineItems: CatalogItem[] = TIMELINE.map((t, i) => ({
  id: `timeline-${t.date}-${String(i + 1).padStart(2, "0")}`,
  citation: t.provision,
  title: `${t.date} — ${t.event}`,
  text: [t.date, t.kind, t.provision, t.event].join(". "),
  part: t.kind,
}));

const timeline: SectionDoc = {
  id: "timeline",
  slug: "timeline",
  title: "Application timeline",
  summary: `All ${COUNTS.timeline_entries} verified dates in Directive (EU) 2022/2555 and Implementing Regulation (EU) 2024/2690, plus ${COUNTS.relative_deadlines} relative deadlines (including Art. 23 24h / 72h / one-month reporting).`,
  citations: [
    "Article 41",
    "Article 44",
    "Article 45",
    "Article 3",
    "Article 19(1)",
    "Article 23",
    "Article 27",
    "Article 40",
    "Commission Implementing Regulation (EU) 2024/2690, Article 16",
  ],
  source: NIS2_SOURCE,
  items: timelineItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Entries", value: String(COUNTS.timeline_entries) },
        { label: "Relative deadlines", value: String(COUNTS.relative_deadlines) },
        { label: "Entry into force", value: "2023-01-16" },
        { label: "Transposition deadline", value: "2024-10-17" },
        { label: "Application of transposition measures", value: "2024-10-18" },
        { label: "NIS1 repeal", value: "2024-10-18" },
        { label: "Implementing Regulation entry into force", value: "2024-11-07" },
      ],
    },
    {
      type: "h2",
      id: "dates",
      text: "Verified dates (2022–2028)",
    },
    {
      type: "table",
      caption: `Every date in the Module 7 primary-source timeline (${COUNTS.timeline_entries} entries).`,
      columns: ["Date", "Kind", "Provision", "Event"],
      rows: TIMELINE.map((t) => [t.date, t.kind, t.provision, t.event]),
    },
    {
      type: "h2",
      id: "relative-deadlines",
      text: "Relative deadlines and periods",
    },
    {
      type: "table",
      caption: `${COUNTS.relative_deadlines} relative rules (not calendar dates).`,
      columns: ["Provision", "Rule"],
      rows: RELATIVE_DEADLINES.map((r) => [r.provision, r.rule]),
    },
  ],
};

const scopeItems: CatalogItem[] = [
  ...SCOPE.essential_entities_art_3_1.map((text, i) => ({
    id: `essential-${String(i + 1).padStart(2, "0")}`,
    citation: "Article 3(1)",
    title: text,
    text,
    part: "essential",
  })),
  {
    id: "important-art-3-2",
    citation: "Article 3(2)",
    title: "Important entities",
    text: SCOPE.important_entities_art_3_2,
    part: "important",
  },
];

const scopeEntities: SectionDoc = {
  id: "scope-entities",
  slug: "scope-entities",
  title: "Scope — essential and important entities",
  summary:
    "Articles 2–3: size-cap from Recommendation 2003/361/EC, entities in scope regardless of size, and the essential vs important classification.",
  citations: [
    "Article 1",
    "Article 2",
    "Article 3",
    "Recommendation 2003/361/EC",
    "Directive (EU) 2022/2557",
    "Regulation (EU) 2022/2554",
  ],
  source: NIS2_SOURCE,
  items: scopeItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Essential entities (Art. 3(1))", value: String(SCOPE.essential_entities_art_3_1.length) },
        { label: "Size recommendation", value: "2003/361/EC Annex Article 2" },
        { label: "Art. 3(4) of that Annex", value: "disapplied (NIS2 Art. 2(1) last sentence)" },
      ],
    },
    {
      type: "h2",
      id: "size-threshold",
      text: "Size threshold (Recommendation 2003/361/EC)",
    },
    {
      type: "p",
      text: SCOPE.size_threshold.rule,
    },
    {
      type: "ul",
      items: [
        SCOPE.size_threshold.recommendation_2003_361_annex_art_2_1,
        SCOPE.size_threshold.recommendation_2003_361_annex_art_2_2,
        SCOPE.size_threshold.art_3_4_of_annex_disapplied,
        `Source: ${SCOPE.size_threshold.source}`,
      ],
    },
    {
      type: "h2",
      id: "essential",
      text: "Essential entities — Article 3(1)",
    },
    {
      type: "ol",
      items: SCOPE.essential_entities_art_3_1,
    },
    {
      type: "h2",
      id: "important",
      text: "Important entities — Article 3(2)",
    },
    {
      type: "p",
      text: SCOPE.important_entities_art_3_2,
    },
    {
      type: "h2",
      id: "article-1",
      text: "Article 1 — Subject matter",
    },
    {
      type: "excerpt",
      citation: "Article 1",
      text: SCOPE.art_1_verbatim,
    },
    {
      type: "h2",
      id: "article-2",
      text: "Article 2 — Scope",
    },
    {
      type: "excerpt",
      citation: "Article 2",
      text: SCOPE.art_2_verbatim,
    },
    {
      type: "h2",
      id: "article-3",
      text: "Article 3 — Essential and important entities",
    },
    {
      type: "excerpt",
      citation: "Article 3",
      text: SCOPE.art_3_verbatim,
    },
  ],
};

const annexIItems: CatalogItem[] = ANNEX_I_ENTITIES.map((e) => ({
  id: `annex-i-r${e.row}-e${e.entityIndex + 1}`,
  citation: `Annex I, row ${e.row}`,
  title: e.entityText,
  text: [
    `${e.sectorNumber}. ${e.sector}`,
    e.subsector,
    e.entityText,
    naceCell(e),
  ]
    .filter((part) => part && part !== "—")
    .join(". "),
  part: `${e.sectorNumber}. ${e.sector}`,
  href: e.explicit_nace ? NACE_MODULE_PATH : undefined,
}));

const annexISectors: SectionDoc = {
  id: "annex-i-sectors",
  slug: "annex-i-sectors",
  title: "Annex I — Sectors of high criticality",
  summary: `${COUNTS.annex_I_sectors} sectors, ${COUNTS.annex_I_table_rows} table rows, ${COUNTS.annex_I_entity_entries} entity types. Includes the explicit NACE Rev. 2 citation in sector 5 (Health), linked to Module 3.`,
  citations: ["Annex I", "Article 2", "Article 3"],
  source: NIS2_SOURCE,
  items: annexIItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Sectors", value: String(COUNTS.annex_I_sectors) },
        { label: "Table rows", value: String(COUNTS.annex_I_table_rows) },
        { label: "Entity types", value: String(COUNTS.annex_I_entity_entries) },
        { label: "Subsectors", value: String(COUNTS.annex_I_subsectors) },
        { label: "Title", value: ANNEX_I_TITLE },
        {
          label: "NACE Rev. 2 (Health, division 21)",
          value: NACE_SLUG,
          href: NACE_MODULE_PATH,
        },
      ],
    },
    {
      type: "table",
      caption: `${COUNTS.annex_I_table_rows} Annex I rows (${COUNTS.annex_I_entity_entries} entity types).`,
      columns: ["Row", "Sector", "Subsector", "Type of entity", "NACE"],
      rows: ANNEX_I_ROWS.map((r) => [
        String(r.row),
        `${r.sectorNumber}. ${r.sector}`,
        r.subsector || "—",
        r.type_of_entity_verbatim,
        naceCell(r),
      ]),
    },
    {
      type: "h2",
      id: "nace-rev-2",
      text: "Explicit NACE Rev. 2 citation (Health)",
    },
    {
      type: "p",
      text: NACE_REFERENCES.filter((n) => n.location.startsWith("Annex I"))
        .map((n) => {
          const c = n.module_3_crosswalk;
          return `${n.location}: “${n.verbatim_phrase}” (${c.nace_rev2_heading}). Inverted Module 3 mapping reaches NACE Rev. 2.1 division(s) ${c.nace_rev2_1_divisions_reached_when_inverted.join(", ")}. ${c.division_level_statements_in_published_table.join(" ")} See ${NACE_MODULE_PATH}.`;
        })
        .join(" "),
    },
    {
      type: "h2",
      id: "verbatim",
      text: "Annex I — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Annex I",
      text: ANNEX_I_VERBATIM,
    },
  ],
};

const annexIIItems: CatalogItem[] = ANNEX_II_ENTITIES.map((e) => {
  const isReach = /1907\/2006/.test(e.type_of_entity_verbatim);
  return {
    id: `annex-ii-r${e.row}-e${e.entityIndex + 1}`,
    citation: `Annex II, row ${e.row}`,
    title: e.entityText,
    text: [
      `${e.sectorNumber}. ${e.sector}`,
      e.subsector,
      e.entityText,
      naceCell(e),
      isReach ? `REACH (/modules/${REACH_SLUG})` : "",
    ]
      .filter((part) => part && part !== "—")
      .join(". "),
    part: `${e.sectorNumber}. ${e.sector}`,
    href: e.explicit_nace ? NACE_MODULE_PATH : isReach ? REACH_MODULE_PATH : undefined,
  };
});

const annexIISectors: SectionDoc = {
  id: "annex-ii-sectors",
  slug: "annex-ii-sectors",
  title: "Annex II — Other critical sectors",
  summary: `${COUNTS.annex_II_sectors} sectors, ${COUNTS.annex_II_table_rows} table rows, ${COUNTS.annex_II_entity_entries} entity types. Includes five explicit NACE Rev. 2 manufacturing citations (linked to Module 3) and the REACH citation in sector 3 (linked to Module 2).`,
  citations: [
    "Annex II",
    "Article 2",
    "Article 3",
    "Regulation (EC) No 1907/2006",
  ],
  source: NIS2_SOURCE,
  items: annexIIItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Sectors", value: String(COUNTS.annex_II_sectors) },
        { label: "Table rows", value: String(COUNTS.annex_II_table_rows) },
        { label: "Entity types", value: String(COUNTS.annex_II_entity_entries) },
        { label: "Subsectors", value: String(COUNTS.annex_II_subsectors) },
        { label: "Title", value: ANNEX_II_TITLE },
        {
          label: "NACE Rev. 2 manufacturing citations",
          value: NACE_SLUG,
          href: NACE_MODULE_PATH,
        },
        {
          label: "REACH (Annex II sector 3)",
          value: REACH_SLUG,
          href: REACH_MODULE_PATH,
        },
      ],
    },
    {
      type: "table",
      caption: `${COUNTS.annex_II_table_rows} Annex II rows (${COUNTS.annex_II_entity_entries} entity types).`,
      columns: ["Row", "Sector", "Subsector", "Type of entity", "NACE"],
      rows: ANNEX_II_ROWS.map((r) => [
        String(r.row),
        `${r.sectorNumber}. ${r.sector}`,
        r.subsector || "—",
        r.type_of_entity_verbatim,
        naceCell(r),
      ]),
    },
    {
      type: "h2",
      id: "nace-rev-2",
      text: "Explicit NACE Rev. 2 citations (Manufacturing)",
    },
    {
      type: "table",
      caption: `${COUNTS.explicit_nace_rev2_references} explicit NACE Rev. 2 references in NIS2 (one in Annex I, five in Annex II). The Directive cites NACE Rev. 2; Rev. 2.1 values are the inverted Module 3 correspondence only.`,
      columns: ["Location", "Verbatim phrase", "NACE Rev. 2 heading", "Rev. 2.1 divisions (inverted)"],
      rows: NACE_REFERENCES.map((n) => [
        n.location,
        n.verbatim_phrase,
        n.module_3_crosswalk.nace_rev2_heading,
        n.module_3_crosswalk.nace_rev2_1_divisions_reached_when_inverted.join(", "),
      ]),
    },
    {
      type: "note",
      title: "Reading note (Module 3 inverted mapping)",
      text: "Where the inverted mapping reaches more than one Rev. 2.1 division (27, 28, 30), part of the Rev. 2 division moved. The NIS2 scope text itself still refers to NACE Rev. 2, so the Rev. 2 division remains the legal reference; the Rev. 2.1 mapping is an aid for classification lookups only.",
    },
    {
      type: "h2",
      id: "reach",
      text: "REACH citation (Annex II sector 3)",
    },
    {
      type: "p",
      text: `NIS2 Annex II sector 3 refers to Regulation (EC) No 1907/2006 Article 3, points (9) and (14), and Article 3, point (3) (substances, mixtures, articles). See ${REACH_MODULE_PATH}.`,
    },
    {
      type: "h2",
      id: "verbatim",
      text: "Annex II — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Annex II",
      text: ANNEX_II_VERBATIM,
    },
  ],
};

const definitionItems: CatalogItem[] = DEFINITIONS.map((d) => {
  const urls = definitionUrls(d);
  return {
    id: definitionAnchor(d.number),
    citation: `Article 6, point ${d.label}`,
    title: d.term,
    text: formattedDefinitionText(d),
    href: `${definitionsPath()}#${urls.fragment}`,
    html: urls.html,
    md: urls.md,
    json: urls.json,
    part: d.origin,
  };
});

const definitions: SectionDoc = {
  id: "definitions",
  slug: "definitions",
  title: "Article 6 definitions",
  summary: `All ${COUNTS.article_6_definitions} official Article 6 definitions from consolidated text ${NIS2_CONSOLIDATION_ID}. Numbered (1) to (41).`,
  citations: ["Article 6"],
  source: NIS2_SOURCE,
  items: definitionItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Definitions", value: String(COUNTS.article_6_definitions) },
        { label: "Numbering", value: "(1) to (41)" },
        { label: "Consolidation", value: NIS2_CONSOLIDATION_ID, href: NIS2_EURLEX_CONSOLIDATED },
        { label: "(1)", value: "network and information system" },
        { label: "(6)", value: "incident" },
        { label: "(20)", value: "DNS service provider" },
        { label: "(21)", value: "top-level domain name registry" },
        { label: "(39)", value: "managed service provider" },
        { label: "(40)", value: "managed security service provider" },
      ],
    },
    {
      type: "note",
      title: "Printed term in point (4)",
      text: "Art. 6 point (4) term is printed as ‘national cybersecurity strategy ’ with a trailing space before the closing quote; reproduced as printed.",
    },
    {
      type: "p",
      text: DEFINITIONS_INTRO,
    },
    {
      type: "deflist",
      items: DEFINITIONS.map((d) => ({
        term: `${d.label} ${d.term}`,
        citation: `Article 6, point ${d.label}`,
        definition: formattedDefinitionText(d),
      })),
    },
  ],
};

const riskItems: CatalogItem[] = [
  ...ARTICLE_21.minimum_measures.map((m) => ({
    id: `art-21-${m.point}`,
    citation: `Article 21(2), point (${m.point})`,
    title: `Article 21(2)(${m.point})`,
    text: m.verbatim,
    part: "art-21",
  })),
  ...ARTICLE_23.reporting_steps.map((s, i) => ({
    id: `art-23-step-${i + 1}`,
    citation: s.provision,
    title: s.step,
    text: `${s.deadline} (${s.provision})`,
    part: "art-23",
  })),
  ...IMPLEMENTING.significant_incident_provisions.map((a) => ({
    id: `ir-art-${a.article}`,
    citation: `${NIS2_IR_CELEX} Article ${a.article}`,
    title: `IR Article ${a.article} — ${a.title}`,
    text: a.verbatim,
    part: "32024R2690",
  })),
];

const irAnnexSubsectionCount = IMPLEMENTING.annex_sections.reduce(
  (n, s) => n + s.subsections.length,
  0,
);

const riskManagementReporting: SectionDoc = {
  id: "risk-management-reporting",
  slug: "risk-management-reporting",
  title: "Risk-management measures and incident reporting",
  summary: `Article 21 ${COUNTS.article_21_minimum_measures} minimum measures (a)–(j); Article 23 significant-incident reporting (24 hours / 72 hours / one month); Implementing Regulation ${NIS2_IR_CELEX} thresholds (including EUR 500 000 or 5 %) and annex (${COUNTS.implementing_regulation_annex_top_level_sections} top-level sections / ${COUNTS.implementing_regulation_annex_subsections} subsections).`,
  citations: [
    "Article 21",
    "Article 23",
    "Commission Implementing Regulation (EU) 2024/2690",
  ],
  source: NIS2_SOURCE,
  items: riskItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Art. 21(2) measures", value: String(COUNTS.article_21_minimum_measures) },
        { label: "Art. 23 early warning", value: "within 24 hours of becoming aware" },
        { label: "Art. 23 incident notification", value: "within 72 hours of becoming aware" },
        { label: "Art. 23 final report", value: "not later than one month after the incident notification" },
        { label: "Trust service providers", value: "incident notification within 24 hours (Art. 23(4), second subparagraph)" },
        {
          label: "Implementing Regulation",
          value: NIS2_IR_CELEX,
          href: NIS2_EURLEX_IR,
        },
        { label: "IR Art. 3(1)(a) financial threshold", value: "EUR 500 000 or 5 % of total annual turnover, whichever is lower" },
      ],
    },
    {
      type: "h2",
      id: "article-21-measures",
      text: "Article 21(2) — minimum measures (a)–(j)",
    },
    {
      type: "deflist",
      items: ARTICLE_21.minimum_measures.map((m) => ({
        term: `(${m.point})`,
        citation: `Article 21(2), point (${m.point})`,
        definition: m.verbatim,
      })),
    },
    {
      type: "h2",
      id: "article-21-verbatim",
      text: "Article 21 — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Article 21",
      text: ARTICLE_21.verbatim,
    },
    {
      type: "h2",
      id: "article-23-reporting",
      text: "Article 23 — reporting steps",
    },
    {
      type: "table",
      caption: "Article 23(4) notification steps.",
      columns: ["Step", "Deadline", "Provision"],
      rows: ARTICLE_23.reporting_steps.map((s) => [s.step, s.deadline, s.provision]),
    },
    {
      type: "p",
      text: `Significant incident criteria, Art. 23(3): ${ARTICLE_23.significant_incident_criteria_art_23_3}`,
    },
    {
      type: "h2",
      id: "article-23-verbatim",
      text: "Article 23 — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Article 23",
      text: ARTICLE_23.verbatim,
    },
    {
      type: "h2",
      id: "ir-thresholds",
      text: `Implementing Regulation ${NIS2_IR_CELEX} — significant-incident thresholds`,
    },
    {
      type: "p",
      text: `${IR_META.title} Entry into force ${IR_META.entry_into_force}. ${IR_META.application_date_note}`,
    },
    ...IMPLEMENTING.significant_incident_provisions.flatMap((a) => [
      {
        type: "h3" as const,
        id: `ir-article-${a.article}`,
        text: `IR Article ${a.article} — ${a.title}`,
      },
      {
        type: "excerpt" as const,
        citation: `Implementing Regulation (EU) 2024/2690, Article ${a.article}`,
        text: a.verbatim,
      },
    ]),
    {
      type: "h2",
      id: "ir-annex",
      text: "IR Annex — technical and methodological requirements",
    },
    {
      type: "p",
      text: `${COUNTS.implementing_regulation_annex_top_level_sections} top-level sections, ${irAnnexSubsectionCount} subsections.`,
    },
    {
      type: "table",
      caption: "Annex structure of 32024R2690.",
      columns: ["Section", "Subsections"],
      rows: IMPLEMENTING.annex_sections.map((s) => [
        s.heading,
        s.subsections.length ? s.subsections.join("; ") : "—",
      ]),
    },
    {
      type: "excerpt",
      citation: "Implementing Regulation (EU) 2024/2690, Annex",
      text: IMPLEMENTING.annex_verbatim,
    },
  ],
};

const fineItems: CatalogItem[] = [
  {
    id: "art-34-4-essential",
    citation: ARTICLE_34.essential_entities_cap.provision,
    title: "Essential entities — administrative fines",
    text: [
      ARTICLE_34.essential_entities_cap.provision,
      ARTICLE_34.essential_entities_cap.amount,
      ARTICLE_34.essential_entities_cap.turnover,
      ARTICLE_34.essential_entities_cap.rule,
    ].join(". "),
    part: "essential",
  },
  {
    id: "art-34-5-important",
    citation: ARTICLE_34.important_entities_cap.provision,
    title: "Important entities — administrative fines",
    text: [
      ARTICLE_34.important_entities_cap.provision,
      ARTICLE_34.important_entities_cap.amount,
      ARTICLE_34.important_entities_cap.turnover,
      ARTICLE_34.important_entities_cap.rule,
    ].join(". "),
    part: "important",
  },
];

const enforcementFines: SectionDoc = {
  id: "enforcement-fines",
  slug: "enforcement-fines",
  title: "Article 34 — Administrative fines",
  summary:
    "Essential entities: a maximum of at least EUR 10 000 000 or 2 % of total worldwide annual turnover, whichever is higher. Important entities: a maximum of at least EUR 7 000 000 or 1,4 %, whichever is higher. Infringements of Article 21 or 23.",
  citations: ["Article 34", "Article 21", "Article 23"],
  source: NIS2_SOURCE,
  items: fineItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        {
          label: "Essential entities (Art. 34(4))",
          value: `${ARTICLE_34.essential_entities_cap.amount} or ${ARTICLE_34.essential_entities_cap.turnover}`,
        },
        {
          label: "Important entities (Art. 34(5))",
          value: `${ARTICLE_34.important_entities_cap.amount} or ${ARTICLE_34.important_entities_cap.turnover}`,
        },
        { label: "Rule", value: ARTICLE_34.essential_entities_cap.rule },
      ],
    },
    {
      type: "table",
      caption: "Article 34 administrative-fine caps.",
      columns: ["Entities", "Provision", "Amount", "Turnover", "Rule"],
      rows: [
        [
          "Essential",
          ARTICLE_34.essential_entities_cap.provision,
          ARTICLE_34.essential_entities_cap.amount,
          ARTICLE_34.essential_entities_cap.turnover,
          ARTICLE_34.essential_entities_cap.rule,
        ],
        [
          "Important",
          ARTICLE_34.important_entities_cap.provision,
          ARTICLE_34.important_entities_cap.amount,
          ARTICLE_34.important_entities_cap.turnover,
          ARTICLE_34.important_entities_cap.rule,
        ],
      ],
    },
    {
      type: "h2",
      id: "verbatim",
      text: "Article 34 — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Article 34",
      text: ARTICLE_34.verbatim,
    },
  ],
};

export const nis2Module: ModuleDoc = {
  id: NIS2_ID,
  slug: NIS2_SLUG,
  title: "EU NIS2 Directive (Directive (EU) 2022/2555)",
  shortTitle: "NIS2 Directive 2022/2555",
  status: "live",
  version: `2022-12-27 (consolidated ${NIS2_CONSOLIDATION_ID}; implementing ${NIS2_IR_CELEX})`,
  officialCitation: META.title,
  officialSource: NIS2_BASE_SOURCE,
  effectiveDate: "2024-10-18",
  lastVerified: SOURCE.verification_date,
  publishedDate: META.publication_date,
  summary: `Live dataset of Directive (EU) 2022/2555 as consolidated in ${NIS2_CONSOLIDATION_ID} (unconsolidated amending acts: none) and Commission Implementing Regulation (EU) 2024/2690. Publishes all ${COUNTS.timeline_entries} dates and ${COUNTS.relative_deadlines} relative deadlines, Articles 2–3 essential vs important entities, Annex I (${COUNTS.annex_I_sectors} sectors / ${COUNTS.annex_I_table_rows} rows / ${COUNTS.annex_I_entity_entries} entity types), Annex II (${COUNTS.annex_II_sectors} sectors / ${COUNTS.annex_II_table_rows} rows / ${COUNTS.annex_II_entity_entries} entity types), all ${COUNTS.article_6_definitions} Article 6 definitions, Article 21 (${COUNTS.article_21_minimum_measures} measures) and Article 23 reporting, Article 34 fines (EUR 10 000 000 / 2 % and EUR 7 000 000 / 1,4 %), and ${NIS2_IR_CELEX} thresholds and annex.`,
  sections: [
    overview,
    timeline,
    scopeEntities,
    annexISectors,
    annexIISectors,
    definitions,
    riskManagementReporting,
    enforcementFines,
  ],
};

