import type { SectionDoc } from "../../lib/types";
import { MACHINERY_SOURCE } from "./meta";

export const definitions: SectionDoc = {
  id: "definitions",
  slug: "definitions",
  title: "Key definitions",
  summary:
    "Official definitions from Article 3 for machinery, related products, safety component, partly completed machinery, substantial modification, and related economic-operator terms. Self-evolving behaviour is addressed in Annex I Part A and Annex III rather than as a standalone Article 3 definition.",
  citations: [
    "Article 3",
    "Annex I, Part A, points 5 and 6",
    "Annex III, General Principles, point 1",
    "Annex III, section 1.2.1",
  ],
  source: MACHINERY_SOURCE,
  blocks: [
    {
      type: "p",
      text: "Article 3 contains 38 numbered definitions in the consolidated text (points (37) and (38) were added by M1). The entries below are the official English wording for the terms most often queried by implementers and agents. Ellipsis is not used: each excerpt is the full definition of that point.",
    },
    {
      type: "h2",
      id: "machinery",
      text: "Machinery — Article 3(1)",
    },
    {
      type: "excerpt",
      citation: "Article 3, point (1)",
      text: "‘machinery’ means:\n(a) an assembly, fitted with or intended to be fitted with a drive system other than directly applied human or animal effort, consisting of linked parts or components, at least one of which moves, and which are joined together for a specific application;\n(b) an assembly referred to in point (a), missing only the components to connect it on site or to sources of energy and motion;\n(c) an assembly referred to points (a) and (b), ready to be installed and able to function as it stands only if mounted on a means of transport, or installed in a building or a structure;\n(d) assemblies of machinery referred to in points (a), (b) and (c), or of partly completed machinery, which, in order to achieve the same end, are arranged and controlled so that they function as an integral whole;\n(e) an assembly of linked parts or components, at least one of which moves, and which are joined together, intended for lifting loads and whose only power source is directly applied human effort;\n(f) an assembly as referred to in points (a) to (e) missing only the uploading of the software intended for the specific application foreseen by the manufacturer.",
    },
    {
      type: "h2",
      id: "related-products",
      text: "Related products — Article 2(1) and Article 3(2)–(9)",
    },
    {
      type: "p",
      text: "“Related products” are not given a single catch-all definition. Article 2(1) lists them; Article 3 then defines each listed category.",
    },
  ],
  items: [
    {
      id: "art-3-1",
      citation: "Article 3(1)",
      title: "machinery",
      text: "See excerpt above. Point (f) is new relative to Directive 2006/42/EC: an assembly missing only the uploading of the software intended for the specific application foreseen by the manufacturer is still machinery.",
    },
    {
      id: "art-3-2",
      citation: "Article 3(2)",
      title: "interchangeable equipment",
      text: "‘interchangeable equipment’ means a device which, after the putting into service of machinery or an agricultural or forestry tractor, is assembled with that machinery or agricultural or forestry tractor by the operator in order to change its function or to attribute a new function to it, provided that the device is not a tool",
    },
    {
      id: "art-3-3",
      citation: "Article 3(3)",
      title: "safety component",
      text: "‘safety component’ means a physical or digital component, including software, of a product within the scope of this Regulation, which is designed or intended to fulfil a safety function and which is independently placed on the market, the failure or malfunction of which endanger the safety of persons, but which is not necessary in order for that product to function or for which normal components may be substituted in order for that product to function",
    },
    {
      id: "art-3-4",
      citation: "Article 3(4)",
      title: "safety function",
      text: "‘safety function’ means a function that serves to fulfil a protective measure designed to eliminate, or, if that is not possible, to reduce, a risk, which, if it fails, could result in an increase of that risk",
    },
    {
      id: "art-3-10",
      citation: "Article 3(10)",
      title: "partly completed machinery",
      text: "‘partly completed machinery’ means an assembly which is not yet machinery as it cannot in itself perform a specific application and which is only intended to be incorporated into or assembled with machinery or other partly completed machinery or equipment, thereby forming machinery",
    },
    {
      id: "art-3-16",
      citation: "Article 3(16)",
      title: "substantial modification",
      text: "‘substantial modification’ means a modification of machinery or a related product, by physical or digital means after that machinery or related product has been placed on the market or put into service, which is not foreseen or planned by the manufacturer, and which affects the safety of that machinery or related product, by creating a new hazard, or by increasing an existing risk, which requires: (a) the addition of guards or protective devices to that machinery or related product the processing of which necessitates the modification of the existing safety control system; or (b) the adoption of additional protective measures to ensure the stability or mechanical strength of that machinery or related product",
    },
    {
      id: "art-3-18",
      citation: "Article 3(18)",
      title: "manufacturer",
      text: "‘manufacturer’ means any natural or legal person who: (a) manufactures products within the scope of this Regulation or who has those products designed or manufactured, and markets those products under its name or trademark; or (b) manufactures products within the scope of this Regulation, and puts those products into service for its own use",
    },
    {
      id: "art-3-19",
      citation: "Article 3(19)",
      title: "authorised representative",
      text: "‘authorised representative’ means any natural or legal person established within the Union who has received a written mandate from a manufacturer to act on its behalf in relation to specified tasks",
    },
    {
      id: "art-3-20",
      citation: "Article 3(20)",
      title: "importer",
      text: "‘importer’ means any natural or legal person established within the Union who places a product within the scope of this Regulation from a third country on the Union market",
    },
    {
      id: "art-3-21",
      citation: "Article 3(21)",
      title: "distributor",
      text: "‘distributor’ means any natural or legal person in the supply chain, other than the manufacturer or the importer, who makes a product within the scope of this Regulation available on the market",
    },
    {
      id: "art-3-22",
      citation: "Article 3(22)",
      title: "economic operator",
      text: "‘economic operator’ means the manufacturer, the authorised representative, the importer or the distributor",
    },
  ],
};

