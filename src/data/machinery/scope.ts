import type { SectionDoc } from "../../lib/types";
import { MACHINERY_SOURCE } from "./meta";

export const scope: SectionDoc = {
  id: "scope",
  slug: "scope",
  title: "Scope",
  summary:
    "Article 2 applies the Regulation to machinery, listed related products, and partly completed machinery, and sets out the exclusions.",
  citations: ["Article 2", "Article 3(1)–(10)", "Article 9"],
  source: MACHINERY_SOURCE,
  blocks: [
    {
      type: "h2",
      id: "applies-to",
      text: "What the Regulation applies to (Article 2(1))",
    },
    {
      type: "p",
      text: "The Regulation applies to machinery and the related products listed below. It also applies to partly completed machinery. Together these are referred to as “products within the scope of this Regulation”.",
    },
    {
      type: "table",
      columns: ["Article 2(1)", "Product"],
      rows: [
        ["Machinery", "as defined in Article 3, point (1)"],
        ["(a)", "interchangeable equipment"],
        ["(b)", "safety components"],
        ["(c)", "lifting accessories"],
        ["(d)", "chains, ropes and webbing"],
        ["(e)", "removable mechanical transmission devices"],
        ["second subparagraph", "partly completed machinery"],
      ],
    },
    {
      type: "h2",
      id: "exclusions",
      text: "Exclusions (Article 2(2))",
    },
    {
      type: "p",
      text: "Article 2(2) provides that the Regulation does not apply to the following. Point letters are those of the official English text.",
    },
  ],
  items: [
    {
      id: "art-2-2-a",
      citation: "Article 2(2)(a)",
      title: "Identical spare-part safety components",
      text: "safety components that are intended to be used as spare parts to replace identical components and are supplied by the manufacturer of the original machinery, related product or partly completed machinery",
    },
    {
      id: "art-2-2-b",
      citation: "Article 2(2)(b)",
      title: "Fairgrounds and amusement parks",
      text: "specific equipment for use in fairgrounds or amusement parks",
    },
    {
      id: "art-2-2-c",
      citation: "Article 2(2)(c)",
      title: "Nuclear installations",
      text: "machinery and related products specially designed for use within or used in a nuclear installation and whose conformity with this Regulation may undermine the nuclear safety of that installation",
    },
    {
      id: "art-2-2-d",
      citation: "Article 2(2)(d)",
      title: "Weapons",
      text: "weapons, including firearms",
    },
    {
      id: "art-2-2-e",
      citation: "Article 2(2)(e)",
      title: "Air, water and rail transport",
      text: "means of transport by air, on water and on rail networks except for machinery mounted on those means of transport",
    },
    {
      id: "art-2-2-f",
      citation: "Article 2(2)(f)",
      title: "Aeronautical products (Regulation (EU) 2018/1139)",
      text: "aeronautical products, parts and equipment that fall within the scope of Regulation (EU) 2018/1139 and the definition of machinery under this Regulation, insofar as Regulation (EU) 2018/1139 covers the relevant essential health and safety requirements set out in this Regulation",
    },
    {
      id: "art-2-2-g",
      citation: "Article 2(2)(g)",
      title: "Motor vehicles (Regulation (EU) 2018/858)",
      text: "motor vehicles and their trailers, as well as systems, components, separate technical units, parts and equipment designed and constructed for such vehicles, which fall within the scope of Regulation (EU) 2018/858, except for machinery mounted on those vehicles",
    },
    {
      id: "art-2-2-h",
      citation: "Article 2(2)(h)",
      title: "Two- or three-wheel vehicles and quadricycles (Regulation (EU) No 168/2013)",
      text: "two- or three-wheel vehicles and quadricycles, as well as systems, components, separate technical units, parts and equipment designed and constructed for such vehicles, that fall within the scope of Regulation (EU) No 168/2013, except for machinery mounted on those vehicles",
    },
    {
      id: "art-2-2-i",
      citation: "Article 2(2)(i)",
      title: "Agricultural and forestry tractors (Regulation (EU) No 167/2013)",
      text: "agricultural and forestry tractors, as well as systems, components, separate technical units, parts and equipment designed and constructed for such tractors, that fall within the scope of Regulation (EU) No 167/2013, except for machinery mounted on those tractors",
    },
    {
      id: "art-2-2-j",
      citation: "Article 2(2)(j)",
      title: "Competition motor vehicles",
      text: "motor vehicles exclusively intended for competition",
    },
    {
      id: "art-2-2-k",
      citation: "Article 2(2)(k)",
      title: "Seagoing vessels and mobile offshore units",
      text: "seagoing vessels and mobile offshore units and machinery installed on board such vessels or units",
    },
    {
      id: "art-2-2-l",
      citation: "Article 2(2)(l)",
      title: "Military or police",
      text: "machinery or related products specially designed and constructed for military or police purposes",
    },
    {
      id: "art-2-2-m",
      citation: "Article 2(2)(m)",
      title: "Temporary laboratory research",
      text: "machinery or related products specially designed and constructed for research purposes for temporary use in laboratories",
    },
    {
      id: "art-2-2-n",
      citation: "Article 2(2)(n)",
      title: "Mine winding gear",
      text: "mine winding gear",
    },
    {
      id: "art-2-2-o",
      citation: "Article 2(2)(o)",
      title: "Artistic performances",
      text: "machinery or related products intended to move performers during artistic performances",
    },
    {
      id: "art-2-2-p",
      citation: "Article 2(2)(p)",
      title: "Certain electrical and electronic products (LVD / RED)",
      text: "the following electrical and electronic products, insofar as they fall within the scope of Directive 2014/35/EU or of Directive 2014/53/EU: (i) household appliances intended for domestic use which are not electrically operated furniture; (ii) audio and video equipment; (iii) information technology equipment; (iv) ordinary office machinery, except additive printing machinery for producing three-dimensional products; (v) low-voltage switchgear and control gear; (vi) electric motors",
    },
    {
      id: "art-2-2-q",
      citation: "Article 2(2)(q)",
      title: "Certain high-voltage electrical products",
      text: "the following high-voltage electrical products: (i) switchgear and control gear; (ii) transformers",
    },
  ],
};

scope.blocks.push(
  {
    type: "table",
    columns: ["Point", "Exclusion (official wording, abbreviated display — see item JSON for full text)"],
    rows: scope.items!.map((it) => [it.citation.replace("Article 2(2)", ""), it.title]),
  },
  {
    type: "note",
    title: "Mounted machinery",
    text: "Points (e), (g), (h) and (i) exclude the vehicles or means of transport themselves, but not machinery mounted on them.",
  },
  {
    type: "h2",
    id: "lex-specialis",
    text: "More specific Union harmonisation legislation (Article 9)",
  },
  {
    type: "excerpt",
    citation: "Article 9",
    text: "Where, for a certain product within the scope of this Regulation, the risks addressed by the essential health and safety requirements set out in Annex III are wholly or partly covered by Union harmonisation legislation that is more specific than this Regulation, this Regulation shall not apply to that product to the extent that that specific Union legislation covers such risks.",
  },
);
