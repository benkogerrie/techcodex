import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import {
  BATTERY_MODULE_PATH,
  ESPR_BASE_SOURCE,
  ESPR_CONSOLIDATION_ID,
  ESPR_ELI_PAGE,
  ESPR_EURLEX_BASE,
  ESPR_ID,
  ESPR_SLUG,
  ESPR_SOURCE,
  NACE_MODULE_PATH,
  REACH_MODULE_PATH,
} from "./meta";
import {
  ANNEXES_INDEX,
  ARTICLES_INDEX,
  CHAPTERS,
  COUNTS,
  CROSS_REFERENCES,
  DEFINITIONS,
  DEFINITIONS_CLOSING,
  DESTRUCTION,
  DPP,
  DPP_STANDARDS,
  ECODESIGN,
  META,
  RELATIVE_DEADLINES,
  SCOPE,
  SECONDARY_ACTS,
  SOURCE,
  SURVEILLANCE,
  TIMELINE,
  VERBATIM_ARTICLES,
  WORKING_PLAN,
  definitionAnchor,
  definitionUrls,
  formattedDefinitionText,
} from "./source";

function definitionsPath(): string {
  return `/modules/${ESPR_SLUG}/definitions`;
}

const englishCorrigenda = META.corrigenda.filter((c) => c.english_impact);
const dppRegistry = SECONDARY_ACTS.find((a) => a.celex === "32026R1778")!;
const dppStandardsAct = SECONDARY_ACTS.find((a) => a.celex === "32026D1736")!;
const disclosureIr = SECONDARY_ACTS.find((a) => a.celex === "32026R0002")!;
const derogationsDr = SECONDARY_ACTS.find((a) => a.celex === "32026R0296")!;
const forumDecision = SECONDARY_ACTS.find((a) => a.celex === "32024D2779")!;

