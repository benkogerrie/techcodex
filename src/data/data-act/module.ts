import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import {
  AI_ACT_MODULE_PATH,
  DATA_ACT_CELEX_BASE,
  DATA_ACT_ELI_PAGE,
  DATA_ACT_EURLEX_BASE,
  DATA_ACT_ID,
  DATA_ACT_NO_EN_CONSOLIDATION,
  DATA_ACT_PINNED_TEXT,
  DATA_ACT_SLUG,
  DATA_ACT_SOURCE,
  NIS2_MODULE_PATH,
} from "./meta";
import {
  ART_13_BLACKLIST,
  ART_13_GREYLIST,
  ARTICLES_INDEX,
  CHAPTERS,
  CORE,
  COUNTS,
  CROSS_REFERENCES,
  DEFINITIONS,
  FINAL,
  META,
  RELATED_ACTS,
  RELATIVE_DEADLINES,
  SCOPE,
  TIMELINE,
  VERBATIM_ARTICLES,
  VERIFICATION_DATE,
  definitionAnchor,
  definitionUrls,
  formattedDefinitionText,
} from "./source";

function definitionsPath(): string {
  return `/modules/${DATA_ACT_SLUG}/definitions`;
}

const englishCorrigenda = META.corrigenda.filter((c) => c.english_impact);
const modelTerms = RELATED_ACTS.find((a) => a.celex === "32026H2394")!;
const vehicleGuidance = RELATED_ACTS.find((a) => a.celex === "52025XC05026")!;

function excerptBlocks(articleNumbers: number[]): SectionDoc["blocks"] {
  return articleNumbers.flatMap((n) => [
    {
      type: "h2" as const,
      id: `article-${n}`,
      text: `Article ${n} — ${ARTICLES_INDEX.find((a) => a.article === n)?.title ?? ""}`,
    },
    {
      type: "excerpt" as const,
      citation: `Article ${n}`,
      text: VERBATIM_ARTICLES[`art_${n}`],
    },
  ]);
}

function obligationItems(chapterKey: string, part: string): CatalogItem[] {
  return CORE[chapterKey].points.map((p, i) => ({
    id: `${part}-${String(i + 1).padStart(2, "0")}`,
    citation: p.ref,
    title: p.ref,
    text: p.point,
    part,
  }));
}

