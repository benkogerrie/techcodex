import type { CatalogItem, SectionDoc } from "../../lib/types";
import {
  CONSOLIDATION_ID,
  DEEPDIVE_COUNTS,
  MACHINERY_DEFINITIONS,
  definitionAnchor,
  definitionSlug,
  definitionUrls,
  formattedDefinitionText,
} from "./deepdive";
import { MACHINERY_SOURCE } from "./meta";

const machinery = MACHINERY_DEFINITIONS.find((d) => d.number === 1)!;

const items: CatalogItem[] = MACHINERY_DEFINITIONS.map((d) => {
  const urls = definitionUrls(d);
  return {
    id: definitionAnchor(d.number),
    citation: `Article 3${d.label}`,
    title: d.term,
    text: d.verbatim_text,
    href: `/modules/eu-machinery-regulation-2023-1230/definitions#${urls.fragment}`,
    html: urls.html,
    md: urls.md,
    json: urls.json,
  };
});

export const definitions: SectionDoc = {
  id: "definitions",
  slug: "definitions",
  title: "Key definitions",
  summary: `All ${DEEPDIVE_COUNTS.article_3_definitions} official Article 3 definitions from consolidated text ${CONSOLIDATION_ID}. Points (37) and (38) were inserted by M1. Self-evolving behaviour is addressed in Annex I Part A and Annex III rather than as a standalone Article 3 definition.`,
  citations: [
    "Article 3",
    "Annex I, Part A, points 5 and 6",
    "Annex III, General Principles, point 1",
    "Annex III, section 1.2.1",
  ],
  source: MACHINERY_SOURCE,
  items,
  blocks: [
    {
      type: "p",
      text: `Article 3 contains ${DEEPDIVE_COUNTS.article_3_definitions} numbered definitions in the consolidated text (points (37) and (38) were added by M1). Each entry below is the official English wording of that point.`,
    },
    {
      type: "h2",
      id: definitionSlug(machinery.term),
      text: `Machinery — Article 3${machinery.label}`,
    },
    {
      type: "excerpt",
      citation: `Article 3, point ${machinery.label}`,
      text: formattedDefinitionText(machinery),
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
    {
      type: "deflist",
      items: MACHINERY_DEFINITIONS.slice(1).map((d) => ({
        term: d.term,
        citation: `Article 3, point ${d.label}`,
        definition: d.verbatim_text,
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
  ],
};
