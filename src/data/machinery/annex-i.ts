import type { CatalogItem, SectionDoc } from "../../lib/types";
import { MACHINERY_SOURCE } from "./meta";

const partA: CatalogItem[] = [
  {
    id: "annex-i-a-1",
    part: "A",
    citation: "Annex I, Part A, point 1",
    title: "Removable mechanical transmission devices including their guards",
    text: "Removable mechanical transmission devices including their guards.",
  },
  {
    id: "annex-i-a-2",
    part: "A",
    citation: "Annex I, Part A, point 2",
    title: "Guards for removable mechanical transmission devices",
    text: "Guards for removable mechanical transmission devices.",
  },
  {
    id: "annex-i-a-3",
    part: "A",
    citation: "Annex I, Part A, point 3",
    title: "Vehicle servicing lifts",
    text: "Vehicle servicing lifts.",
  },
  {
    id: "annex-i-a-4",
    part: "A",
    citation: "Annex I, Part A, point 4",
    title: "Portable cartridge-operated fixing and other impact machinery",
    text: "Portable cartridge-operated fixing and other impact machinery.",
  },
  {
    id: "annex-i-a-5",
    part: "A",
    citation: "Annex I, Part A, point 5",
    title:
      "Safety components with fully or partially self-evolving behaviour using machine learning approaches ensuring safety functions",
    text: "Safety components with fully or partially self-evolving behaviour using machine learning approaches ensuring safety functions.",
  },
  {
    id: "annex-i-a-6",
    part: "A",
    citation: "Annex I, Part A, point 6",
    title:
      "Machinery with embedded self-evolving ML systems ensuring safety functions",
    text: "Machinery that has embedded systems with fully or partially self-evolving behaviour using machine learning approaches ensuring safety functions that have not been placed independently on the market, in respect only of those systems.",
  },
];

