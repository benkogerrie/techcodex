import type { SectionDoc } from "../../lib/types";
import { MACHINERY_SOURCE } from "./meta";

export const economicOperators: SectionDoc = {
  id: "economic-operators",
  slug: "economic-operators",
  title: "Obligations of economic operators",
  summary:
    "Chapter II (Articles 10–19) assigns obligations to manufacturers, authorised representatives, importers and distributors, separately for machinery/related products and for partly completed machinery.",
  citations: [
    "Articles 10–19",
    "Article 3(18)–(22)",
    "Annex IV",
    "Annex V",
    "Annex XI",
  ],
  source: MACHINERY_SOURCE,
  blocks: [
    {
      type: "p",
      text: "The table is an index of the official articles. It is not a substitute for the article text. Digital-format instructions and the EU declaration of conformity are set out in Article 10(7) and (8) for machinery and related products, and Article 11(7) and (8) for partly completed machinery.",
    },
    {
      type: "table",
      columns: ["Operator", "Machinery and related products", "Partly completed machinery"],
      rows: [
        ["Manufacturer", "Article 10", "Article 11"],
        ["Authorised representative", "Article 12 (both product types)", "Article 12 (both product types)"],
        ["Importer", "Article 13", "Article 14"],
        ["Distributor", "Article 15", "Article 16"],
        [
          "Importer/distributor treated as manufacturer",
          "Article 17 (name/trademark or modification)",
          "Article 17",
        ],
        [
          "Person carrying out a substantial modification",
          "Article 18 (manufacturer obligations of Article 10, with a non-professional own-use exception)",
          "Article 18 applies to machinery or a related product, not to partly completed machinery as such",
        ],
        ["Identification of economic operators", "Article 19 (10-year traceability)", "Article 19"],
      ],
    },
    {
      type: "h2",
      id: "manufacturers",
      text: "Manufacturers of machinery and related products (Article 10)",
    },
    {
      type: "ul",
      items: [
        "Article 10(1): design and construct in accordance with the essential health and safety requirements in Annex III.",
        "Article 10(2): draw up the technical documentation in Annex IV, Part A; carry out (or have carried out) the Article 25 procedure; then draw up the EU declaration of conformity (Article 21) and affix the CE marking (Article 24).",
        "Article 10(3): keep the technical documentation and EU declaration of conformity at the disposal of market surveillance authorities for at least 10 years after placing on the market or putting into service. Source code or programming logic in the technical documentation shall, upon a reasoned request, be made available if necessary to check Annex III.",
        "Article 10(5)–(6): identification (model, series or type, year of construction, batch or serial number) and manufacturer contact details, including postal address and website, e-mail address or other digital contact.",
        "Article 10(9)–(10): corrective action, information of authorities, and cooperation on reasoned request.",
      ],
    },
    {
      type: "h2",
      id: "digital-instructions",
      text: "Digital instructions (Article 10(7))",
    },
    {
      type: "excerpt",
      citation: "Article 10(7), first subparagraph",
      text: "Manufacturers shall ensure that the machinery or related products are accompanied by the instructions for use and the information set out in Annex III. The instructions may be provided in a digital format. Such instructions and information shall clearly describe the product model to which they correspond.",
    },
    {
      type: "p",
      text: "When instructions are provided in digital format, Article 10(7) requires the manufacturer to: (a) mark on the machinery or related product (or packaging or accompanying document) how to access the digital instructions; (b) present them in a format that makes it possible for the user to print and download the instructions and save them on an electronic device so that they can be accessed at all times, including during a breakdown — this also applies where instructions are embedded in software; (c) make them accessible online during the expected lifetime of the machinery or related product and for at least 10 years after placing on the market.",
    },
    {
      type: "excerpt",
      citation: "Article 10(7), fourth subparagraph",
      text: "However, at the request of the user at the time of the purchase, the manufacturer shall provide the instructions for use in paper format free of charge within one month.",
    },
    {
      type: "excerpt",
      citation: "Article 10(7), fifth subparagraph",
      text: "In the case of machinery or a related product intended for non-professional users or that can, under reasonably foreseeable conditions, be used by non-professional users, even if not intended for them, the manufacturer shall provide, in paper format, the safety information that is essential for putting the machinery or related product into service and for using it in a safe way.",
    },
    {
      type: "h2",
      id: "digital-doc",
      text: "EU declaration of conformity in digital form (Article 10(8))",
    },
    {
      type: "excerpt",
      citation: "Article 10(8)",
      text: "Manufacturers shall ensure that the machinery or related product is accompanied by the EU declaration of conformity set out in Annex V, Part A or, alternatively, manufacturers shall provide the internet address or machine-readable code where that EU declaration of conformity can be accessed in the instructions for use and the information set out in Annex III.\n\nDigital EU declarations of conformity shall be made accessible online for the expected lifetime of the machinery or related product and in any event for at least 10 years after the placing on the market or the putting into service of the machinery or related product.",
    },
    {
      type: "h2",
      id: "pcm-manufacturers",
      text: "Manufacturers of partly completed machinery (Article 11)",
    },
    {
      type: "ul",
      items: [
        "Article 11(1): design and construct in accordance with the relevant Annex III requirements.",
        "Article 11(2): draw up technical documentation (Annex IV, Part B) and the EU declaration of incorporation (Article 22).",
        "Article 11(3): keep that documentation and declaration for at least 10 years; source code / programming logic on reasoned request where needed to check relevant EHSRs.",
        "Article 11(7): assembly instructions (Annex XI) may be digital, with the same access, download, 10-year online and paper-on-request rules as Article 10(7), addressed to the person who incorporates the partly completed machinery.",
        "Article 11(8): EU declaration of incorporation (Annex V, Part B) or internet address / machine-readable code in the assembly instructions; digital declarations accessible online for at least 10 years.",
      ],
    },
    {
      type: "h2",
      id: "authorised-representative",
      text: "Authorised representatives (Article 12)",
    },
    {
      type: "excerpt",
      citation: "Article 12, first paragraph, second subparagraph",
      text: "The obligations laid down in Article 10(1) and Article 11(1) and the obligation to draw up the technical documentation set out in Annex IV shall not form part of the authorised representative’s mandate.",
    },
    {
      type: "p",
      text: "The mandate must at least allow the authorised representative to: (a) keep the technical documentation and the EU declaration of conformity or of incorporation at the disposal of national market surveillance authorities for at least 10 years; (b) provide information and documentation on reasoned request, in paper or digital format; (c) cooperate on actions to eliminate risks (Article 12(2)).",
    },
    {
      type: "h2",
      id: "importers",
      text: "Importers (Articles 13 and 14)",
    },
    {
      type: "p",
      text: "Importers shall place only compliant products on the market. Before placing machinery or a related product on the market they must ensure that the Article 25 procedures have been carried out, that Annex IV, Part A technical documentation has been drawn up, that the CE marking is affixed, that the required documents accompany the product, and that the manufacturer has complied with Article 10(5), (6) and (8) (Article 13(2)). Equivalent checks for partly completed machinery are in Article 14(2) (Annex IV, Part B; Article 11(5), (6) and (8)). Importers add their own contact details, ensure accompanying instructions or assembly instructions, preserve conformity during storage and transport, take corrective action, keep a copy of the relevant EU declaration for at least 10 years, and cooperate with authorities.",
    },
    {
      type: "h2",
      id: "distributors",
      text: "Distributors (Articles 15 and 16)",
    },
    {
      type: "p",
      text: "Distributors must act with due care. Before making machinery or a related product available they verify CE marking, the EU declaration of conformity referred to in Article 10(8), instructions referred to in Article 10(7) in a language easily understood by users as determined by the Member State of making available, and manufacturer/importer identification (Article 15(2)). For partly completed machinery they verify the EU declaration of incorporation, assembly instructions, and identification (Article 16(2)). They must not make a non-compliant product available, must preserve conformity in storage and transport, ensure corrective action, inform authorities of risks, and cooperate on reasoned request.",
    },
    {
      type: "h2",
      id: "when-importer-is-manufacturer",
      text: "When importer or distributor obligations become manufacturer obligations (Article 17)",
    },
    {
      type: "excerpt",
      citation: "Article 17",
      text: "An importer or distributor shall be considered to be a manufacturer for the purposes of this Regulation, and shall be subject to the obligations of the manufacturer set out in Articles 10 and 11, where that importer or distributor places a product within the scope of this Regulation on the market under its name or trademark or modifies a product already placed on the market in such a way that compliance with the applicable requirements might be affected.",
    },
  ],
};