const overview: SectionDoc = {
  id: "overview",
  slug: "overview",
  title: "Overview & legal basis",
  summary:
    "Regulation (EU) 2023/2854 on harmonised rules on fair access to and use of data (Data Act), pinned on the original Official Journal English text 32023R2854. No English consolidated version exists: 02023R2854-20231222 has expressions only in DAN, DEU, FIN, NLD, SLV and SPA. Covers IoT/connected-product data sharing, FRAND B2B terms, Art. 13 unfair clauses, B2G exceptional need, cloud switching, international governmental access, interoperability, and enforcement. English corrigendum 32023R2854R(01); non-binding acts 32026H2394 and 52025XC05026.",
  citations: [
    "Regulation (EU) 2023/2854 (CELEX 32023R2854)",
    "Article 1",
    "Article 50",
    "32023R2854R(01)",
    "32026H2394",
    "52025XC05026",
  ],
  source: DATA_ACT_SOURCE,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Instrument", value: "Regulation (EU) 2023/2854 (Data Act)" },
        { label: "Full title", value: META.title },
        { label: "Date of the act", value: META.document_date },
        { label: "OJ publication", value: META.oj_reference },
        {
          label: "CELEX (pinned English text)",
          value: META.base_celex,
          href: DATA_ACT_EURLEX_BASE,
        },
        { label: "Pinned text kind", value: META.pinned_text_kind },
        { label: "ELI", value: META.eli, href: DATA_ACT_ELI_PAGE },
        { label: "Entry into force", value: `${META.entry_into_force} (Article 50)` },
        { label: "General application", value: "2025-09-12 (Article 50)" },
        { label: "Articles", value: String(COUNTS.articles) },
        { label: "Chapters", value: String(COUNTS.chapters) },
        { label: "Annexes", value: String(COUNTS.annexes) },
        { label: "Recitals", value: String(COUNTS.recitals) },
        { label: "Article 2 definitions", value: String(COUNTS.article_2_definitions) },
        { label: "Amending acts", value: "none (unconsolidated amending acts: none)" },
        {
          label: "SHA-256 (EN XHTML 32023R2854)",
          value: META.sha256,
        },
        { label: "Last verified", value: VERIFICATION_DATE },
      ],
    },
    {
      type: "h2",
      id: "pinned-text",
      text: "Pinned original English text",
    },
    {
      type: "p",
      text: `This module follows the English CELLAR XHTML of the original Official Journal text ${DATA_ACT_PINNED_TEXT} (${META.pinned_text_kind}). The authentic act is CELEX ${META.base_celex}, ${META.oj_reference}, document date ${META.document_date}. Entry into force: ${META.entry_into_force} (Article 50). ${META.pin_reason}`,
    },
    {
      type: "note",
      title: `No English version of ${DATA_ACT_NO_EN_CONSOLIDATION}`,
      text: `CELLAR links one consolidated CELEX, ${DATA_ACT_NO_EN_CONSOLIDATION}, which has expressions only in DAN, DEU, FIN, NLD, SLV and SPA. A CELLAR XHTML request for ${DATA_ACT_NO_EN_CONSOLIDATION} with Accept-Language eng returns HTTP 404. That consolidated CELEX incorporates R(02)–R(07) (none with an English expression) and does not incorporate English corrigendum 32023R2854R(01). The latest authoritative English text is therefore the base act 32023R2854 EN, read together with 32023R2854R(01).`,
    },
    {
      type: "note",
      title: "No amending act",
      text: META.amendment_check_note,
    },
    {
      type: "h2",
      id: "english-corrigendum",
      text: "English corrigendum 32023R2854R(01)",
    },
    {
      type: "p",
      text: `${COUNTS.corrigenda_to_base_act_with_english_expression} English corrigendum to the base act (${englishCorrigenda.map((c) => c.celex).join(", ")}). It is not incorporated in the pinned English XHTML. ${COUNTS.corrigenda_to_base_act} corrigenda exist in total; R(02)–R(07) have no English impact.`,
    },
    {
      type: "table",
      caption: "Corrigenda to 32023R2854.",
      columns: ["CELEX", "Date", "English impact", "In pinned EN text", "Effect"],
      rows: META.corrigenda.map((c) => [
        c.celex,
        c.document_date,
        c.english_impact ? "yes" : "no",
        c.incorporated_in_consolidated_celex ? "consolidated CELEX only (no EN)" : "no",
        c.english_effect ?? c.effect_native ?? "—",
      ]),
    },
    {
      type: "h2",
      id: "subject-matter-and-scope",
      text: "Subject matter and scope (Article 1)",
    },
    {
      type: "excerpt",
      citation: "Article 1",
      text: SCOPE.art_1_verbatim,
    },
    {
      type: "h2",
      id: "amendments-made-by-the-data-act",
      text: "Acts amended by the Data Act",
    },
    {
      type: "ul",
      items: META.amends.map((a) => `Amends ${a}`),
    },
    {
      type: "h2",
      id: "chapter-article-structure",
      text: "Chapter and article structure",
    },
    {
      type: "table",
      caption: `${COUNTS.chapters} chapters covering Articles 1–${COUNTS.articles}. No annexes.`,
      columns: ["Chapter", "Title", "Articles"],
      rows: CHAPTERS.map((c) => [c.chapter, c.title, c.articles.join(", ")]),
    },
    {
      type: "h2",
      id: "non-binding-acts",
      text: "Non-binding acts based on 32023R2854",
    },
    {
      type: "p",
      text: `CELLAR records ${COUNTS.acts_based_on_or_completing} works based on or completing 32023R2854. None is a binding delegated or implementing act. Article 41 required the Commission to recommend model contractual terms before 12 September 2025; Recommendation (EU) 2026/2394 is dated ${modelTerms.date} and published ${modelTerms.published}.`,
    },
    {
      type: "table",
      caption: "Acts based on or completing 32023R2854 (non-binding).",
      columns: ["CELEX", "Kind", "Date", "Title"],
      rows: RELATED_ACTS.map((a) => [a.celex, a.kind, a.date, a.title]),
    },
    {
      type: "h2",
      id: "cross-references",
      text: "Cross-references to other Union acts and TechCodex modules",
    },
    {
      type: "p",
      text: `GDPR (Regulation (EU) 2016/679) prevails in a conflict with this Regulation (Article 1(5)); Chapter II complements GDPR Articles 15 and 20. Data Governance Act (Regulation (EU) 2022/868) is cited for data intermediation services (Article 2(10)), the EDIB (Article 42) and the committee (Article 46). Database Directive 96/9/EC: Article 43 provides that the sui generis right in Article 7 of that Directive shall not apply when data is obtained from or generated by a connected product or related service. The AI Act (Module 4) is not cited in 32023R2854 (adopted later); CELLAR records 32024R1689 as citing 32023R2854. See ${AI_ACT_MODULE_PATH}. NIS2 is not cited in the English text (0 occurrences of 2022/2555); any link is thematic only. See ${NIS2_MODULE_PATH}.`,
    },
    {
      type: "ul",
      items: CROSS_REFERENCES.flatMap((c) =>
        c.explicit
          ? c.references.map((r) => `${c.target} — ${r}`)
          : [`${c.target} — ${c.note ?? "not cited"}`],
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
        `Chapter II IoT / connected-product B2C and B2B data sharing (Articles 3–7)`,
        `Chapters III–IV FRAND data sharing and Article 13 unfair contractual terms (${COUNTS.art_13_4_black_list_terms} blacklist + ${COUNTS.art_13_5_grey_list_terms} greylist clauses)`,
        `Chapter V B2G exceptional need (Articles 14–22)`,
        `Chapter VI cloud switching and portability, including Article 29 switching-fee abolition`,
        `Chapters VII–VIII international governmental access and interoperability`,
        `Chapter IX enforcement, English corrigendum 32023R2854R(01), and non-binding acts 32026H2394 and 52025XC05026`,
      ],
    },
  ],
  items: ARTICLES_INDEX.map((a) => ({
    id: `article-${a.article}`,
    citation: `Article ${a.article}`,
    title: a.title,
    text: `Chapter ${a.chapter}: Article ${a.article} — ${a.title}`,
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
  summary: `${COUNTS.timeline_entries} dated events from signature (13 December 2023) through 12 September 2028, plus ${COUNTS.relative_deadlines} relative deadlines. Entry into force 11 January 2024; general application 12 September 2025; Article 3(1) connected-product design 12 September 2026; Article 29(1) cloud switching-fee abolition 12 January 2027; Chapter IV existing long-term contracts 12 September 2027; evaluation 12 September 2028.`,
  citations: ["Article 50", "Article 29", "Article 40", "Article 41", "Article 49"],
  source: DATA_ACT_SOURCE,
  items: timelineItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Dated entries", value: String(COUNTS.timeline_entries) },
        { label: "Relative deadlines", value: String(COUNTS.relative_deadlines) },
        { label: "Entry into force", value: "2024-01-11 (Article 50)" },
        { label: "General application", value: "2025-09-12 (Article 50)" },
        { label: "Article 3(1) connected products", value: "2026-09-12 (Article 50)" },
        { label: "Article 29(1) switching-fee abolition", value: "2027-01-12" },
        { label: "Chapter IV long-term contracts", value: "2027-09-12 (Article 50)" },
        { label: "Evaluation", value: "2028-09-12 (Article 49)" },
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
    {
      type: "h2",
      id: "article-50",
      text: "Article 50 — Entry into force and application",
    },
    {
      type: "excerpt",
      citation: "Article 50",
      text: FINAL.art_50_verbatim,
    },
    {
      type: "h2",
      id: "article-49",
      text: "Article 49 — Evaluation and review",
    },
    {
      type: "excerpt",
      citation: "Article 49",
      text: FINAL.art_49_verbatim,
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
  summary: `All ${COUNTS.article_2_definitions} official Article 2 definitions from original English text ${DATA_ACT_PINNED_TEXT}, numbered (1) to (43). Point (41) is printed without the opening quotation mark and is reproduced as printed.`,
  citations: ["Article 2"],
  source: DATA_ACT_SOURCE,
  items: definitionItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Article 2 definitions", value: String(COUNTS.article_2_definitions) },
        { label: "Pinned text", value: DATA_ACT_PINNED_TEXT, href: META.official_url },
        { label: "(1)", value: "data" },
        { label: "(5)", value: "connected product" },
        { label: "(8)", value: "data processing service" },
        { label: "(13)", value: "data holder" },
        { label: "(34)", value: "switching" },
        { label: "(41)", value: "open interoperability specification" },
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
      type: "note",
      title: "Point (41) as printed",
      text: `Article 2 point (41) is printed without the opening quotation mark: "open interoperability specification’ means ...". Reproduced as printed.`,
    },
  ],
};

const iotDataSharing: SectionDoc = {
  id: "iot-data-sharing",
  slug: "iot-data-sharing",
  title: "Chapter II — IoT and connected-product data sharing",
  summary:
    "Chapter II (Articles 3–7): B2C and B2B data sharing for connected products and related services. Article 3(1) design obligation applies to connected products and related services placed on the market after 12 September 2026. Covers user access, third-party sharing, gatekeeper exclusion, trade-secret safeguards, and the SME exemption in Article 7.",
  citations: ["Article 3", "Article 4", "Article 5", "Article 6", "Article 7"],
  source: DATA_ACT_SOURCE,
  items: obligationItems("chapter_II", "ch-ii"),
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Chapter", value: CORE.chapter_II.chapter },
        { label: "Articles", value: "3–7" },
        { label: "Article 3(1) application", value: "2026-09-12 (Article 50)" },
        { label: "Gatekeepers", value: "Not eligible third parties (Article 5(3); DMA 2022/1925)" },
      ],
    },
    ...excerptBlocks([3, 4, 5, 6, 7]),
    {
      type: "h2",
      id: "chapter-ii-points",
      text: "Verified Chapter II points",
    },
    {
      type: "table",
      caption: `${CORE.chapter_II.points.length} verified Chapter II obligation points.`,
      columns: ["Provision", "Point"],
      rows: CORE.chapter_II.points.map((p) => [p.ref, p.point]),
    },
  ],
};