const partB: CatalogItem[] = [
  {
    id: "annex-i-b-1",
    part: "B",
    citation: "Annex I, Part B, point 1",
    title: "Circular saws (single- or multi-blade) for wood or meat (and similar materials)",
    text: "Circular saws (single- or multi-blade) for working with wood and material with similar physical characteristics or for working with meat and material with similar physical characteristics, of the following types: 1.1 sawing machinery with fixed blade(s) during cutting, having a fixed bed or support with manual feed of the workpiece or with a demountable power feed; 1.2 sawing machinery with fixed blade(s) during cutting, having a manually operated reciprocating saw-bench or carriage; 1.3 sawing machinery with fixed blade(s) during cutting, having a built-in mechanical feed device for the workpieces, with manual loading and/or unloading; 1.4 sawing machinery with movable blade(s) during cutting, having mechanical movement of the blade, with manual loading and/or unloading.",
  },
  {
    id: "annex-i-b-2",
    part: "B",
    citation: "Annex I, Part B, point 2",
    title: "Hand-fed surface planing machinery for woodworking",
    text: "Hand-fed surface planing machinery for woodworking.",
  },
  {
    id: "annex-i-b-3",
    part: "B",
    citation: "Annex I, Part B, point 3",
    title: "Thicknessers for one-side dressing (woodworking)",
    text: "Thicknessers for one-side dressing having a built-in mechanical feed device, with manual loading and/or unloading for woodworking.",
  },
  {
    id: "annex-i-b-4",
    part: "B",
    citation: "Annex I, Part B, point 4",
    title: "Band-saws with manual loading and/or unloading (wood or meat)",
    text: "Band-saws with manual loading and/or unloading for working with wood and material with similar physical characteristics or for working with meat and material with similar physical characteristics, of the following types: 4.1 sawing machinery with fixed blade(s) during cutting, having a fixed or reciprocating-movement bed or support for the workpiece; 4.2 sawing machinery with blade(s) assembled on a carriage with reciprocating motion.",
  },
  {
    id: "annex-i-b-5",
    part: "B",
    citation: "Annex I, Part B, point 5",
    title: "Combined machinery of the types referred to in points 1 to 4 and point 7",
    text: "Combined machinery of the types referred to in points 1 to 4 and in point 7 for working with wood and material with similar physical characteristics.",
  },
  {
    id: "annex-i-b-6",
    part: "B",
    citation: "Annex I, Part B, point 6",
    title: "Hand-fed tenoning machinery with several tool holders for woodworking",
    text: "Hand-fed tenoning machinery with several tool holders for woodworking.",
  },
  {
    id: "annex-i-b-7",
    part: "B",
    citation: "Annex I, Part B, point 7",
    title: "Hand-fed vertical spindle moulding machinery (wood)",
    text: "Hand-fed vertical spindle moulding machinery for working with wood and material with similar physical characteristics.",
  },
  {
    id: "annex-i-b-8",
    part: "B",
    citation: "Annex I, Part B, point 8",
    title: "Portable chainsaws for woodworking",
    text: "Portable chainsaws for woodworking.",
  },
  {
    id: "annex-i-b-9",
    part: "B",
    citation: "Annex I, Part B, point 9",
    title: "Presses, including press-brakes, for the cold working of metals",
    text: "Presses, including press-brakes, for the cold working of metals, with manual loading and/or unloading, whose movable working parts may have a travel exceeding 6 mm and a speed exceeding 30 mm/s.",
  },
  {
    id: "annex-i-b-10",
    part: "B",
    citation: "Annex I, Part B, point 10",
    title: "Injection or compression plastics-moulding machinery with manual loading or unloading",
    text: "Injection or compression plastics-moulding machinery with manual loading or unloading.",
  },
  {
    id: "annex-i-b-11",
    part: "B",
    citation: "Annex I, Part B, point 11",
    title: "Injection or compression rubber-moulding machinery with manual loading or unloading",
    text: "Injection or compression rubber-moulding machinery with manual loading or unloading.",
  },
  {
    id: "annex-i-b-12",
    part: "B",
    citation: "Annex I, Part B, point 12",
    title: "Machinery for underground working",
    text: "Machinery for underground working of the following types: 12.1 locomotives and brake-vans; 12.2 hydraulic-powered roof supports.",
  },
  {
    id: "annex-i-b-13",
    part: "B",
    citation: "Annex I, Part B, point 13",
    title: "Manually loaded household-refuse trucks with a compression mechanism",
    text: "Manually loaded trucks for the collection of household refuse incorporating a compression mechanism.",
  },
  {
    id: "annex-i-b-14",
    part: "B",
    citation: "Annex I, Part B, point 14",
    title: "Devices for lifting persons (fall hazard > 3 m)",
    text: "Devices for the lifting of persons or of persons and goods involving a hazard of falling from a vertical height of more than 3 m.",
  },
  {
    id: "annex-i-b-15",
    part: "B",
    citation: "Annex I, Part B, point 15",
    title: "Protective devices designed to detect the presence of persons",
    text: "Protective devices designed to detect the presence of persons.",
  },
  {
    id: "annex-i-b-16",
    part: "B",
    citation: "Annex I, Part B, point 16",
    title: "Power-operated interlocking movable guards for points 9, 10 and 11",
    text: "Power-operated interlocking movable guards designed to be used as safeguards in machinery referred to in points 9, 10 and 11 of this Part.",
  },
  {
    id: "annex-i-b-17",
    part: "B",
    citation: "Annex I, Part B, point 17",
    title: "Logic units to ensure safety functions",
    text: "Logic units to ensure safety functions.",
  },
  {
    id: "annex-i-b-18",
    part: "B",
    citation: "Annex I, Part B, point 18",
    title: "Roll-over protective structures (ROPS)",
    text: "Roll-over protective structures (ROPS).",
  },
  {
    id: "annex-i-b-19",
    part: "B",
    citation: "Annex I, Part B, point 19",
    title: "Falling-object protective structures (FOPS)",
    text: "Falling-object protective structures (FOPS).",
  },
];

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
      text: "CATEGORIES OF MACHINERY OR RELATED PRODUCTS TO WHICH ONE OF THE PROCEDURES REFERRED TO IN ARTICLE 25(2) AND (3) SHALL BE APPLIED",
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
      text: "Official chapeau: “Categories of machinery or related products to which a procedure referred to in Article 25(2) shall be applied”. The manufacturer must apply one of: (a) EU type-examination (module B, Annex VII) followed by conformity to type based on internal production control (module C, Annex VIII); (b) full quality assurance (module H, Annex IX); or (c) unit verification (module G, Annex X). Internal production control (module A) is not available for Part A.",
    },
    {
      type: "table",
      caption: "Annex I, Part A — official list, six categories.",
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
      text: "Official chapeau: “Categories of machinery or related products to which one of the procedures referred to in Article 25(3) shall be applied”. Article 25(3) allows internal production control (module A, Annex VI) only if the manufacturer designs and constructs the machinery or related product in accordance with the harmonised standards or common specifications specific to that category covering all the relevant essential health and safety requirements. Otherwise the manufacturer must apply module B+C, module H, or module G (Article 25(3), last subparagraph).",
    },
    {
      type: "table",
      caption: "Annex I, Part B — official list, 19 categories.",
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
