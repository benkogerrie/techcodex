/**
 * Slim Module 10 ModuleDoc for the MCP Worker catalog and search index.
 * Section bodies and definition verbatim live in static JSON assets.
 */
import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import {
  DATA_ACT_BASE_SOURCE,
  DATA_ACT_CELEX_BASE,
  DATA_ACT_COUNTS,
  DATA_ACT_ID,
  DATA_ACT_NO_EN_CONSOLIDATION,
  DATA_ACT_PINNED_TEXT,
  DATA_ACT_SLUG,
  DATA_ACT_SOURCE,
} from "./meta";
import slim from "./slim-index.json";

const C = DATA_ACT_COUNTS;

function section(
  slug: string,
  title: string,
  summary: string,
  citations: string[],
  extra: { items?: CatalogItem[]; blocks?: SectionDoc["blocks"] } = {},
): SectionDoc {
  return {
    id: slug,
    slug,
    title,
    summary,
    citations,
    source: DATA_ACT_SOURCE,
    items: extra.items,
    itemsLayout: extra.items ? "hidden" : undefined,
    blocks: extra.blocks ?? [{ type: "p", text: summary }],
  };
}

const keywordBlock = (text: string): SectionDoc["blocks"][number] => ({
  type: "p",
  text,
});

const timelineItems: CatalogItem[] = [
  ...slim.timeline.map((t, i) => ({
    id: `timeline-${String(i + 1).padStart(2, "0")}`,
    citation: t.provision,
    title: t.date,
    text: `${t.date} ${t.provision} ${t.event} ${t.kind}`,
    part: t.kind,
  })),
  ...slim.relative_deadlines.map((d, i) => ({
    id: `relative-${String(i + 1).padStart(2, "0")}`,
    citation: d.provision,
    title: d.provision,
    text: d.rule,
    part: "relative",
  })),
];

const definitionItems: CatalogItem[] = slim.definitions.map((d) => ({
  id: `art-2-${d.number}`,
  citation: `Article 2, point ${d.label}`,
  title: d.term,
  text: [d.term, d.label, `art-2-${d.number}`, ...d.aliases].join(" "),
  part: "art-2",
}));

const iotItems: CatalogItem[] = slim.chapter_II.map((p, i) => ({
  id: `ch-ii-${String(i + 1).padStart(2, "0")}`,
  citation: p.ref,
  title: p.ref,
  text: p.point,
  part: "ch-ii",
}));

const frandItems: CatalogItem[] = [
  ...slim.chapter_III.map((p, i) => ({
    id: `ch-iii-${String(i + 1).padStart(2, "0")}`,
    citation: p.ref,
    title: p.ref,
    text: `${p.point} FRAND`,
    part: "ch-iii",
  })),
  ...slim.chapter_IV.map((p, i) => ({
    id: `ch-iv-${String(i + 1).padStart(2, "0")}`,
    citation: p.ref,
    title: p.ref,
    text: p.point,
    part: "ch-iv",
  })),
  ...slim.art_13_blacklist.map((c) => ({
    id: `art-13-4-${c.point}`,
    citation: `Article 13(4)(${c.point})`,
    title: `Blacklist (${c.point})`,
    text: `${c.text} Art. 13 blacklist unfair contractual terms`,
    part: "blacklist",
  })),
  ...slim.art_13_greylist.map((c) => ({
    id: `art-13-5-${c.point}`,
    citation: `Article 13(5)(${c.point})`,
    title: `Greylist (${c.point})`,
    text: `${c.text} Art. 13 greylist unfair contractual terms`,
    part: "greylist",
  })),
];

const b2gItems: CatalogItem[] = slim.chapter_V.map((p, i) => ({
  id: `ch-v-${String(i + 1).padStart(2, "0")}`,
  citation: p.ref,
  title: p.ref,
  text: p.point,
  part: "ch-v",
}));

const cloudItems: CatalogItem[] = slim.chapter_VI.map((p, i) => ({
  id: `ch-vi-${String(i + 1).padStart(2, "0")}`,
  citation: p.ref,
  title: p.ref,
  text: `${p.point} cloud switching portability`,
  part: "ch-vi",
}));

