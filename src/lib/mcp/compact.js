// Keep the full response by default. In compact mode the clean text and the
// canonical citations stay available, including unconsolidated amendments.
export function compactArticle(payload) {
  if (!payload?.article?.verbatim_text) return payload;
  const article = { ...payload.article };
  delete article.verbatim_text_with_consolidation_markers;
  for (const [alias, key] of [
    ["core_obligation", "core_obligation_or_scope"],
    ["exemptions", "exemptions_or_carve_outs"],
    ["transition_dates", "transition_application_review_dates"],
    ["number", "article_number"],
  ]) {
    if (Object.hasOwn(article, key) && JSON.stringify(article[alias]) === JSON.stringify(article[key]))
      delete article[alias];
  }
  for (const key of ["officialSource", "md", "json", "html", "canonical", "consolidationId"]) {
    if (Object.hasOwn(payload, key) && JSON.stringify(article[key]) === JSON.stringify(payload[key]))
      delete article[key];
  }
  return { ...payload, article };
}
