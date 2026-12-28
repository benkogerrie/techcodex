import type { ModuleDoc, SectionDoc } from "../lib/types";
import { limits, topics } from "../lib/food/index.js";
import { reviewed } from "../lib/food/transition.js";

const sections: SectionDoc[] = topics.map(t => {
  const sources = t.sources;
  const primary = sources.find(s => s.celex === "32014R0828") ??
    sources.find(s => s.kind === "corrigendum" || s.kind === "amendment") ?? sources[0];
  const blocks: SectionDoc["blocks"] = [
    { type: "p", text: t.summary }, { type: "note", text: t.caveat },
    { type: "meta", fields: [{ label: "TechCodex", value: "Compare the editions", href: t.html },
      ...(t.milestones ? [{ label: "Article 6", value: "Check existing stocks", href: "https://techcodex.org/food#stock" }] : [])] },
  ];
  for (const s of sources) {
    blocks.push({ type:"h2", text: s.date + " · " + s.kind + " · " + (s.celex ?? s.identifier) },
      { type:"p", text:s.provision + ". " + s.note },
      { type:"meta", fields: Object.entries(s.links ?? { NL:s.url }).map(([language, url]) => ({
        label: language, value:(s.versions?.[language] ?? (s.celex ?? s.identifier)), href: String(url),
      })) });
  }
  blocks.push({ type:"note", text:limits });
  return { id:t.id, slug:t.id, title:t.title, summary:t.summary, blocks,
    citations:sources.map(s => (s.celex ?? s.identifier) + " · " + s.provision),
    source:{ name:primary.provision, url:primary.url, celex:primary.celex },
    dataset: { sources, claim_fields:t.claim_fields, milestones:t.milestones, later_corrections:t.later_corrections } };
});

export const foodModule: ModuleDoc = {
  id:"food", slug:"eu-food-law", title:"EU food labelling", shortTitle:"Food labelling",
  status:"live", version:reviewed, lastVerified:reviewed, publishedDate:reviewed, effectiveDate:null,
  officialCitation:"Regulation (EU) No 1169/2011 and selected related acts. Each topic identifies its own provisions and dates.",
  officialSource:{ name:"Regulation (EU) No 1169/2011", celex:"32011R1169", url:"https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32011R1169" },
  summary:"Trace nutrition claims, ingredient origin, food recalls, labelling corrections and stock transitions. Compare Dutch and English editions.",
  sections,
};