const intlItems: CatalogItem[] = [
  ...slim.chapter_VII.map((p, i) => ({
    id: `ch-vii-${String(i + 1).padStart(2, "0")}`,
    citation: p.ref,
    title: p.ref,
    text: p.point,
    part: "ch-vii",
  })),
  ...slim.chapter_VIII.map((p, i) => ({
    id: `ch-viii-${String(i + 1).padStart(2, "0")}`,
    citation: p.ref,
    title: p.ref,
    text: p.point,
    part: "ch-viii",
  })),
  {
    id: "art-43",
    citation: "Article 43",
    title: "Databases containing certain data",
    text: "Article 43 sui generis right Directive 96/9/EC Database Directive connected product related service",
    part: "ch-x",
  },
];

const enforcementItems: CatalogItem[] = [
  ...slim.chapter_IX.map((p, i) => ({
    id: `ch-ix-${String(i + 1).padStart(2, "0")}`,
    citation: p.ref,
    title: p.ref,
    text: p.point,
    part: "ch-ix",
  })),
  {
    id: "corrigendum-r01",
    citation: slim.english_corrigendum.celex,
    title: "English corrigendum",
    text: `${slim.english_corrigendum.celex} ${slim.english_corrigendum.effect}`,
    part: "corrigendum",
  },
  ...slim.related_acts.map((a) => ({
    id: a.celex.toLowerCase(),
    citation: a.celex,
    title: a.title,
    text: `${a.celex} ${a.kind} ${a.date} ${a.title}`,
    part: "non-binding",
  })),
];