const frandUnfairTerms: SectionDoc = {
  id: "frand-unfair-terms",
  slug: "frand-unfair-terms",
  title: "Chapters III–IV — FRAND data sharing and unfair contractual terms",
  summary: `Chapter III (Articles 8–12) FRAND terms, compensation, dispute settlement and technical protection; Chapter IV (Article 13) unfair contractual terms unilaterally imposed on another enterprise — ${COUNTS.art_13_4_black_list_terms} blacklist clauses and ${COUNTS.art_13_5_grey_list_terms} greylist clauses. Chapter IV applies to contracts concluded after 12 September 2025, and from 12 September 2027 to specified pre-existing long-term contracts.`,
  citations: [
    "Article 8",
    "Article 9",
    "Article 10",
    "Article 11",
    "Article 12",
    "Article 13",
  ],
  source: DATA_ACT_SOURCE,
  items: [
    ...obligationItems("chapter_III", "ch-iii"),
    ...obligationItems("chapter_IV", "ch-iv"),
    ...ART_13_BLACKLIST.map((c) => ({
      id: `art-13-4-${c.point}`,
      citation: `Article 13(4)(${c.point})`,
      title: `Blacklist (${c.point})`,
      text: c.text,
      part: "blacklist",
    })),
    ...ART_13_GREYLIST.map((c) => ({
      id: `art-13-5-${c.point}`,
      citation: `Article 13(5)(${c.point})`,
      title: `Greylist (${c.point})`,
      text: c.text,
      part: "greylist",
    })),
  ],
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "FRAND", value: "Article 8(1) — fair, reasonable and non-discriminatory" },
        { label: "Article 13(4) blacklist", value: String(COUNTS.art_13_4_black_list_terms) },
        { label: "Article 13(5) greylist", value: String(COUNTS.art_13_5_grey_list_terms) },
        { label: "Chapter IV new contracts", value: "from 2025-09-12" },
        { label: "Chapter IV long-term existing contracts", value: "from 2027-09-12" },
      ],
    },
    ...excerptBlocks([8, 9, 10, 11, 12, 13]),
    {
      type: "h2",
      id: "art-13-blacklist",
      text: "Article 13(4) — blacklist (shall be unfair)",
    },
    {
      type: "table",
      caption: `${COUNTS.art_13_4_black_list_terms} blacklist clauses.`,
      columns: ["Point", "Term"],
      rows: ART_13_BLACKLIST.map((c) => [`(${c.point})`, c.text]),
    },
    {
      type: "h2",
      id: "art-13-greylist",
      text: "Article 13(5) — greylist (presumed unfair)",
    },
    {
      type: "table",
      caption: `${COUNTS.art_13_5_grey_list_terms} greylist clauses.`,
      columns: ["Point", "Term"],
      rows: ART_13_GREYLIST.map((c) => [`(${c.point})`, c.text]),
    },
  ],
};

