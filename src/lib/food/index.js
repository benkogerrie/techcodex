import { expanded } from "./expanded.js";
import { cases } from "./claims.js";
import { references } from "./references.js";
import { breakfast, milestones } from "./breakfast.js";
import { reviewed, assess, inputs } from "./transition.js";

const origin = "https://techcodex.org/food";
export const limits = "Selected provisions reviewed through " + reviewed +
  ". Consolidations are reading aids and may incorporate later corrections. Use the Official Journal and the applicable national law. This index cannot certify a label.";
const eurLex = (id, language) => "https://eur-lex.europa.eu/legal-content/" + language + "/TXT/?uri=CELEX:" +
  encodeURIComponent(id).replaceAll("(", "%28").replaceAll(")", "%29");

function enrich(source) {
  if (source.kind === "national") return source;
  const language = source.language ?? "EN";
  const urls = source.language ? [source.language] : ["EN", "NL"];
  const links = Object.fromEntries(urls.map(lang => [lang, eurLex(source.celex, lang)]));
  const versions = {
    "02011R1169-20250401": { EN:"004.001", NL:"004.004" },
    "02002R0178-20260101": { EN:"012.001", NL:"012.001" },
    "02006R1924-20141213": { EN:"004.001", NL:"004.003" },
    "02018R0775-20190609": { EN:"001.001", NL:"001.001" },
  }[source.celex];
  return { ...source, url: links[language], links, ...(versions && { versions }) };
}
export const topics = [...references, ...expanded, ...breakfast].map(card => {
  const sources = card.sources.map(enrich);
  const notices = sources.filter(r => r.kind === "corrigendum" &&
    sources.some(s => s.kind === "consolidated" && s.date < r.date &&
      (s.celex.slice(1, 10) === r.celex.slice(1, 10) ||
       (s.celex.startsWith("02006R1924") && r.celex === "32012R1047R(02)"))));
  return { ...card, sources, html: origin + "#" + card.id,
    ...(Object.hasOwn(cases,card.id) && { claim_fields:["basis", ...cases[card.id]] }),
    ...(notices.length && { later_corrections: notices.map(n => n.celex) }),
    ...assess({ topic: card.id }) };
});

export const schema = inputs(topics.map(t => t.id));
export function lookup(args) {
  const card = topics.find(c => args.topic === c.id);
  if (!card) throw Error("Choose one of the published food topics.");
  const { keywords, ...data } = card;
  return { reviewed, limits, ...data, ...assess(args) };
}

export function asMarkdown() {
  const lines = ["# EU food labelling", "", limits, "",
    "Use lookup_food_law with a topic ID. The dated lot test covers the four directives amended by Directive (EU) 2024/1438 only.",
    "For selected nutrition claims, supply claim with a ready-to-consume basis and the fields for this topic. Check the [source status](https://techcodex.org/freshness#food) before use.",
    "", "## Directive (EU) 2024/1438", "", ...milestones.map(m => "- " + m.date + " — " + m.event + " (" + m.basis + ")"), ""];
  for (const t of topics) {
    lines.push("## [" + t.title + "](" + t.html + ")", "", "Topic `" + t.id + "`", "", t.summary, "", t.caveat, "");
    if (t.claim_fields) lines.push("Claim fields: " + t.claim_fields.join(", "), "");
    for (const s of t.sources) {
      const links = Object.entries(s.links ?? { NL: s.url }).map(([l,u]) =>
        "[" + l + (s.versions ? " " + s.versions[l] : "") + "](" + u + ")").join(" · ");
      lines.push("- " + s.date + " · " + s.kind + " · " + (s.celex ?? s.identifier) + " · " + links + " · " + s.provision + ". " + s.note);
    }
    lines.push("");
  }
  return lines.join("\n");
}

// Use full terms and identifiers. Shared dates, numbers and generic words
// such as “information” alone should never displace a specific legal hit.
const normal = value => " " + value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
  .replace(/[^a-z0-9]+/g, " ").trim() + " ";
function identifiers(s) {
  if (!s.celex) return [];
  const [year, value] = [s.celex.slice(1, 5), String(Number(s.celex.slice(6, 10)))];
  return [s.celex, year + "/" + value, value + "/" + year].map(normal);
}
const index = topics.map(t => ({
  t, terms: [...new Set([t.id, ...t.keywords])].map(normal),
  acts: t.sources.map(source => ({ source, keys: identifiers(source) })),
}));