const overview: SectionDoc = {
  id: "overview",
  slug: "overview",
  title: "Overview & legal basis",
  summary:
    "Regulation (EU) 2024/1781 establishing a framework for the setting of ecodesign requirements for sustainable products (ESPR), as consolidated in 02024R1781-20240628. Covers the Digital Product Passport, the Working Plan 2025–2030 (COM(2025) 187 final, 52025DC0187), and the Chapter VI prohibition on destruction of unsold consumer products. Published but not in this text: Regulation (EU) 2026/2810, which moves the date in Article 79(1)(a)(i) from 31 December 2026 to 31 December 2028.",
  citations: [
    "Regulation (EU) 2024/1781 (CELEX 32024R1781)",
    "consolidated 02024R1781-20240628",
    "Article 1",
    "Article 3",
    "Article 80",
    "COM(2025) 187 final (CELEX 52025DC0187)",
  ],
  source: ESPR_SOURCE,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Instrument", value: "Regulation (EU) 2024/1781" },
        { label: "Full title", value: META.title },
        { label: "Date of the act", value: META.document_date },
        { label: "OJ publication", value: META.oj_reference },
        {
          label: "CELEX (authentic act)",
          value: META.base_celex,
          href: ESPR_EURLEX_BASE,
        },
        {
          label: "CELEX (consolidated)",
          value: META.pinned_consolidation,
          href: META.official_url,
        },
        { label: "Consolidation label", value: META.pinned_consolidation_label },
        { label: "ELI", value: META.eli, href: ESPR_ELI_PAGE },
        {
          label: "Consolidation ELI",
          value: META.pinned_consolidation_eli,
          href: META.pinned_consolidation_eli,
        },
        { label: "Entry into force", value: `${META.entry_into_force} (Article 80)` },
        { label: "Articles", value: String(COUNTS.articles) },
        { label: "Chapters", value: String(COUNTS.chapters) },
        { label: "Annexes", value: String(COUNTS.annexes) },
        { label: "Article 2 definitions", value: String(COUNTS.article_2_definitions) },
        { label: "Amending acts in pin", value: "none (not in the pin: 32026R2810)" },
        { label: "Working Plan 2025–2030", value: `${WORKING_PLAN.celex} (${WORKING_PLAN.document}, ${WORKING_PLAN.date})` },
        { label: "Last verified", value: SOURCE.verification_date },
        {
          label: "SHA-256 (EN XHTML 02024R1781-20240628)",
          value: META.sha256["pinned_consolidation_02024R1781-20240628_EN_xhtml"],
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
      text: `This module follows the English CELLAR XHTML of consolidated text ${META.pinned_consolidation} (${META.pinned_consolidation_label}). The authentic act is CELEX ${META.base_celex}, ${META.oj_reference}, document date ${META.document_date}. Entry into force: ${META.entry_into_force} (Article 80). ${META.pin_reason}`,
    },
    {
      type: "note",
      title: "Amending act not in this text",
      text: META.amendment_check_note,
    },
    {
      type: "h2",
      id: "english-corrigenda",
      text: "English corrigenda",
    },
    {
      type: "p",
      text: `${COUNTS.corrigenda_to_32024R1781_with_english} English corrigenda to the base act (${englishCorrigenda.map((c) => c.celex).join(", ")}), incorporated in the pinned text. ${COUNTS.corrigenda_to_32024R1781} corrigenda exist in total; 32024R1781R(03) (DEU), 32024R1781R(04) (CES) and 32024R1781R(05) (DAN, ITA) have no English impact. 32024R1781R(05) is not incorporated in the pinned consolidation work.`,
    },
    {
      type: "table",
      caption: "Corrigenda to 32024R1781.",
      columns: ["CELEX", "Date", "English impact", "In pinned text", "Effect"],
      rows: META.corrigenda.map((c) => [
        c.celex,
        c.date,
        c.english_impact ? "yes" : "no",
        c.incorporated_in_pinned_consolidation ? "yes" : "no",
        c.english_effect ?? c.note ?? "—",
      ]),
    },
    {
      type: "h2",
      id: "subject-matter-and-scope",
      text: "Subject matter and scope (Articles 1 and 3)",
    },
    {
      type: "excerpt",
      citation: "Article 1",
      text: SCOPE.art_1_verbatim,
    },
    {
      type: "excerpt",
      citation: "Article 3",
      text: SCOPE.art_3_verbatim,
    },
    {
      type: "h2",
      id: "repeals-and-amendments",
      text: "Repeals and amendments",
    },
    {
      type: "ul",
      items: [
        ...META.repeals,
        ...META.amends.map((a) => `Amends ${a}`),
        ...META.implicitly_repeals.map((a) => `Implicitly repeals ${a}`),
      ],
    },
    {
      type: "h2",
      id: "chapter-article-annex-structure",
      text: "Chapter, article and annex structure",
    },
    {
      type: "table",
      caption: `${COUNTS.chapters} chapters covering Articles 1–${COUNTS.articles}.`,
      columns: ["Chapter", "Title", "Articles"],
      rows: CHAPTERS.map((c) => [
        c.chapter,
        c.title,
        `${c.first_article}–${c.last_article}`,
      ]),
    },
    {
      type: "table",
      caption: `${COUNTS.annexes} annexes.`,
      columns: ["Annex", "Title"],
      rows: ANNEXES_INDEX.map((a) => [a.annex, a.title]),
    },
    {
      type: "h2",
      id: "working-plan-2025-2030",
      text: "Working Plan 2025–2030 (52025DC0187)",
    },
    {
      type: "p",
      text: `${WORKING_PLAN.document} of ${WORKING_PLAN.date}: ${WORKING_PLAN.title}. ${WORKING_PLAN.status} Accompanying: ${WORKING_PLAN.accompanying}`,
    },
    {
      type: "h2",
      id: "secondary-acts",
      text: "Delegated, implementing and related acts",
    },
    {
      type: "table",
      caption: `${COUNTS.delegated_implementing_and_related_acts} related acts based on or citing 32024R1781.`,
      columns: ["CELEX", "Type", "Entry into force", "Legal basis"],
      rows: SECONDARY_ACTS.map((a) => [
        a.celex,
        a.type,
        a.entry_into_force,
        a.legal_basis ?? a.eli,
      ]),
    },
    {
      type: "h2",
      id: "cross-references",
      text: "Cross-references to other TechCodex modules",
    },
    {
      type: "p",
      text: `Battery Regulation (Module 6): ESPR Article 78 adds Article 77(10) to Regulation (EU) 2023/1542 (unique identifier upload to the ESPR registry). See ${BATTERY_MODULE_PATH}. REACH (Module 2): Article 2(27)(a) “substance of concern” cites REACH Articles 57 and 59(1); Article 2 closing paragraph applies REACH Article 3(1)–(2) definitions of “substance” and “mixture”. See ${REACH_MODULE_PATH}. NACE/CN (Module 3): Annex VII commodity codes are taken from CN as in Regulation (EEC) No 2658/87 in the version in force on 28 June 2024; no occurrence of “NACE” in the pinned text. See ${NACE_MODULE_PATH}.`,
    },
    {
      type: "ul",
      items: CROSS_REFERENCES.flatMap((c) =>
        c.references.map((r) => `${c.module} — ${r}`),
      ),
    },
    {
      type: "h2",
      id: "what-this-module-publishes",
      text: "What this module publishes",
    },
    {
      type: "ul",
      items: [
        `All ${COUNTS.timeline_entries} dated timeline entries and ${COUNTS.relative_deadlines} relative deadlines`,
        `All ${COUNTS.article_2_definitions} Article 2 definitions`,
        `Article 5 product aspects (${ECODESIGN.product_aspects_art_5_1.length}) and Annex I product parameters (${COUNTS.annex_I_product_parameters}) plus Annex II`,
        `Chapter III Digital Product Passport, Annex III (${COUNTS.annex_III_dpp_data_elements} data elements), Implementing Regulation 32026R1778 and ${DPP_STANDARDS.length} harmonised standards in Decision 32026D1736`,
        `Chapter VI destruction ban, Annex VII (${COUNTS.annex_VII_cn_entries} CN codes in ${COUNTS.annex_VII_groups} groups), 32026R0002 and 32026R0296`,
        `Working Plan 2025–2030 (52025DC0187) and Chapters X–XIV market surveillance, conformity and Article 74 penalties, Annexes IV and V`,
      ],
    },
  ],
  items: ARTICLES_INDEX.map((a) => ({
    id: `article-${a.article}`,
    citation: `Article ${a.article}`,
    title: a.title,
    text: `${a.chapter}: Article ${a.article} — ${a.title}`,
    part: "articles-index",
  })),
  itemsLayout: "table",
};