const b2gExceptionalNeed: SectionDoc = {
  id: "b2g-exceptional-need",
  slug: "b2g-exceptional-need",
  title: "Chapter V — B2G data sharing on an exceptional need",
  summary:
    "Chapter V (Articles 14–22): making data available to public sector bodies, the Commission, the European Central Bank and Union bodies on the basis of an exceptional need (public emergency or a specific public-interest task). Article 14 prints “other than public sectors bodies”, reproduced as printed.",
  citations: [
    "Article 14",
    "Article 15",
    "Article 16",
    "Article 17",
    "Article 18",
    "Article 19",
    "Article 20",
    "Article 21",
    "Article 22",
  ],
  source: DATA_ACT_SOURCE,
  items: obligationItems("chapter_V", "ch-v"),
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Chapter", value: CORE.chapter_V.chapter },
        { label: "Articles", value: "14–22" },
        { label: "Decline (public emergency)", value: "five working days (Article 18(2))" },
        { label: "Decline (other exceptional need)", value: "30 working days (Article 18(2))" },
      ],
    },
    {
      type: "note",
      title: "Article 14 as printed",
      text: 'Article 14 prints "other than public sectors bodies". Reproduced as printed.',
    },
    ...excerptBlocks([14, 15, 16, 17, 18, 19, 20, 21, 22]),
    {
      type: "h2",
      id: "chapter-v-points",
      text: "Verified Chapter V points",
    },
    {
      type: "table",
      caption: `${CORE.chapter_V.points.length} verified Chapter V obligation points.`,
      columns: ["Provision", "Point"],
      rows: CORE.chapter_V.points.map((p) => [p.ref, p.point]),
    },
  ],
};