definitions.blocks.push(
  {
    type: "deflist",
    items: definitions.items!.slice(1).map((it) => ({
      term: it.title,
      citation: it.citation,
      definition: it.text,
    })),
  },
  {
    type: "h2",
    id: "self-evolving",
    text: "AI / fully or partially self-evolving behaviour",
  },
  {
    type: "p",
    text: "Article 3 does not define “artificial intelligence”, “machine learning”, or “self-evolving behaviour”. Those terms appear in Annex I, Annex II and Annex III, and (after M2) in Article 8 with a cross-reference to Regulation (EU) 2024/1689 (AI Act).",
  },
  {
    type: "excerpt",
    citation: "Annex I, Part A, point 5",
    text: "Safety components with fully or partially self-evolving behaviour using machine learning approaches ensuring safety functions.",
  },
  {
    type: "excerpt",
    citation: "Annex I, Part A, point 6",
    text: "Machinery that has embedded systems with fully or partially self-evolving behaviour using machine learning approaches ensuring safety functions that have not been placed independently on the market, in respect only of those systems.",
  },
  {
    type: "excerpt",
    citation: "Annex III, General Principles, point 1, third subparagraph",
    text: "The risk assessment and risk reduction shall include hazards that might arise during the lifecycle of the machinery or related product that are foreseeable at the time of placing the machinery or related product on the market as an intended evolution of its fully or partially self-evolving behaviour or logic as a result of the machinery or related product designed to operate with varying levels of autonomy.",
  },
  {
    type: "excerpt",
    citation: "Annex III, section 1.2.1, third paragraph, chapeau",
    text: "Control systems of machinery or related products with fully or partially self-evolving behaviour or logic that are designed to operate with varying levels of autonomy shall be designed and constructed in such a way that:",
  },
  {
    type: "p",
    text: "The three conditions that follow that chapeau are: (a) they shall not cause the machinery or related product to perform actions beyond its defined task and movement space; (b) recording of data on the safety related decision-making process for software based safety systems ensuring safety function including safety components, after placing on the market or putting into service, is enabled and retained for one year after collection, exclusively to demonstrate conformity further to a reasoned request from a competent national authority; (c) it shall be possible at all times to correct the machinery or related product in order to maintain its inherent safety.",
  },
  {
    type: "excerpt",
    citation: "Article 8, third paragraph (M2)",
    text: "The Commission shall adopt delegated acts in accordance with Article 47 of this Regulation to amend Annex III to this Regulation by adding health and safety requirements in respect of Artificial Intelligence (AI) systems that are classified as high-risk pursuant to Article 6(1) of Regulation (EU) 2024/1689 of the European Parliament and of the Council due to the fact that they are a safety component in a product covered by this Regulation, or they are themselves a product covered by this Regulation. Those requirements shall ensure that the relevant requirements set out in Chapter III, Section 2, and Articles 17, 19, 72 and 73 of Regulation (EU) 2024/1689 are reflected.",
  },
  {
    type: "p",
    text: "Article 8, fourth paragraph (M2) provides that those delegated acts shall apply by 2 August 2028.",
  },
  {
    type: "h2",
    id: "substantial-modification-effect",
    text: "Effect of a substantial modification (Article 18)",
  },
  {
    type: "excerpt",
    citation: "Article 18, first paragraph",
    text: "A natural or legal person that carries out a substantial modification of machinery or a related product shall be considered to be a manufacturer for the purposes of this Regulation and shall be subject to the obligations of the manufacturer set out in Article 10 for that machinery or related product or, if the substantial modification has an impact on the safety of only machinery or a related product that is part of an assembly of machinery, for that affected machinery or related product, as demonstrated in the risk assessment.",
  },
  {
    type: "excerpt",
    citation: "Article 18, third paragraph",
    text: "A non-professional user who carries out a substantial modification to his or her machinery or related product, for his or her own use, shall not be considered to be a manufacturer for the purposes of this Regulation and shall not be subject to the obligations on the manufacturer set out in Article 10.",
  },
);