const timelineItems: CatalogItem[] = [
  ...TIMELINE.map((t, i) => ({
    id: `timeline-${String(i + 1).padStart(2, "0")}`,
    citation: t.provision,
    title: t.date,
    text: t.event,
    part: t.kind,
  })),
  ...RELATIVE_DEADLINES.map((d, i) => ({
    id: `relative-${String(i + 1).padStart(2, "0")}`,
    citation: d.provision,
    title: d.provision,
    text: d.rule,
    part: "relative",
  })),
];

const timeline: SectionDoc = {
  id: "timeline",
  slug: "timeline",
  title: "Timeline",
  summary: `${COUNTS.timeline_entries} dated events from signature (13 June 2024) through 12 May 2031, plus ${COUNTS.relative_deadlines} relative deadlines (application periods, documentation retention, customs interconnection, disclosure windows).`,
  citations: [
    "Article 80",
    "Article 13(1)",
    "Article 25(1)",
    "Article 79",
    "52025DC0187",
    "32026R0002",
    "32026R0296",
    "32026R1778",
    "32026D1736",
  ],
  source: ESPR_SOURCE,
  items: timelineItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Dated entries", value: String(COUNTS.timeline_entries) },
        { label: "Relative deadlines", value: String(COUNTS.relative_deadlines) },
        { label: "Entry into force", value: "2024-07-18 (Article 80)" },
        { label: "DPP registry deadline", value: "2026-07-19 (Article 13(1))" },
        { label: "Destruction ban (Annex VII)", value: "2026-07-19 (Article 25(1))" },
      ],
    },
    {
      type: "table",
      caption: `${COUNTS.timeline_entries} dated events.`,
      columns: ["Date", "Provision", "Event", "Kind"],
      rows: TIMELINE.map((t) => [t.date, t.provision, t.event, t.kind]),
    },
    {
      type: "h2",
      id: "relative-deadlines",
      text: "Relative deadlines",
    },
    {
      type: "table",
      caption: `${COUNTS.relative_deadlines} relative deadlines (no single calendar date, or a period running from another event).`,
      columns: ["Provision", "Rule"],
      rows: RELATIVE_DEADLINES.map((d) => [d.provision, d.rule]),
    },
  ],
};

const definitionItems: CatalogItem[] = DEFINITIONS.map((d) => {
  const urls = definitionUrls(d);
  return {
    id: definitionAnchor(d.number),
    citation: `Article 2, point ${d.label}`,
    title: d.term,
    text: formattedDefinitionText(d),
    href: `${definitionsPath()}#${urls.fragment}`,
    html: urls.html,
    md: urls.md,
    json: urls.json,
    part: "art-2",
  };
});

