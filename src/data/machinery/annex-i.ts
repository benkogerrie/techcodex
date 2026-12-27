import type { CatalogItem, SectionDoc } from "../../lib/types";
import { annexPart, MACHINERY_ANNEX_I } from "./deepdive";
import { MACHINERY_SOURCE } from "./meta";

function partItems(letter: "A" | "B"): CatalogItem[] {
  const part = annexPart(letter);
  if (!part) return [];
  const slug = letter.toLowerCase();
  return part.items.map((it) => ({
    id: `annex-i-${slug}-${it.number}`,
    part: letter,
    citation: `Annex I, Part ${letter}, point ${it.number}`,
    title: it.text.replace(/:$/, ""),
    text: it.full_text,
  }));
}

const partA = partItems("A");
const partB = partItems("B");
const partADoc = annexPart("A")!;
const partBDoc = annexPart("B")!;

export const annexI: SectionDoc = {
  id: "annex-i",
  slug: "annex-i",
  title: "Annex I — high-risk machinery categories",
  summary:
    "Annex I lists categories subject to the specific conformity assessment procedures in Article 25(2) (Part A: mandatory third-party) and Article 25(3) (Part B: internal production control only if designed and constructed in accordance with applicable harmonised standards or common specifications covering all relevant EHSRs).",
  citations: ["Annex I", "Article 6", "Article 25(2)", "Article 25(3)"],
  source: MACHINERY_SOURCE,
  items: [...partA, ...partB],
  blocks: [
    {
      type: "excerpt",
      citation: "Annex I, title",
      text: MACHINERY_ANNEX_I.title,
    },
    {
      type: "excerpt",
      citation: "Article 6(1)",
      text: "Machinery and related products that fall within the categories listed in Annex I, Part A, shall be subject to the specific conformity assessment procedures referred to in Article 25(2), and machinery and related products that fall within the categories listed in Annex I, Part B shall be subject to the specific conformity assessment procedures referred to in Article 25(3).",
    },
    {
      type: "h2",
      id: "part-a",
      text: "Part A — mandatory third-party assessment (Article 25(2))",
    },
    {
      type: "p",
      text: `Official chapeau: “${partADoc.intro.replace(/:$/, "")}”. The manufacturer must apply one of: (a) EU type-examination (module B, Annex VII) followed by conformity to type based on internal production control (module C, Annex VIII); (b) full quality assurance (module H, Annex IX); or (c) unit verification (module G, Annex X). Internal production control (module A) is not available for Part A.`,
    },
    {
      type: "table",
      caption: `Annex I, Part A — official list, ${partADoc.top_level_item_count} categories.`,
      columns: ["Point", "Official text"],
      rows: partA.map((it) => [it.citation.replace("Annex I, Part A, point ", ""), it.text]),
    },
    {
      type: "h2",
      id: "part-b",
      text: "Part B — harmonised-standards option (Article 25(3))",
    },
    {
      type: "p",
      text: `Official chapeau: “${partBDoc.intro.replace(/:$/, "")}”. Article 25(3) allows internal production control (module A, Annex VI) only if the manufacturer designs and constructs the machinery or related product in accordance with the harmonised standards or common specifications specific to that category covering all the relevant essential health and safety requirements. Otherwise the manufacturer must apply module B+C, module H, or module G (Article 25(3), last subparagraph).`,
    },
    {
      type: "table",
      caption: `Annex I, Part B — official list, ${partBDoc.top_level_item_count} categories.`,
      columns: ["Point", "Official text"],
      rows: partB.map((it) => [it.citation.replace("Annex I, Part B, point ", ""), it.text]),
    },
    {
      type: "h2",
      id: "moving-categories",
      text: "Adding, withdrawing or moving categories (Article 6)",
    },
    {
      type: "p",
      text: "Article 6(2) empowers the Commission to adopt delegated acts to amend Annex I by adding a category, withdrawing a category, or moving a category from one Part to the other, using the criteria in Article 6(4), (5) and (7). A category is included in Part A if it presents a serious inherent potential risk and one or more of the conditions in Article 6(7)(a)–(d) is fulfilled; otherwise a category that presents such a risk is included in Part B (Article 6(7), last subparagraph).",
    },
  ],
};
