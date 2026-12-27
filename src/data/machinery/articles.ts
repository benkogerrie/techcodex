import type { CatalogItem, SectionDoc } from "../../lib/types";
import {
  CONSOLIDATION_ID,
  DEEPDIVE_COUNTS,
  DEEPDIVE_SOURCE,
  MACHINERY_ARTICLES,
  articleRouteSlug,
  articleSitePath,
  articleUrls,
} from "./deepdive";
import { MACHINERY_SOURCE } from "./meta";

const items: CatalogItem[] = MACHINERY_ARTICLES.map((a) => {
  const urls = articleUrls(a.article_number);
  return {
    id: articleRouteSlug(a.article_number),
    citation: a.article,
    title: a.title,
    text: a.core_obligation_or_scope,
    href: articleSitePath(a.article_number),
    html: urls.html,
    md: urls.md,
    json: urls.json,
  };
});

const chapterOrder: string[] = [];
const byChapter = new Map<string, typeof MACHINERY_ARTICLES>();
for (const a of MACHINERY_ARTICLES) {
  const key = `${a.chapter} — ${a.chapter_title}`;
  if (!byChapter.has(key)) {
    chapterOrder.push(key);
    byChapter.set(key, []);
  }
  byChapter.get(key)!.push(a);
}

export const articles: SectionDoc = {
  id: "articles",
  slug: "articles",
  title: "Articles",
  summary: `All ${DEEPDIVE_COUNTS.articles_total} articles of Regulation (EU) 2023/1230 (Articles 1–54 plus inserted Articles ${DEEPDIVE_COUNTS.inserted_articles.join(", ")}) from consolidated text ${CONSOLIDATION_ID}.`,
  citations: [
    "Articles 1 to 54",
    `Articles ${DEEPDIVE_COUNTS.inserted_articles.join(", ")}`,
  ],
  source: MACHINERY_SOURCE,
  items,
  blocks: [
    {
      type: "note",
      title: "Consolidated text",
      text: DEEPDIVE_SOURCE.legal_status_note,
    },
    {
      type: "p",
      text: `This index covers ${DEEPDIVE_COUNTS.articles_total} articles (${DEEPDIVE_COUNTS.articles_numbered_1_to_54} numbered 1 to 54 plus inserted Articles ${DEEPDIVE_COUNTS.inserted_articles.join(", ")}) in ${DEEPDIVE_COUNTS.chapters} chapters. Each article is published as HTML, Markdown and JSON at /modules/eu-machinery-regulation-2023-1230/articles/article-{n}. Verbatim text is the consolidated English text of ${CONSOLIDATION_ID}.`,
    },
    ...chapterOrder.flatMap((chapter) => {
      const rows = byChapter.get(chapter)!;
      return [
        {
          type: "h2" as const,
          id: rows[0]!.chapter.toLowerCase().replace(/\s+/g, "-"),
          text: chapter,
        },
        {
          type: "table" as const,
          columns: ["Article", "Title", "HTML", "JSON"],
          rows: rows.map((a) => {
            const path = articleSitePath(a.article_number);
            return [a.article, a.title, path, `${path}.json`];
          }),
        },
      ];
    }),
  ],
};