const definitions: SectionDoc = {
  id: "definitions",
  slug: "definitions",
  title: "Article 2 definitions",
  summary: `All ${COUNTS.article_2_definitions} official Article 2 definitions from consolidated text ${ESPR_CONSOLIDATION_ID}, numbered (1) to (58), plus the closing paragraph applying SME, REACH, waste, market-surveillance and related definitions by reference.`,
  citations: ["Article 2"],
  source: ESPR_SOURCE,
  items: definitionItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Article 2 definitions", value: String(COUNTS.article_2_definitions) },
        { label: "Consolidation", value: ESPR_CONSOLIDATION_ID, href: META.official_url },
        { label: "(1)", value: "product" },
        { label: "(6)", value: "ecodesign" },
        { label: "(27)", value: "substance of concern" },
        { label: "(28)", value: "digital product passport" },
        { label: "(37)", value: "unsold consumer product" },
      ],
    },
    {
      type: "p",
      text: "For the purposes of this Regulation, the following definitions apply (Article 2):",
    },
    {
      type: "deflist",
      items: DEFINITIONS.map((d) => ({
        term: `${d.label} ${d.term}`,
        citation: `Article 2, point ${d.label}`,
        definition: formattedDefinitionText(d),
      })),
    },
    {
      type: "h2",
      id: "closing-paragraph",
      text: "Definitions applied by reference",
    },
    {
      type: "excerpt",
      citation: "Article 2, closing paragraph",
      text: DEFINITIONS_CLOSING,
    },
  ],
};

const annexIItems: CatalogItem[] = ECODESIGN.annex_I.items.map((it) => ({
  id: `annex-i-${it.point}`,
  citation: `Annex I, point (${it.point})`,
  title: `Annex I (${it.point})`,
  text: it.verbatim,
  part: "annex-i",
}));

const aspectItems: CatalogItem[] = ECODESIGN.product_aspects_art_5_1.map((aspect, i) => ({
  id: `art-5-1-${String.fromCharCode(97 + i)}`,
  citation: `Article 5(1), point (${String.fromCharCode(97 + i)})`,
  title: aspect,
  text: aspect,
  part: "art-5-1",
}));

const ecodesignParameters: SectionDoc = {
  id: "ecodesign-parameters",
  slug: "ecodesign-parameters",
  title: "Ecodesign requirements and product parameters",
  summary: `Chapter II (Articles 4–8): empowerment to adopt delegated acts, ${ECODESIGN.product_aspects_art_5_1.length} Article 5(1) product aspects, performance and information requirements, and Annex I (${COUNTS.annex_I_product_parameters} product parameters) plus the Annex II procedure for defining performance requirements.`,
  citations: ["Article 4", "Article 5", "Article 6", "Article 7", "Article 8", "Annex I", "Annex II"],
  source: ESPR_SOURCE,
  items: [...aspectItems, ...annexIItems],
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Article 5(1) product aspects", value: String(ECODESIGN.product_aspects_art_5_1.length) },
        { label: "Annex I parameters", value: String(COUNTS.annex_I_product_parameters) },
        { label: "First delegated act (not before)", value: "19 July 2025 (Article 4(7))" },
      ],
    },
    {
      type: "h2",
      id: "article-4",
      text: ECODESIGN.articles["4"].title,
    },
    {
      type: "excerpt",
      citation: "Article 4",
      text: ECODESIGN.articles["4"].verbatim,
    },
    {
      type: "h2",
      id: "article-5",
      text: ECODESIGN.articles["5"].title,
    },
    {
      type: "excerpt",
      citation: "Article 5",
      text: ECODESIGN.articles["5"].verbatim,
    },
    {
      type: "table",
      caption: "Article 5(1) product aspects.",
      columns: ["Point", "Product aspect"],
      rows: ECODESIGN.product_aspects_art_5_1.map((aspect, i) => [
        `(${String.fromCharCode(97 + i)})`,
        aspect,
      ]),
    },
    {
      type: "h2",
      id: "article-6",
      text: ECODESIGN.articles["6"].title,
    },
    {
      type: "excerpt",
      citation: "Article 6",
      text: ECODESIGN.articles["6"].verbatim,
    },
    {
      type: "h2",
      id: "article-7",
      text: ECODESIGN.articles["7"].title,
    },
    {
      type: "excerpt",
      citation: "Article 7",
      text: ECODESIGN.articles["7"].verbatim,
    },
    {
      type: "h2",
      id: "article-8",
      text: ECODESIGN.articles["8"].title,
    },
    {
      type: "excerpt",
      citation: "Article 8",
      text: ECODESIGN.articles["8"].verbatim,
    },
    {
      type: "h2",
      id: "annex-i",
      text: "Annex I — Product parameters",
    },
    {
      type: "table",
      caption: `${COUNTS.annex_I_product_parameters} Annex I product parameters.`,
      columns: ["Point", "Parameter"],
      rows: ECODESIGN.annex_I.items.map((it) => [it.point, it.verbatim]),
    },
    {
      type: "excerpt",
      citation: "Annex I",
      text: ECODESIGN.annex_I.verbatim,
    },
    {
      type: "h2",
      id: "annex-ii",
      text: "Annex II — Procedure for defining performance requirements",
    },
    {
      type: "excerpt",
      citation: "Annex II",
      text: ECODESIGN.annex_II_verbatim,
    },
    {
      type: "note",
      title: "REACH / substances of concern",
      text: `Article 5(1)(g) and Annex I point (f) address substances of concern. Article 2(27)(a) cites REACH Article 57 criteria identified in accordance with Article 59(1). See ${REACH_MODULE_PATH}.`,
    },
  ],
};

