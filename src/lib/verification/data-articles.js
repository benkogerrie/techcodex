// Expose the two linked excerpts together. Never silently omit the exception
// or upgrade a section extract into a full, independently verified article.
const PIN = "32023R2854";

function excerpt(blocks, number) {
  const citation = "Article " + number;
  const matches = blocks.filter(b => b?.type === "excerpt" && b.citation === citation);
  if (matches.length !== 1 || typeof matches[0].text !== "string") return null;
  const text = matches[0].text;
  const [heading, title, ...paragraphs] = text.trim().split(/\r?\n/);
  const count = number === "29" ? 7 : 3;
  if (heading !== citation || !title?.trim() || paragraphs.length !== count ||
      paragraphs.some((p, i) => !p.startsWith((i + 1) + ". ") || !p.trimEnd().endsWith("."))) return null;
  if (number === "31" && !paragraphs[0].includes("Article 29")) return null;
  return { article_number: number, citation, title, kind: "section_excerpt", excerpt: text };
}

export function dataArticle(payload, number) {
  if (number !== "29" && number !== "31") return null;
  const { module, techcodex, section, blocks } = payload ?? {};
  if (module?.slug !== "eu-data-act-2023-2854" || !module.version ||
      section?.slug !== "cloud-switching" || !Array.isArray(blocks)) return null;
  const { consolidationId, officialSource, html, md, json } = section;
  if (consolidationId !== PIN || officialSource?.celex !== PIN ||
      officialSource.url !== "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + PIN ||
      !html || !md || !json) return null;
  const article = excerpt(blocks, number);
  const relatedArticle = excerpt(blocks, number === "29" ? "31" : "29");
  if (!article || !relatedArticle) return null;
  return {
    techcodex, module, article, relatedArticle, consolidationId, officialSource, html, md, json,
    limitation: "Paired Chapter VI excerpts from the original English edition. Links point to the section. Check Articles 2(36), 29, 31 and 50 together before applying the ban.",
    verification: {
      tool: "verify_claim",
      rule: "data-act-switching",
      hint: "Supply asOf and known facts only. Check switchingCharge, limitedTest, customBuilt and broadCatalogue. This evaluates only the Article 29(1) prohibition.",
    },
  };
}