// Numbers are meaningful only within an instrument. A reference to Article 25
// in the AI Act must never surface the food storage correction.
function provision(q) {
  const number = q.match(/ (?:article|artikel|art) (\d+) /)?.[1];
  if (/ (?:1169 2011|2011 1169|[03]2011r1169) /.test(q)) {
    if (/ (?:annex|bijlage) (?:vi|6) /.test(q)) return "formed-meat-fish";
    if (/ (?:annex|bijlage) (?:iii|3) 4 1 /.test(q)) return "caffeine-drinks";
    if (/ (?:annex|bijlage) (?:ii|2) 10 /.test(q)) return "mustard-exception";
    if (/ (?:annex|bijlage) (?:x|10) /.test(q)) return "date-marking";
    if (/ (?:annex|bijlage) (?:viii|8) /.test(q)) return "ingredient-quantity";
    if (Number(number) >= 30 && Number(number) <= 35) return "nutrition-declaration";
    return {22:"ingredient-quantity",24:"date-marking",26:"primary-ingredient-origin",14:"distance-selling", 21:"allergen-declaration", 25:"after-opening", 44:"distance-selling"}[number];
  }
  if (/ (?:178 2002|2002 178|[03]2002r0178) /.test(q))
    return {18:"food-traceability",19:"withdrawal-recall"}[number];
  if (/ (?:1924 2006|2006 1924|[03]2006r1924) /.test(q) ) {
    if (number === "9") return "low-sugars";
    if (["10","12","13","14"].includes(number)) return "health-claims";
  }
  if (/ (?:2024 1438|32024l1438) /.test(q))
    return {1:"honey", 2:"fruit-juice", 3:"jam", 4:"preserved-milk"}[number];
}

const ELSEWHERE = / (?:traffic jam|machinery|machines|cyber resilience|ai act|nis2|nace|rohs|ppwr) /;
/** The question names another field, so shared words do not point to food. */
export const notFood = query => ELSEWHERE.test(normal(query));

// A title is a route to evidence, never a finding of compliance.
export function foodHits(query, filter) {
  if (filter && filter !== "food" && filter !== "eu-food-law") return [];
  const q = normal(query);
  const allFood = [" food ", " levensmiddelen ", " food law ", " voedselinformatie ", " food labelling ", " food labeling ", " etikettering levensmiddelen "]
    .includes(q.replace(/^ eu | eu $/g, " "));
  const selected = provision(q);
  const transition = / (?:2024 1438|32024l1438) (?:art|artikel|article) [567] | (?:art|artikel|article) [567] (?:2024 1438|32024l1438) | (?:old stock|overgangsregeling|existing stock|sell through|oude voorraad|voorraden|overgangsrecht) /.test(q);
  const hits = [];
  for (const { t, terms, acts } of index) {
    const direct = terms.filter(term => q.includes(term));
    const exact = acts.find(a => a.keys[0] && q.includes(a.keys[0]))?.source;
    const byNumber = acts.find(a => a.keys.slice(1).some(code => q.includes(code)))?.source;
    const relevant = selected === t.id;
    if (!allFood && !direct.length && !exact && !byNumber && !relevant) continue;
    if (!exact && !byNumber && !relevant && !filter &&
        ELSEWHERE.test(q)) continue;
    const stockSource = transition && t.sources.find(s => s.provision === "Articles 5–7");
    const mainReading = t.id === "primary-ingredient-origin" && relevant ? t.sources.find(s => s.celex === "32011R1169") :
      t.id === "health-claims" ? t.sources.at(-1) : t.claim_fields && t.id !== "no-added-salt" ? t.sources.at(-1) :
      ["primary-ingredient-origin","food-traceability","withdrawal-recall","nutrition-declaration","date-marking","ingredient-quantity"].includes(t.id) ? t.sources[0] : undefined;
    const source = stockSource || (exact ?? (byNumber?.celex !== "32011R1169" || !direct.length && !relevant ? byNumber : undefined) ??
      mainReading ?? t.sources.find(s => s.celex === "32014R0828") ??
      t.sources.find(s => s.kind === "corrigendum" || s.kind === "amendment") ?? t.sources[0]);
    const score = 235 + (exact ? 45 : byNumber ? 26 : 0) + (relevant ? 100 : 0)
      + (t.id === "fruit-juice" && direct.some(k => /juice|sap/.test(k)) ? 35 : 0)
      + (t.id === "date-marking" && direct.length && !/ online | webshop | distance selling /.test(q) ? 5 : 0)
      + (t.id === "allergen-declaration" && !direct.length ? 1 : 0)
      + (direct.length ? 60 + Math.max(...direct.map(x => x.length)) : 0);
    const consolidation = source.kind === "consolidated" ? source : t.sources.filter(s => s.kind === "consolidated").at(-1);
    hits.push({ kind: "section", score, title: t.title, snippet: stockSource ? stockSource.note + " Use lookup_food_law with as_of to check both dates and missing facts." : t.summary + " " + t.caveat,
      module: { id: "food", slug: "eu-food-law", title: "EU food labelling" },
      section: { id: t.id, slug: t.id, title: t.title }, itemId: null,
      citation: (source.celex ?? source.identifier) + " · " + source.provision,
      consolidationId: consolidation?.celex ?? null,
      officialSource: { name: source.kind + " · " + source.provision, url: source.url, celex: source.celex },
      html: t.html, md: origin + ".md", json: origin + ".json", lookup: { tool: "lookup_food_law", topic: t.id } });
  }
  return hits;
}
