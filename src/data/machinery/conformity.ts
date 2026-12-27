import type { SectionDoc } from "../../lib/types";
import { MACHINERY_SOURCE } from "./meta";

export const conformity: SectionDoc = {
  id: "conformity-assessment",
  slug: "conformity-assessment",
  title: "Conformity assessment and digital documentation",
  summary:
    "Article 25 sets the conformity assessment procedures. Articles 20–24 cover presumption of conformity, the EU declarations, and CE marking. Annexes IV–XI specify the technical documentation, declarations, modules and assembly instructions.",
  citations: [
    "Articles 20–25",
    "Articles 25a–25e",
    "Annexes IV–XI",
  ],
  source: MACHINERY_SOURCE,
  blocks: [
    {
      type: "h2",
      id: "which-procedure",
      text: "Which procedure applies (Article 25)",
    },
    {
      type: "table",
      columns: ["Listing", "Article", "Available procedures"],
      rows: [
        [
          "Annex I, Part A",
          "Article 25(2)",
          "(a) Module B (Annex VII) + Module C (Annex VIII); (b) Module H (Annex IX); (c) Module G (Annex X). Third-party involvement is mandatory.",
        ],
        [
          "Annex I, Part B, designed and constructed in accordance with HS/CS covering all relevant EHSRs",
          "Article 25(3)(a)",
          "Internal production control, Module A (Annex VI).",
        ],
        [
          "Annex I, Part B, not so designed and constructed",
          "Article 25(3), last subparagraph",
          "Module B+C, Module H, or Module G — not Module A.",
        ],
        [
          "Not listed in Annex I",
          "Article 25(4)",
          "Internal production control, Module A (Annex VI).",
        ],
      ],
    },
    {
      type: "excerpt",
      citation: "Article 25(3), second subparagraph",
      text: "If a manufacturer applies the internal production control procedure referred to in point (a), it shall design and construct the machinery or related product in accordance with the harmonised standards or common specifications specific to that category of machinery or related product covering all the relevant essential health and safety requirements.",
    },
    {
      type: "h2",
      id: "presumption",
      text: "Presumption of conformity (Article 20)",
    },
    {
      type: "excerpt",
      citation: "Article 20(1)",
      text: "A product within the scope of this Regulation which is in conformity with harmonised standards or parts thereof the references of which have been published in the Official Journal of the European Union shall be presumed to be in conformity with the essential health and safety requirements set out in Annex III covered by those standards or parts thereof.",
    },
    {
      type: "p",
      text: "Article 20(3) allows the Commission, only if specified conditions on failed or missing standardisation are met, to adopt implementing acts establishing common specifications covering technical requirements that provide a means to comply with Annex III. Article 20 also contains M2 text on high-risk AI systems and presumption via Regulation (EU) 2024/1689 standards or common specifications until machinery-specific references exist.",
    },
    {
      type: "h2",
      id: "modules",
      text: "Modules (Annexes VI–X)",
    },
    {
      type: "table",
      columns: ["Annex", "Module", "Official title"],
      rows: [
        ["Annex VI", "A", "Internal production control"],
        ["Annex VII", "B", "EU type-examination"],
        ["Annex VIII", "C", "Conformity to type based on internal production control"],
        ["Annex IX", "H", "Conformity based on full quality assurance"],
        ["Annex X", "G", "Conformity based on unit verification"],
      ],
    },
    {
      type: "h2",
      id: "technical-documentation",
      text: "Technical documentation (Annex IV)",
    },
    {
      type: "ul",
      items: [
        "Annex IV, Part A: technical documentation for machinery and related products. It shall specify the means used by the manufacturer to ensure conformity with the applicable Annex III requirements, and includes at least a complete description and intended use, risk-assessment documentation, design and manufacturing drawings, and further elements listed in points (a) to the end of Part A (including, where relevant, source code or programming logic on reasoned request).",
        "Annex IV, Part B: technical documentation for partly completed machinery, with the corresponding list for incorporation.",
      ],
    },
    {
      type: "h2",
      id: "declarations",
      text: "EU declarations (Articles 21–22 and Annex V)",
    },
    {
      type: "ul",
      items: [
        "Article 21 / Annex V, Part A: EU declaration of conformity of machinery and related products. Drawing it up means the manufacturer assumes responsibility for compliance (Article 21(4)). Model structure and numbered particulars are in Annex V, Part A (points 1–10).",
        "Article 22 / Annex V, Part B: EU declaration of incorporation of partly completed machinery. Annex V, Part B, point 8 requires a statement that the partly completed machinery shall not be put into service until the final machinery into which it is to be incorporated has been declared in conformity with this Regulation.",
        "A single EU declaration of conformity is used where more than one Union act requires one (Article 21(3)).",
      ],
    },
    {
      type: "h2",
      id: "ce-marking",
      text: "CE marking (Articles 23–24)",
    },
    {
      type: "p",
      text: "Article 23: the CE marking is subject to the general principles in Article 30 of Regulation (EC) No 765/2008. Article 24: it shall be affixed visibly, legibly and indelibly to the machinery or related product, or where that is not possible or not warranted, to the packaging and accompanying documents; it shall be affixed before placing on the market or putting into service. Where assessment follows Article 25(2)(a)–(c) or Article 25(3)(b)–(d), the CE marking is followed by the identification number of the notified body.",
    },
    {
      type: "note",
      title: "Partly completed machinery",
      text: "Partly completed machinery is not CE marked under this Regulation. It is accompanied by assembly instructions (Annex XI) and an EU declaration of incorporation (Annex V, Part B).",
    },
    {
      type: "h2",
      id: "assembly-instructions",
      text: "Assembly instructions (Annex XI)",
    },
    {
      type: "p",
      text: "Annex XI requires a description of the conditions to be met so that the partly completed machinery is correctly incorporated and the resulting machinery does not compromise health and safety. Point 3: the assembly instructions shall contain the EU declaration of incorporation, or the internet address or machine readable code where that declaration can be accessed.",
    },
    {
      type: "h2",
      id: "emergency",
      text: "Emergency procedures (Chapter IVa, Articles 25a–25e) — M1",
    },
    {
      type: "p",
      text: "Inserted by Regulation (EU) 2024/2748. They apply only if the Commission has adopted an implementing act under Article 28 of Regulation (EU) 2024/2747, only to machinery and related products designated as crisis-relevant goods, and only during an activated internal market emergency mode (Article 25a). They cover prioritisation of notified-body applications (Article 25b), a limited national derogation from mandatory third-party procedures (Article 25c — no CE marking on those authorised products, Article 25c(7)), emergency presumption of conformity (Article 25d), and prioritised market surveillance (Article 25e).",
    },
  ],
};