const annexIiiItems: CatalogItem[] = DPP.annex_III.items.map((it) => ({
  id: `annex-iii-${it.point}`,
  citation: `Annex III, point (${it.point})`,
  title: `Annex III (${it.point})`,
  text: it.verbatim,
  part: "annex-iii",
}));

const dppStandardItems: CatalogItem[] = DPP_STANDARDS.map((s) => {
  const code = s.match(/^EN \d+/)?.[0]?.replace(/\s+/g, "-").toLowerCase() ?? s;
  return {
    id: code,
    citation: "32026D1736",
    title: s,
    text: s,
    part: "harmonised-standard",
  };
});

const digitalProductPassport: SectionDoc = {
  id: "digital-product-passport",
  slug: "digital-product-passport",
  title: "Digital Product Passport",
  summary: `Chapter III (Articles 9–15): Digital Product Passport, unique identifiers, the registry (deadline 19 July 2026), customs controls, Annex III (${COUNTS.annex_III_dpp_data_elements} data elements), Implementing Regulation (EU) 2026/1778 (32026R1778) and ${DPP_STANDARDS.length} harmonised standards in Implementing Decision (EU) 2026/1736 (32026D1736).`,
  citations: [
    "Article 9",
    "Article 10",
    "Article 11",
    "Article 12",
    "Article 13",
    "Article 14",
    "Article 15",
    "Annex III",
    "32026R1778",
    "32026D1736",
  ],
  source: ESPR_SOURCE,
  items: [...annexIiiItems, ...dppStandardItems],
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Chapter", value: DPP.chapter },
        { label: "Annex III data elements", value: String(COUNTS.annex_III_dpp_data_elements) },
        { label: "Registry deadline", value: DPP.registry_deadline },
        {
          label: "Registry implementing regulation",
          value: `${dppRegistry.celex}; entry into force ${dppRegistry.entry_into_force}`,
        },
        {
          label: "Harmonised standards decision",
          value: `${dppStandardsAct.celex}; ${DPP_STANDARDS.length} standards; entry into force ${dppStandardsAct.entry_into_force}`,
        },
        {
          label: "Battery registry cross-link",
          value: `Article 13(1) stores unique identifiers for batteries as referred to in Article 77(3) of Regulation (EU) 2023/1542`,
          href: BATTERY_MODULE_PATH,
        },
      ],
    },
    ...(["9", "10", "11", "12", "13", "14", "15"] as const).flatMap((n) => [
      { type: "h2" as const, id: `article-${n}`, text: `Article ${n} — ${DPP.articles[n].title}` },
      { type: "excerpt" as const, citation: `Article ${n}`, text: DPP.articles[n].verbatim },
    ]),
    {
      type: "h2",
      id: "annex-iii",
      text: "Annex III — Digital product passport data elements",
    },
    {
      type: "table",
      caption: `${COUNTS.annex_III_dpp_data_elements} Annex III data elements.`,
      columns: ["Point", "Element"],
      rows: DPP.annex_III.items.map((it) => [it.point, it.verbatim]),
    },
    {
      type: "excerpt",
      citation: "Annex III",
      text: DPP.annex_III.verbatim,
    },
    {
      type: "h2",
      id: "registry-32026r1778",
      text: "Implementing Regulation (EU) 2026/1778 (DPP registry)",
    },
    {
      type: "p",
      text: `${dppRegistry.title}. Document date ${dppRegistry.document_date}; ${dppRegistry.oj}; entry into force ${dppRegistry.entry_into_force}; ELI ${dppRegistry.eli}. Legal basis: ${dppRegistry.legal_basis}. ${dppRegistry.scope_art_1}`,
    },
    {
      type: "note",
      title: "Batteries",
      text: `32026R1778 Article 1(1)(b): registry arrangements apply to batteries covered by Article 77 of Regulation (EU) 2023/1542. ESPR Article 78 adds Article 77(10) to that Regulation (upload of the unique identifier in the ESPR registry). See ${BATTERY_MODULE_PATH}.`,
    },
    {
      type: "h2",
      id: "standards-32026d1736",
      text: "Implementing Decision (EU) 2026/1736 (harmonised standards)",
    },
    {
      type: "p",
      text: `${dppStandardsAct.title}. Document date ${dppStandardsAct.document_date}; ${dppStandardsAct.oj}; entry into force ${dppStandardsAct.entry_into_force}. ${dppStandardsAct.effect ?? ""}`,
    },
    {
      type: "ol",
      items: DPP_STANDARDS,
    },
    {
      type: "note",
      title: "CN / TARIC",
      text: `Annex III point (d) refers to relevant commodity codes, such as a TARIC code as defined in Regulation (EEC) No 2658/87. See ${NACE_MODULE_PATH}.`,
    },
  ],
};