const cloudSwitching: SectionDoc = {
  id: "cloud-switching",
  slug: "cloud-switching",
  title: "Chapter VI — Cloud switching and portability",
  summary:
    "Chapter VI (Articles 23–31): removing obstacles to switching between data processing services, contractual terms, information obligations, gradual withdrawal of switching charges (Article 29), and technical aspects including functional equivalence. From 12 January 2027 providers shall not impose any switching charges.",
  citations: [
    "Article 23",
    "Article 24",
    "Article 25",
    "Article 26",
    "Article 27",
    "Article 28",
    "Article 29",
    "Article 30",
    "Article 31",
  ],
  source: DATA_ACT_SOURCE,
  items: obligationItems("chapter_VI", "ch-vi"),
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Chapter", value: CORE.chapter_VI.chapter },
        { label: "Articles", value: "23–31" },
        { label: "Reduced switching charges", value: "2024-01-11 to 2027-01-12 (Article 29(2))" },
        { label: "Switching-fee abolition", value: "2027-01-12 (Article 29(1))" },
        { label: "Maximum notice period", value: "two months (Article 25(2)(d))" },
        { label: "Transitional period", value: "30 calendar days (Article 25(2)(a))" },
      ],
    },
    ...excerptBlocks([23, 24, 25, 26, 27, 28, 29, 30, 31]),
    {
      type: "h2",
      id: "chapter-vi-points",
      text: "Verified Chapter VI points",
    },
    {
      type: "table",
      caption: `${CORE.chapter_VI.points.length} verified Chapter VI obligation points.`,
      columns: ["Provision", "Point"],
      rows: CORE.chapter_VI.points.map((p) => [p.ref, p.point]),
    },
  ],
};

