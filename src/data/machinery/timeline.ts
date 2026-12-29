import type { CatalogItem, SectionDoc } from "../../lib/types";
import { ARTICLE_54_DATES, ARTICLE_54_VERBATIM } from "./art54";
import { MACHINERY_SOURCE } from "./meta";

const art54Items: CatalogItem[] = ARTICLE_54_DATES.map((d) => ({
  id: d.id,
  citation: d.citation,
  title: d.date,
  text: d.verbatim,
}));

const unconsolidated2810Items: CatalogItem[] = [
  {
    id: "32026R2810-document-date",
    citation: "32026R2810; CELLAR work_date_document",
    title: "16 December 2026",
    text: "Regulation (EU) 2026/2810 adopted. Not incorporated in pinned consolidation 02023R1230-20260727. 32026R2810 2026-12-16",
    part: "unconsolidated-amendment",
  },
  {
    id: "32026R2810-oj",
    citation: "OJ L, 2026/2810, 29.12.2026",
    title: "29 December 2026",
    text: "Publication of Regulation (EU) 2026/2810, OJ L, 2026/2810, 29.12.2026. Not incorporated in pinned consolidation 02023R1230-20260727. 32026R2810 2026-12-29",
    part: "unconsolidated-amendment",
  },
  {
    id: "32026R2810-eif",
    citation: "32026R2810 Art. 8 first paragraph; Art. 4 point (9)",
    title: "18 January 2027",
    text: "Entry into force of Regulation (EU) 2026/2810. Article 4 point (9) (Art. 20(8) first sentence) applies from this date. Not in pinned consolidation 02023R1230-20260727. 32026R2810 2027-01-18",
    part: "unconsolidated-amendment",
  },
  {
    id: "32026R2810-deferred",
    citation: "32026R2810 Art. 8 second paragraph (d) and (j)",
    title: "13 July 2029",
    text: "32026R2810 Article 4 points (1) to (8) and points (10), (11) and (12) and Annex IV apply from 13 July 2029. Not in pinned consolidation 02023R1230-20260727. 32026R2810 2029-07-13",
    part: "unconsolidated-amendment",
  },
];