const annexViiItems: CatalogItem[] = DESTRUCTION.annex_VII.entries.map((e) => ({
  id: `cn-${e.commodity_code}`,
  citation: `Annex VII, CN ${e.commodity_code}`,
  title: `CN ${e.commodity_code} — ${e.group_name}`,
  text: `${e.commodity_code} ${e.description}`,
  part: `group-${e.group}`,
  href: `${NACE_MODULE_PATH}`,
}));

const unsoldGoodsDestruction: SectionDoc = {
  id: "unsold-goods-destruction",
  slug: "unsold-goods-destruction",
  title: "Destruction of unsold consumer products",
  summary: `Chapter VI (Articles 23–26): general prevention principle, annual disclosure, prohibition on destruction of Annex VII products from 19 July 2026 (${COUNTS.annex_VII_cn_entries} CN codes in ${COUNTS.annex_VII_groups} groups — apparel and footwear), Implementing Regulation (EU) 2026/2 (32026R0002) and Delegated Regulation (EU) 2026/296 (32026R0296).`,
  citations: [
    "Article 23",
    "Article 24",
    "Article 25",
    "Article 26",
    "Annex VII",
    "32026R0002",
    "32026R0296",
  ],
  source: ESPR_SOURCE,
  items: annexViiItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Chapter", value: DESTRUCTION.chapter },
        { label: "Prohibition starts", value: DESTRUCTION.application.prohibition_start },
        { label: "Micro and small enterprises", value: DESTRUCTION.application.micro_small },
        { label: "Medium-sized enterprises", value: DESTRUCTION.application.medium_sized },
        { label: "Annex VII CN entries", value: String(COUNTS.annex_VII_cn_entries) },
        { label: "Disclosure implementing act", value: disclosureIr.celex },
        { label: "Derogations delegated act", value: derogationsDr.celex },
      ],
    },
    ...(["23", "24", "25", "26"] as const).flatMap((n) => [
      {
        type: "h2" as const,
        id: `article-${n}`,
        text: `Article ${n} — ${DESTRUCTION.articles[n].title}`,
      },
      {
        type: "excerpt" as const,
        citation: `Article ${n}`,
        text: DESTRUCTION.articles[n].verbatim,
      },
    ]),
    {
      type: "h2",
      id: "annex-vii",
      text: "Annex VII — CN codes whose destruction is prohibited",
    },
    {
      type: "p",
      text: "The commodity codes and descriptions are taken from the combined nomenclature as referred to in Article 1(2) of Regulation (EEC) No 2658/87 and as set out in Annex I thereto, in the version in force on 28 June 2024.",
    },
    {
      type: "table",
      caption: `${COUNTS.annex_VII_cn_entries} CN entries in ${COUNTS.annex_VII_groups} groups.`,
      columns: ["Group", "CN code", "Description"],
      rows: DESTRUCTION.annex_VII.entries.map((e) => [
        `${e.group}. ${e.group_name}`,
        e.commodity_code,
        e.description,
      ]),
    },
    {
      type: "excerpt",
      citation: "Annex VII",
      text: DESTRUCTION.annex_VII.verbatim,
    },
    {
      type: "note",
      title: "Module 3 — Combined Nomenclature",
      text: `Look up these codes in ${NACE_MODULE_PATH}. There is no NACE citation in the pinned ESPR text. Article 8(a) requires delegated acts to list commodity codes as set out in Annex I to Regulation (EEC) No 2658/87.`,
    },
    {
      type: "h2",
      id: "implementing-32026r0002",
      text: "Implementing Regulation (EU) 2026/2 (disclosure format)",
    },
    {
      type: "p",
      text: `${disclosureIr.title}. Document date ${disclosureIr.document_date}; ${disclosureIr.oj}; entry into force ${disclosureIr.entry_into_force}; application ${disclosureIr.application}. Legal basis: ${disclosureIr.legal_basis}. Article 3: ${disclosureIr.key_provisions?.art_3}. Article 7: ${disclosureIr.key_provisions?.art_7}`,
    },
    {
      type: "h2",
      id: "delegated-32026r0296",
      text: "Delegated Regulation (EU) 2026/296 (derogations)",
    },
    {
      type: "p",
      text: `${derogationsDr.title}. Document date ${derogationsDr.document_date}; ${derogationsDr.oj}; entry into force ${derogationsDr.entry_into_force}; application ${derogationsDr.application}. Legal basis: ${derogationsDr.legal_basis}. ${derogationsDr.key_provisions?.art_2_derogations}. ${derogationsDr.key_provisions?.art_3} ${derogationsDr.key_provisions?.art_6}`,
    },
    {
      type: "note",
      title: "Enterprise size",
      text: DESTRUCTION.application.large,
    },
  ],
};