const internationalAccessInteroperability: SectionDoc = {
  id: "international-access-interoperability",
  slug: "international-access-interoperability",
  title: "Chapters VII–VIII — International access and interoperability",
  summary:
    "Chapter VII (Article 32) unlawful international governmental access and transfer of non-personal data; Chapter VIII (Articles 33–36) interoperability of data, data spaces, data processing services and smart contracts. Chapter X Article 43: the Database Directive 96/9/EC sui generis right does not apply to data obtained from or generated by a connected product or related service.",
  citations: ["Article 32", "Article 33", "Article 34", "Article 35", "Article 36", "Article 43"],
  source: DATA_ACT_SOURCE,
  items: [
    ...obligationItems("chapter_VII", "ch-vii"),
    ...obligationItems("chapter_VIII", "ch-viii"),
    {
      id: "art-43",
      citation: "Article 43",
      title: "Databases containing certain data",
      text: VERBATIM_ARTICLES.art_43,
      part: "ch-x",
    },
  ],
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Chapter VII", value: "Article 32" },
        { label: "Chapter VIII", value: "Articles 33–36" },
        { label: "Chapter X", value: "Article 43 — Directive 96/9/EC sui generis right" },
      ],
    },
    ...excerptBlocks([32, 33, 34, 35, 36, 43]),
    {
      type: "h2",
      id: "chapter-vii-viii-points",
      text: "Verified Chapters VII–VIII points",
    },
    {
      type: "table",
      caption: "Verified international-access and interoperability points.",
      columns: ["Provision", "Point"],
      rows: [...CORE.chapter_VII.points, ...CORE.chapter_VIII.points].map((p) => [
        p.ref,
        p.point,
      ]),
    },
  ],
};