export const dataActModuleSlim: ModuleDoc = {
  id: DATA_ACT_ID,
  slug: DATA_ACT_SLUG,
  title: "EU Data Act (Regulation (EU) 2023/2854)",
  shortTitle: "Data Act 2023/2854",
  status: "live",
  version: `2023-12-22 (original EN ${DATA_ACT_PINNED_TEXT})`,
  officialCitation:
    "Regulation (EU) 2023/2854 of the European Parliament and of the Council of 13 December 2023 on harmonised rules on fair access to and use of data and amending Regulation (EU) 2017/2394 and Directive (EU) 2020/1828 (Data Act)",
  officialSource: DATA_ACT_BASE_SOURCE,
  effectiveDate: "2024-01-11",
  lastVerified: "2026-12-27",
  publishedDate: "2023-12-22",
  summary: `Live dataset of Regulation (EU) 2023/2854 (Data Act) pinned on original English OJ text ${DATA_ACT_PINNED_TEXT}. ${DATA_ACT_NO_EN_CONSOLIDATION} has no English version. Publishes all ${C.timeline_entries} dates and ${C.relative_deadlines} relative deadlines, all ${C.article_2_definitions} Article 2 definitions, Chapter II IoT data sharing, Chapters III–IV FRAND and Article 13 (${C.art_13_4_black_list_terms} blacklist + ${C.art_13_5_grey_list_terms} greylist), Chapter V B2G exceptional need, Chapter VI cloud switching (Article 29 fee abolition 12 January 2027), Chapters VII–VIII international access and interoperability, and Chapter IX enforcement with corrigendum 32023R2854R(01) and non-binding acts 32026H2394 and 52025XC05026. Cross-links GDPR, DGA, Database Directive 96/9/EC and AI Act Module 4.`,
  sections: [
    section(
      "overview",
      "Overview & legal basis",
      `Regulation (EU) 2023/2854 on harmonised rules on fair access to and use of data (Data Act), pinned on the original Official Journal English text ${DATA_ACT_CELEX_BASE}. No English consolidated version exists: ${DATA_ACT_NO_EN_CONSOLIDATION} has expressions only in DAN, DEU, FIN, NLD, SLV and SPA. Covers IoT/connected-product data sharing, FRAND B2B terms, Art. 13 unfair clauses, B2G exceptional need, cloud switching, international governmental access, interoperability, and enforcement. English corrigendum 32023R2854R(01); non-binding acts 32026H2394 and 52025XC05026.`,
      [
        "Regulation (EU) 2023/2854 (CELEX 32023R2854)",
        "Article 1",
        "Article 50",
        "32023R2854R(01)",
        "32026H2394",
        "52025XC05026",
      ],
      {
        blocks: [
          keywordBlock(
            `Data Act Regulation (EU) 2023/2854 ${DATA_ACT_CELEX_BASE} ${DATA_ACT_NO_EN_CONSOLIDATION} no English consolidation 32023R2854R(01) 32026H2394 52025XC05026 GDPR 2016/679 DGA 2022/868 Database Directive 96/9/EC AI Act 2024/1689 FRAND cloud switching IoT connected product Art. 13 blacklist greylist`,
          ),
        ],
      },
    ),
    section(
      "timeline",
      "Timeline",
      `${C.timeline_entries} dated events from signature (13 December 2023) through 12 September 2028, plus ${C.relative_deadlines} relative deadlines. Entry into force 11 January 2024; general application 12 September 2025; Article 3(1) connected-product design 12 September 2026; Article 29(1) cloud switching-fee abolition 12 January 2027; Chapter IV existing long-term contracts 12 September 2027; evaluation 12 September 2028.`,
      ["Article 50", "Article 29", "Article 40", "Article 41", "Article 49"],
      { items: timelineItems },
    ),
    section(
      "definitions",
      "Article 2 definitions",
      `All ${C.article_2_definitions} official Article 2 definitions from original English text ${DATA_ACT_PINNED_TEXT}, numbered (1) to (43). Point (41) is printed without the opening quotation mark and is reproduced as printed.`,
      ["Article 2"],
      { items: definitionItems },
    ),
    section(
      "iot-data-sharing",
      "Chapter II — IoT and connected-product data sharing",
      "Chapter II (Articles 3–7): B2C and B2B data sharing for connected products and related services. Article 3(1) design obligation applies to connected products and related services placed on the market after 12 September 2026.",
      ["Article 3", "Article 4", "Article 5", "Article 6", "Article 7"],
      {
        items: iotItems,
        blocks: [
          keywordBlock(
            "IoT connected product related service B2C B2B data sharing Article 3(1) 12 September 2026 gatekeeper DMA 2022/1925 SME exemption Article 7",
          ),
        ],
      },
    ),
    section(
      "frand-unfair-terms",
      "Chapters III–IV — FRAND data sharing and unfair contractual terms",
      `Chapter III (Articles 8–12) FRAND terms; Chapter IV (Article 13) unfair contractual terms — ${C.art_13_4_black_list_terms} blacklist + ${C.art_13_5_grey_list_terms} greylist clauses.`,
      ["Article 8", "Article 9", "Article 10", "Article 11", "Article 12", "Article 13"],
      {
        items: frandItems,
        blocks: [
          keywordBlock(
            "FRAND fair reasonable non-discriminatory Article 13 blacklist greylist unfair contractual terms unilaterally imposed",
          ),
        ],
      },
    ),
    section(
      "b2g-exceptional-need",
      "Chapter V — B2G data sharing on an exceptional need",
      "Chapter V (Articles 14–22): making data available to public sector bodies, the Commission, the ECB and Union bodies on the basis of an exceptional need.",
      [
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
      {
        items: b2gItems,
        blocks: [
          keywordBlock(
            "B2G exceptional need public emergency public sector body Article 14 public sectors bodies Article 15",
          ),
        ],
      },
    ),
    section(
      "cloud-switching",
      "Chapter VI — Cloud switching and portability",
      "Chapter VI (Articles 23–31): switching between data processing services, including Article 29 gradual withdrawal of switching charges. From 12 January 2027 providers shall not impose any switching charges.",
      [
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
      {
        items: cloudItems,
        blocks: [
          keywordBlock(
            "cloud switching portability data processing service switching charges Article 29 12 January 2027 functional equivalence exportable data",
          ),
        ],
      },
    ),
    section(
      "international-access-interoperability",
      "Chapters VII–VIII — International access and interoperability",
      "Chapter VII (Article 32) unlawful international governmental access; Chapter VIII (Articles 33–36) interoperability and smart contracts; Article 43 Database Directive 96/9/EC sui generis right.",
      ["Article 32", "Article 33", "Article 34", "Article 35", "Article 36", "Article 43"],
      {
        items: intlItems,
        blocks: [
          keywordBlock(
            "international governmental access Article 32 interoperability smart contracts Article 43 Database Directive 96/9/EC sui generis",
          ),
        ],
      },
    ),
    section(
      "enforcement",
      "Chapter IX — Enforcement, corrigendum and non-binding acts",
      "Chapter IX (Articles 37–42) competent authorities, penalties, model contractual terms. English corrigendum 32023R2854R(01). Non-binding 32026H2394 and 52025XC05026.",
      [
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
      {
        items: enforcementItems,
        blocks: [
          keywordBlock(
            "competent authorities data coordinator penalties Article 40 32023R2854R(01) 32026H2394 52025XC05026 52025PC0837 Digital Omnibus model contractual terms",
          ),
        ],
      },
    ),
  ],
};