export const timeline: SectionDoc = {
  id: "timeline",
  slug: "timeline",
  title: "Timeline and transition",
  summary:
    "Corrected dates under Article 54, the repeal of Directive 2006/42/EC, and the transitional rules in Article 52. C1 shifted several dates from the 13th/14th to the 19th/20th of the relevant month.",
  citations: ["Article 51", "Article 52", "Article 53", "Article 54", "Corrigendum C1", "32026R2810"],
  source: MACHINERY_SOURCE,
  items: [...art54Items, ...unconsolidated2810Items],
  blocks: [
    {
      type: "note",
      title: "C1 dates",
      text: "The dates in this table are those after Corrigendum OJ L 169, 4.7.2023, p. 35 (C1). The original OJ L 165 text used 13/14 January–July dates; C1 replaced them with 19/20. Do not use the uncorrected dates.",
    },
    {
      type: "h2",
      id: "article-54-dates",
      text: "Article 54 dates (consolidated text)",
    },
    {
      type: "excerpt",
      citation: "Article 54",
      text: ARTICLE_54_VERBATIM,
    },
    {
      type: "table",
      caption: "Every date named in Article 54 of 02023R1230-20260727, plus the entry-into-force rule in the first paragraph.",
      columns: ["Date", "Verbatim clause", "Citation", "C1"],
      rows: ARTICLE_54_DATES.map((d) => [
        d.date,
        d.verbatim,
        d.citation,
        d.c1Corrected ? "C1" : "—",
      ]),
    },
    {
      type: "h2",
      id: "key-dates",
      text: "Key dates (Articles 51–54, as corrected by C1)",
    },
    {
      type: "table",
      columns: ["Date", "Event", "Citation"],
      rows: [
        [
          "14 June 2023",
          "Act adopted by the European Parliament and the Council",
          "title of the Regulation",
        ],
        [
          "29 June 2023",
          "Publication in the Official Journal (OJ L 165, p. 1)",
          "OJ L 165",
        ],
        [
          "19 July 2023",
          "Entry into force (twentieth day following publication). Also: Article 6(7) and Articles 48 and 52 apply from this date.",
          "Article 54, first paragraph and third paragraph, point (c)",
        ],
        [
          "20 January 2024",
          "Articles 26 to 42 apply (notification of conformity assessment bodies)",
          "Article 54, third paragraph, point (a)",
        ],
        [
          "20 July 2024",
          "Article 6(2) to (6), (8) and (11) and Articles 47 and 53(3) apply. First implementing act on the Article 6(5) data template was due by this date (Article 6(10)).",
          "Article 54, third paragraph, point (d); Article 6(10)",
        ],
        [
          "20 July 2025",
          "First Member State data submission under Article 6(9), and every five years thereafter",
          "Article 6(9)",
        ],
        [
          "20 July 2026",
          "First Commission report on the assessment of Article 6(4) and (5), and every five years thereafter",
          "Article 53(3)",
        ],
        [
          "20 October 2026",
          "Article 50(1) applies. Member States notify penalty rules (Article 50(2))",
          "Article 54, third paragraph, point (b); Article 50(2)",
        ],
        [
          "20 January 2027",
          "General application of the Regulation. Directive 2006/42/EC is repealed. End of the placing-on-the-market window under the Directive (Article 52(1)).",
          "Article 54, second paragraph; Article 51(2); Article 52(1)",
        ],
        [
          "20 July 2028",
          "First general evaluation and review report to the European Parliament and the Council, and every four years thereafter",
          "Article 53(1)",
        ],
        [
          "2 August 2028",
          "Delegated acts adding Annex III requirements for high-risk AI systems (Regulation (EU) 2024/1689) shall apply by this date (M2)",
          "Article 8, fourth paragraph (M2)",
        ],
        [
          "16 December 2026",
          "Regulation (EU) 2026/2810 adopted. Not incorporated in pinned consolidation 02023R1230-20260727.",
          "32026R2810; CELLAR work_date_document",
        ],
        [
          "29 December 2026",
          "Publication of Regulation (EU) 2026/2810, OJ L, 2026/2810, 29.12.2026. Not incorporated in pinned consolidation 02023R1230-20260727.",
          "OJ L, 2026/2810, 29.12.2026",
        ],
        [
          "18 January 2027",
          "Entry into force of Regulation (EU) 2026/2810. Article 4 point (9) (Art. 20(8) first sentence) applies from this date. Not in pinned consolidation 02023R1230-20260727.",
          "32026R2810 Art. 8 first paragraph; Art. 4 point (9)",
        ],
        [
          "13 July 2029",
          "32026R2810 Article 4 points (1) to (8) and points (10), (11) and (12) and Annex IV apply from 13 July 2029. Not in pinned consolidation 02023R1230-20260727.",
          "32026R2810 Art. 8 second paragraph (d) and (j)",
        ],
      ],
    },
    {
      type: "h2",
      id: "repeals",
      text: "Repeals (Article 51)",
    },
    {
      type: "ul",
      items: [
        "Article 51(1): Directive 73/361/EEC is repealed. References to it are to be construed as references to this Regulation.",
        "Article 51(2): Directive 2006/42/EC is repealed with effect from 20 January 2027. References to it are to be construed as references to this Regulation and read in accordance with the correlation table in Annex XII.",
      ],
    },
    {
      type: "h2",
      id: "transition",
      text: "Transitional provisions (Article 52)",
    },
    {
      type: "excerpt",
      citation: "Article 52(1), first sentence (C1)",
      text: "Member States shall not impede the making available on the market of products which were placed on the market in conformity with Directive 2006/42/EC before 20 January 2027.",
    },
    {
      type: "excerpt",
      citation: "Article 52(1), second sentence (C1)",
      text: "However, Chapter VI of this Regulation shall apply, from 19 July 2023, mutatis mutandis to such products instead of Article 11 of that Directive, including products for which a procedure has already been initiated under Article 11 of Directive 2006/42/EC.",
    },
    {
      type: "excerpt",
      citation: "Article 52(2)",
      text: "EC type-examination certificates and approval decisions issued in accordance with Article 12 of Directive 2006/42/EC shall remain valid until they expire.",
    },
    {
      type: "h2",
      id: "directive-vs-regulation",
      text: "Directive 2006/42/EC compared with Regulation (EU) 2023/1230",
    },
    {
      type: "table",
      columns: ["Topic", "Directive 2006/42/EC", "Regulation (EU) 2023/1230"],
      rows: [
        [
          "Legal form",
          "Directive — requires national transposition",
          "Regulation — directly applicable (Article 54)",
        ],
        [
          "Products",
          "Machinery, including partly completed machinery; related products listed in Article 1",
          "Machinery, related products listed in Article 2(1), and partly completed machinery",
        ],
        [
          "High-risk list",
          "Annex IV — third-party assessment unless manufactured in accordance with harmonised standards covering all EHSRs",
          "Annex I split into Part A (mandatory third-party, Article 25(2)) and Part B (harmonised-standards option for module A, Article 25(3))",
        ],
        [
          "Substantial modification",
          "Not defined in the Directive",
          "Defined in Article 3(16); the person who carries it out is treated as manufacturer (Article 18), except a non-professional user modifying for own use",
        ],
        [
          "Safety component",
          "Physical component fulfilling a safety function",
          "Physical or digital component, including software (Article 3(3)); Annex II indicative list includes software and self-evolving ML safety components",
        ],
        [
          "Instructions",
          "Paper instructions in the language of the user",
          "Article 10(7): instructions may be provided in digital format, with a paper copy on request within one month; essential safety information on paper for non-professional users",
        ],
        [
          "EU declaration",
          "EC declaration of conformity; paper accompanying the machinery",
          "EU declaration of conformity (Annex V, Part A) may be provided via internet address or machine-readable code (Article 10(8)); digital DoC online for expected lifetime and at least 10 years",
        ],
        [
          "AI / autonomy",
          "Not addressed as such",
          "Annex I Part A points 5–6 (self-evolving ML); Annex III section 1.1.9 (corruption) and 1.2.1 (self-evolving control systems); Article 8 as amended by M2 (high-risk AI EHSR delegated acts)",
        ],
        [
          "Placing on the market after 20 January 2027",
          "No longer the applicable Union machinery law",
          "Required for new placing on the market or putting into service, subject to Article 52",
        ],
      ],
    },
    {
      type: "note",
      title: "Related implementing act",
      text: "Commission Implementing Regulation (EU) 2024/1922 of 12 July 2024 sets out the template for Member State collection of the data referred to in Article 6(5)(a) to (d). It is not an amendment of the Regulation itself.",
    },
  ],
};