const enforcement: SectionDoc = {
  id: "enforcement",
  slug: "enforcement",
  title: "Chapter IX — Enforcement, corrigendum and non-binding acts",
  summary:
    "Chapter IX (Articles 37–42): competent authorities and data coordinators, complaints, judicial remedy, penalties (no euro or turnover cap of the Regulation’s own; GDPR Article 83(5) and Regulation (EU) 2018/1725 Article 66(3) for specified infringements), model contractual terms (Article 41) and the EDIB. English corrigendum 32023R2854R(01). Non-binding Recommendation (EU) 2026/2394 (32026H2394) and vehicle-data guidance 52025XC05026. Proposal 52025PC0837 (Digital Omnibus) is not law.",
  citations: [
    "Article 37",
    "Article 38",
    "Article 39",
    "Article 40",
    "Article 41",
    "Article 42",
    "32023R2854R(01)",
    "32026H2394",
    "52025XC05026",
  ],
  source: DATA_ACT_SOURCE,
  items: [
    ...obligationItems("chapter_IX", "ch-ix"),
    {
      id: "corrigendum-r01",
      citation: "32023R2854R(01)",
      title: "English corrigendum",
      text: 'Art. 48: point number in the added Annex I point to Directive (EU) 2020/1828: for "68." read "(69)". Not incorporated in the pinned English text.',
      part: "corrigendum",
    },
    {
      id: "rec-32026h2394",
      citation: "32026H2394",
      title: modelTerms.title,
      text: `${modelTerms.kind}. Date ${modelTerms.date}. ${modelTerms.published}. Basis: ${modelTerms.basis}.`,
      part: "non-binding",
    },
    {
      id: "guidance-52025xc05026",
      citation: "52025XC05026",
      title: vehicleGuidance.title,
      text: `${vehicleGuidance.kind}. Date ${vehicleGuidance.date}.`,
      part: "non-binding",
    },
  ],
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Penalties notify-by", value: "2025-09-12 (Article 40(2))" },
        { label: "EU-level euro cap", value: "none of the Regulation’s own (Article 40(1)–(3))" },
        { label: "GDPR fines for Chapters II, III and V", value: "Article 40(4) → GDPR Article 83(5)" },
        { label: "Model terms", value: `${modelTerms.celex} (${modelTerms.date})` },
        { label: "English corrigendum", value: "32023R2854R(01)" },
      ],
    },
    ...excerptBlocks([37, 38, 39, 40, 41, 42, 47, 48]),
    {
      type: "h2",
      id: "chapter-ix-points",
      text: "Verified Chapter IX points",
    },
    {
      type: "table",
      caption: `${CORE.chapter_IX.points.length} verified Chapter IX obligation points.`,
      columns: ["Provision", "Point"],
      rows: CORE.chapter_IX.points.map((p) => [p.ref, p.point]),
    },
    {
      type: "h2",
      id: "corrigendum",
      text: "English corrigendum 32023R2854R(01)",
    },
    {
      type: "p",
      text: 'OJ L, 2024/90790, 9.12.2024. Article 48: point number in the added Annex I point to Directive (EU) 2020/1828: for "68." read "(69)". The CELLAR English XHTML of 32023R2854 still prints "68."; the correction is not incorporated in the pinned English text.',
    },
    {
      type: "h2",
      id: "recommendation-32026h2394",
      text: "Commission Recommendation (EU) 2026/2394",
    },
    {
      type: "p",
      text: `${modelTerms.title}. ${modelTerms.kind}. Document date ${modelTerms.date}; published ${modelTerms.published}. Legal basis: ${modelTerms.basis}. Non-binding model contractual terms on data access and use and non-binding standard contractual clauses for cloud computing contracts.`,
    },
    {
      type: "h2",
      id: "guidance-52025xc05026",
      text: "Commission guidance on vehicle data (52025XC05026)",
    },
    {
      type: "p",
      text: `${vehicleGuidance.title}. ${vehicleGuidance.kind}. Date ${vehicleGuidance.date}.`,
    },
    {
      type: "h2",
      id: "legislative-proposals",
      text: "Legislative proposals (not law)",
    },
    {
      type: "table",
      caption: `${COUNTS.legislative_proposals} proposal. Not an amending act.`,
      columns: ["CELEX", "Date", "Title", "Status"],
      rows: META.legislative_proposals.map((p) => [p.celex, p.date, p.title, p.status]),
    },
  ],
};

export const dataActModule: ModuleDoc = {
  id: DATA_ACT_ID,
  slug: DATA_ACT_SLUG,
  title: "EU Data Act (Regulation (EU) 2023/2854)",
  shortTitle: "Data Act 2023/2854",
  status: "live",
  version: `2023-12-22 (original EN ${DATA_ACT_PINNED_TEXT})`,
  officialCitation: META.title,
  officialSource: DATA_ACT_SOURCE,
  effectiveDate: META.entry_into_force,
  lastVerified: VERIFICATION_DATE,
  publishedDate: META.publication_date,
  summary: `Live dataset of Regulation (EU) 2023/2854 (Data Act) pinned on original English OJ text ${DATA_ACT_PINNED_TEXT}. ${DATA_ACT_NO_EN_CONSOLIDATION} has no English version. Publishes all ${COUNTS.timeline_entries} dates and ${COUNTS.relative_deadlines} relative deadlines, all ${COUNTS.article_2_definitions} Article 2 definitions, Chapter II IoT data sharing, Chapters III–IV FRAND and Article 13 (${COUNTS.art_13_4_black_list_terms} blacklist + ${COUNTS.art_13_5_grey_list_terms} greylist), Chapter V B2G exceptional need, Chapter VI cloud switching (Article 29 fee abolition 12 January 2027), Chapters VII–VIII international access and interoperability, and Chapter IX enforcement with corrigendum 32023R2854R(01) and non-binding acts 32026H2394 and 52025XC05026. Cross-links GDPR, DGA, Database Directive 96/9/EC and AI Act Module 4.`,
  sections: [
    overview,
    timeline,
    definitions,
    iotDataSharing,
    frandUnfairTerms,
    b2gExceptionalNeed,
    cloudSwitching,
    internationalAccessInteroperability,
    enforcement,
  ],
};