const workingPlanEnforcement: SectionDoc = {
  id: "working-plan-enforcement",
  slug: "working-plan-enforcement",
  title: "Working plan, market surveillance and penalties",
  summary: `Working Plan 2025–2030 (COM(2025) 187 final, 52025DC0187) under Article 18; Ecodesign Forum (32024D2779); Chapters VIII–XIV conformity, notification, market surveillance, safeguard procedures, delegated powers and Article 74 penalties; Annex IV (Module A) and Annex V (EU declaration of conformity). No EU-level numeric fine cap.`,
  citations: [
    "Article 18",
    "Article 19",
    "Article 74",
    "Article 66",
    "Article 67",
    "Annex IV",
    "Annex V",
    "52025DC0187",
    "32024D2779",
  ],
  source: ESPR_SOURCE,
  items: [
    {
      id: "working-plan-52025dc0187",
      citation: WORKING_PLAN.celex,
      title: WORKING_PLAN.document,
      text: `${WORKING_PLAN.title}. ${WORKING_PLAN.status}`,
      part: "working-plan",
    },
    {
      id: "ecodesign-forum-32024d2779",
      citation: forumDecision.celex,
      title: forumDecision.title,
      text: `Entry into force ${forumDecision.entry_into_force}. ${forumDecision.legal_basis}`,
      part: "forum",
    },
    {
      id: "art-74-penalties",
      citation: "Article 74",
      title: "Penalties",
      text: SURVEILLANCE.penalties_art_74.note,
      part: "penalties",
    },
  ],
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Working plan", value: `${WORKING_PLAN.celex} (${WORKING_PLAN.document})` },
        { label: "Working plan date", value: WORKING_PLAN.date },
        { label: "Ecodesign Forum", value: forumDecision.celex },
        { label: "Article 74 minimum penalties", value: SURVEILLANCE.penalties_art_74.minimum_penalty_types.join("; ") },
        { label: "EU-level fine cap", value: SURVEILLANCE.penalties_art_74.note },
      ],
    },
    {
      type: "h2",
      id: "working-plan",
      text: "Working Plan 2025–2030",
    },
    {
      type: "p",
      text: `${WORKING_PLAN.document} of ${WORKING_PLAN.date}: ${WORKING_PLAN.title}. ${WORKING_PLAN.status} Accompanying: ${WORKING_PLAN.accompanying}`,
    },
    {
      type: "excerpt",
      citation: "Article 18",
      text: VERBATIM_ARTICLES.art_18,
    },
    {
      type: "h2",
      id: "ecodesign-forum",
      text: "Ecodesign Forum and Member States Expert Group",
    },
    {
      type: "p",
      text: `${forumDecision.title}. Document date ${forumDecision.document_date}; ${forumDecision.oj}; entry into force ${forumDecision.entry_into_force}. Legal basis: ${forumDecision.legal_basis}.`,
    },
    {
      type: "excerpt",
      citation: "Article 19",
      text: VERBATIM_ARTICLES.art_19,
    },
    {
      type: "excerpt",
      citation: "Article 20",
      text: VERBATIM_ARTICLES.art_20,
    },
    {
      type: "h2",
      id: "conformity-and-surveillance",
      text: "Conformity, market surveillance and safeguard procedures",
    },
    {
      type: "table",
      caption: "Chapters VIII–XIV covered in this section.",
      columns: ["Chapter", "Title", "Articles"],
      rows: SURVEILLANCE.chapters.map((c) => [
        c.chapter,
        c.title,
        `${c.first_article}–${c.last_article}`,
      ]),
    },
    {
      type: "excerpt",
      citation: "Article 66",
      text: SURVEILLANCE.articles["66"].verbatim,
    },
    {
      type: "excerpt",
      citation: "Article 67",
      text: SURVEILLANCE.articles["67"].verbatim,
    },
    {
      type: "h2",
      id: "article-74",
      text: "Article 74 — Penalties",
    },
    {
      type: "excerpt",
      citation: "Article 74",
      text: SURVEILLANCE.penalties_art_74.verbatim,
    },
    {
      type: "ul",
      items: SURVEILLANCE.penalties_art_74.minimum_penalty_types.map(
        (t) => `Minimum penalty type: ${t}`,
      ),
    },
    {
      type: "note",
      title: "No EU-level numeric fine cap",
      text: SURVEILLANCE.penalties_art_74.note,
    },
    {
      type: "h2",
      id: "annex-iv",
      text: "Annex IV — Internal production control (Module A)",
    },
    {
      type: "excerpt",
      citation: "Annex IV",
      text: SURVEILLANCE.annex_IV_verbatim,
    },
    {
      type: "h2",
      id: "annex-v",
      text: "Annex V — EU declaration of conformity",
    },
    {
      type: "excerpt",
      citation: "Annex V",
      text: SURVEILLANCE.annex_V_verbatim,
    },
    {
      type: "h2",
      id: "legislative-proposals",
      text: "Legislative proposals proposing to amend 32024R1781 (not law)",
    },
    {
      type: "table",
      caption: `${COUNTS.legislative_proposals_proposing_to_amend} proposals. Not amending acts.`,
      columns: ["CELEX", "Date", "Title"],
      rows: META.legislative_proposals_proposing_to_amend.map((p) => [
        p.celex,
        p.date,
        p.title,
      ]),
    },
  ],
};

