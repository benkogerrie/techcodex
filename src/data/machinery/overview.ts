import { SOURCE_PIN } from "../site";
import type { SectionDoc } from "../../lib/types";
import { MACHINERY_SOURCE } from "./meta";

export const overview: SectionDoc = {
  id: "overview",
  slug: "overview",
  title: "Overview",
  summary:
    "Regulation (EU) 2023/1230 is the Union machinery regulation. It repeals Directive 2006/42/EC with effect from 20 January 2027 and is directly applicable in all Member States.",
  citations: [
    "Regulation (EU) 2023/1230, Article 1",
    "Article 51",
    "Article 54",
    "OJ L 165, 29.6.2023, p. 1",
  ],
  source: MACHINERY_SOURCE,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Instrument", value: "Regulation (EU) 2023/1230" },
        {
          label: "Full title",
          value:
            "Regulation (EU) 2023/1230 of the European Parliament and of the Council of 14 June 2023 on machinery and repealing Directive 2006/42/EC of the European Parliament and of the Council and Council Directive 73/361/EEC (Text with EEA relevance)",
        },
        { label: "Date of the act", value: "14 June 2023" },
        { label: "OJ publication", value: SOURCE_PIN.oj },
        {
          label: "CELEX (authentic act)",
          value: SOURCE_PIN.celexBase,
          href: SOURCE_PIN.eurlexBase,
        },
        {
          label: "CELEX (consolidated)",
          value: `${SOURCE_PIN.consolidatedCelex} (version ${SOURCE_PIN.consolidatedVersion})`,
          href: SOURCE_PIN.eurlexConsolidated,
        },
        { label: "ELI", value: SOURCE_PIN.eli, href: SOURCE_PIN.eurlexEli },
        {
          label: "Application (general)",
          value: "20 January 2027 (Article 54, as corrected by C1)",
        },
        {
          label: "Repeal of Directive 2006/42/EC",
          value: "with effect from 20 January 2027 (Article 51(2), C1)",
        },
        { label: "EEA relevance", value: "Yes (Text with EEA relevance)" },
      ],
    },
    {
      type: "h2",
      id: "subject-matter",
      text: "Subject matter (Article 1)",
    },
    {
      type: "excerpt",
      citation: "Article 1",
      text: "This Regulation lays down health and safety requirements for the design and construction of machinery, related products and partly completed machinery to allow them to be made available on the market or put into service while ensuring a high level of protection of the health and safety of persons, in particular consumers and professional users, and, where appropriate, of domestic animals and property, and, where applicable, of the environment. It also establishes rules on the free movement of products within the scope of this Regulation in the Union.",
    },
    {
      type: "h2",
      id: "form",
      text: "Form of the instrument",
    },
    {
      type: "p",
      text: "Unlike Directive 2006/42/EC, this instrument is a regulation. Article 54, last paragraph, states that it is binding in its entirety and directly applicable in all Member States. National transposition of the health and safety requirements is therefore not required in the way it was under the Machinery Directive.",
    },
    {
      type: "h2",
      id: "structure",
      text: "Structure of the act",
    },
    {
      type: "table",
      caption:
        "Chapter titles as published in the consolidated text. Article 25a–25e were inserted by Regulation (EU) 2024/2748 (M1) as Chapter IVa.",
      columns: ["Part", "Title"],
      rows: [
        ["Chapter I", "General provisions (Articles 1–9)"],
        ["Chapter II", "Obligations of economic operators (Articles 10–19)"],
        [
          "Chapter III",
          "Conformity of products within the scope of this Regulation (Articles 20–24)",
        ],
        ["Chapter IV", "Conformity assessment (Article 25)"],
        [
          "Chapter IVa",
          "Emergency procedures (Articles 25a–25e) — inserted by M1",
        ],
        [
          "Chapter V",
          "Notification of conformity assessment bodies (Articles 26–42)",
        ],
        [
          "Chapter VI",
          "Union market surveillance and Union safeguard procedures (Articles 43–46)",
        ],
        ["Chapter VII", "Delegated powers and committee procedure (Articles 47–48)"],
        ["Chapter VIII", "Confidentiality and penalties (Articles 49–50)"],
        ["Chapter IX", "Transitional and final provisions (Articles 51–54)"],
        [
          "Annex I",
          "Categories of machinery or related products to which one of the procedures referred to in Article 25(2) and (3) shall be applied (Part A and Part B)",
        ],
        ["Annex II", "Indicative list of safety components"],
        [
          "Annex III",
          "Essential health and safety requirements relating to the design and construction of machinery or related products",
        ],
        ["Annex IV", "Technical documentation"],
        ["Annex V", "EU declaration of conformity and EU declaration of incorporation"],
        ["Annex VI", "Internal production control (Module A)"],
        ["Annex VII", "EU type-examination (Module B)"],
        [
          "Annex VIII",
          "Conformity to type based on internal production control (Module C)",
        ],
        ["Annex IX", "Conformity based on full quality assurance (Module H)"],
        ["Annex X", "Conformity based on unit verification (Module G)"],
        ["Annex XI", "Assembly instructions for partly completed machinery"],
        ["Annex XII", "Correlation table (Directive 2006/42/EC → this Regulation)"],
      ],
    },
    {
      type: "h2",
      id: "amendments",
      text: "Amendments and corrigenda incorporated in this dataset",
    },
    {
      type: "table",
      columns: ["Marker", "Act", "OJ", "What it does (high level)"],
      rows: [
        [
          "C1",
          "Corrigendum, OJ L 169, 4.7.2023, p. 35",
          "L 169, 4.7.2023",
          "Corrects application and related dates (including Article 54: application from 20 January 2027 rather than 14 January 2027).",
        ],
        [
          "M1",
          "Regulation (EU) 2024/2748 of 9 October 2024",
          "L 2748, 8.11.2024",
          "Inserts emergency procedures for internal-market emergencies (Articles 25a–25e; definitions in Article 3(37)–(38)).",
        ],
        [
          "M2",
          "Regulation (EU) 2026/1744 of 8 July 2026",
          "L 1744, 24.7.2026",
          "Digital Omnibus on AI: amends Article 8 (delegated EHSR for high-risk AI systems under Regulation (EU) 2024/1689, to apply by 2 August 2028) and related empowerment in Article 47.",
        ],
      ],
    },
    {
      type: "h2",
      id: "unconsolidated-32026R2810",
      text: "Unconsolidated amending act — not in the pinned consolidation",
    },
    {
      type: "note",
      title: "32026R2810 (not in 02023R1230-20260727)",
      text: "Regulation (EU) 2026/2810 of 16 December 2026, OJ L, 2026/2810, 29.12.2026, entry into force 18 January 2027. Not incorporated in pinned consolidation 02023R1230-20260727 (SHA-256 562a021b018617b5315a4bc13b019a38ae34623c285221337b0c94e4cf37b0f1). Article 4 point (9) (Art. 20(8) first sentence) applies from 18 January 2027. Article 4 points (1) to (8) and points (10), (11) and (12) and Annex IV apply from 13 July 2029. Article 3 definitions remain 38 until point (22a) applies on 13 July 2029. EN XHTML SHA-256 daeed2b3503fd0069859623eeb38ce1c82f11dc3351e1dbcf33a263091b99c1c.",
    },
    {
      type: "note",
      title: "Swedish-language corrigendum",
      text: "A further corrigendum published on 15 December 2026 (OJ L, 2026/91063) corrects Article 16(3) in the Swedish language version only (distributors, not importers, must notify). It does not change the English text used here.",
    },
    {
      type: "h2",
      id: "how-to-cite",
      text: "How this module cites the act",
    },
    {
      type: "p",
      text: "Unless a marker is shown, quotations and article numbers follow the consolidated text 02023R1230-20260727 (EN — 27.07.2026 — 002.001). Dates that were corrected by C1 are given in their corrected form. The authentic Official Journal texts remain legally binding.",
    },
  ],
};