export const esprModule: ModuleDoc = {
  id: ESPR_ID,
  slug: ESPR_SLUG,
  title: "EU Ecodesign for Sustainable Products Regulation (EU) 2024/1781",
  shortTitle: "ESPR 2024/1781",
  status: "live",
  version: `2024-06-28 (consolidated ${ESPR_CONSOLIDATION_ID})`,
  officialCitation: META.title,
  officialSource: ESPR_BASE_SOURCE,
  effectiveDate: META.entry_into_force,
  lastVerified: SOURCE.verification_date,
  publishedDate: META.publication_date,
  summary: `Live dataset of Regulation (EU) 2024/1781 as consolidated in ${ESPR_CONSOLIDATION_ID} (not in the pin: 32026R2810). Publishes all ${COUNTS.timeline_entries} dates and ${COUNTS.relative_deadlines} relative deadlines, all ${COUNTS.article_2_definitions} Article 2 definitions, Article 5 product aspects and Annex I (${COUNTS.annex_I_product_parameters} parameters), the Digital Product Passport (Chapter III, Annex III ${COUNTS.annex_III_dpp_data_elements} elements, 32026R1778, 32026D1736), the Chapter VI destruction ban (Annex VII ${COUNTS.annex_VII_cn_entries} CN codes, 32026R0002, 32026R0296), and the Working Plan 2025–2030 (52025DC0187) with market surveillance and Article 74 penalties. Cross-links Battery Regulation, REACH and NACE/CN.`,
  sections: [
    overview,
    timeline,
    definitions,
    ecodesignParameters,
    digitalProductPassport,
    unsoldGoodsDestruction,
    workingPlanEnforcement,
  ],
};
