/**
 * Articles index sections for modules that publish a per-article dataset.
 * Uses slim indexes only — safe for the MCP Worker bundle.
 */
import {
  AI_ACT_ARTICLES_META,
  ARTICLE_MODULES,
  CRA_ARTICLES_META,
  MACHINERY_ARTICLES_META,
  articleSitePath,
  articleUrls,
  type ArticleIndexEntry,
  type ArticleModuleSlug,
} from "../lib/articles";
import type { CatalogItem, SectionDoc } from "../lib/types";
import { AI_ACT_SLUG, AI_ACT_SOURCE } from "./ai-act/meta";
import { CRA_SLUG, CRA_SOURCE } from "./cra/meta";
import { DEEPDIVE_COUNTS, DEEPDIVE_SOURCE } from "./machinery/deepdive";
import { MACHINERY_SLUG, MACHINERY_SOURCE } from "./machinery/meta";

function itemsFor(slug: ArticleModuleSlug, articles: ArticleIndexEntry[]): CatalogItem[] {
  return articles.map((a) => {
    const urls = articleUrls(slug, a.article_number);
    return {
      id: `article-${a.article_number}`,
      citation: a.article,
      title: a.title,
      text: a.title,
      href: articleSitePath(slug, a.article_number),
      html: urls.html,
      md: urls.md,
      json: urls.json,
    };
  });
}

function chapterBlocks(slug: ArticleModuleSlug, articles: ArticleIndexEntry[]) {
  const chapterOrder: string[] = [];
  const byChapter = new Map<string, ArticleIndexEntry[]>();
  for (const a of articles) {
    const key = `${a.chapter} — ${a.chapter_title}`;
    if (!byChapter.has(key)) {
      chapterOrder.push(key);
      byChapter.set(key, []);
    }
    byChapter.get(key)!.push(a);
  }
  return chapterOrder.flatMap((chapter) => {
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
          const path = articleSitePath(slug, a.article_number);
          return [a.article, a.title, path, `${path}.json`];
        }),
      },
    ];
  });
}

export function machineryArticlesSection(): SectionDoc {
  const articles = MACHINERY_ARTICLES_META;
  const inserted = DEEPDIVE_COUNTS.inserted_articles.join(", ");
  return {
    id: "articles",
    slug: "articles",
    title: "Articles",
    summary: `All ${DEEPDIVE_COUNTS.articles_total} articles of Regulation (EU) 2023/1230 (Articles 1–54 plus inserted Articles ${inserted}) from consolidated text ${DEEPDIVE_SOURCE.consolidation_celex}.`,
    citations: ["Articles 1 to 54", `Articles ${inserted}`],
    source: MACHINERY_SOURCE,
    items: itemsFor(MACHINERY_SLUG, articles),
    itemsLayout: "hidden",
    blocks: [
      {
        type: "note",
        title: "Consolidated text",
        text: DEEPDIVE_SOURCE.legal_status_note,
      },
      {
        type: "p",
        text: `This index covers ${DEEPDIVE_COUNTS.articles_total} articles (${DEEPDIVE_COUNTS.articles_numbered_1_to_54} numbered 1 to 54 plus inserted Articles ${inserted}) in ${DEEPDIVE_COUNTS.chapters} chapters. Each article is published as HTML, Markdown and JSON at /modules/${MACHINERY_SLUG}/articles/article-{n}. Verbatim text is the consolidated English text of ${DEEPDIVE_SOURCE.consolidation_celex}.`,
      },
      ...chapterBlocks(MACHINERY_SLUG, articles),
    ],
  };
}

export function aiActArticlesSection(): SectionDoc {
  const meta = ARTICLE_MODULES[AI_ACT_SLUG];
  const articles = AI_ACT_ARTICLES_META;
  const inserted = meta.inserted.join(", ");
  return {
    id: "articles",
    slug: "articles",
    title: "Articles",
    summary: `All ${meta.total} articles of Regulation (EU) 2024/1689 (Articles 1–113 plus inserted Articles ${inserted}) from consolidated text ${meta.consolidationId}, including Digital Omnibus on AI (32026R1744) markers.`,
    citations: ["Articles 1 to 113", `Articles ${inserted}`, "Regulation (EU) 2026/1744"],
    source: AI_ACT_SOURCE,
    items: itemsFor(AI_ACT_SLUG, articles),
    itemsLayout: "hidden",
    blocks: [
      {
        type: "note",
        title: "Consolidated text",
        text: `Pinned English consolidation ${meta.consolidationId}. Inserted articles ${inserted} were added by Regulation (EU) 2026/1744 (M1, Digital Omnibus on AI). Source anomalies in Article 1 and Article 111 titles are recorded in title_note.`,
      },
      {
        type: "p",
        text: `This index covers ${meta.total} articles (113 numbered 1 to 113 plus inserted Articles ${inserted}). Each article is published as HTML, Markdown and JSON at /modules/${AI_ACT_SLUG}/articles/article-{n}. Verbatim text is the consolidated English text of ${meta.consolidationId}.`,
      },
      ...chapterBlocks(AI_ACT_SLUG, articles),
    ],
  };
}

export function craArticlesSection(): SectionDoc {
  const meta = ARTICLE_MODULES[CRA_SLUG];
  const articles = CRA_ARTICLES_META;
  return {
    id: "articles",
    slug: "articles",
    title: "Articles",
    summary: `All ${meta.total} articles of Regulation (EU) 2024/2847 (Articles 1–71) from consolidated text ${meta.consolidationId}. Unconsolidated EHDS amendment 32025R0327 Article 104 is flagged on Articles 13, 31 and 32.`,
    citations: ["Articles 1 to 71", "Regulation (EU) 2025/327, Article 104"],
    source: CRA_SOURCE,
    items: itemsFor(CRA_SLUG, articles),
    itemsLayout: "hidden",
    blocks: [
      {
        type: "note",
        title: "Pinned consolidation and unconsolidated EHDS amendment",
        text: `Verbatim text is the pinned English consolidation ${meta.consolidationId}. Regulation (EU) 2025/327 Article 104 replaces Article 13(4) and Article 31(3) and inserts Article 32(5a); those changes are not in the pinned text and are shown separately on those three article pages. Reading the CRA amendments as applying from 26 March 2027 is an interpretation, labelled as such.`,
      },
      {
        type: "p",
        text: `This index covers ${meta.total} articles numbered 1 to 71. Each article is published as HTML, Markdown and JSON at /modules/${CRA_SLUG}/articles/article-{n}.`,
      },
      ...chapterBlocks(CRA_SLUG, articles),
    ],
  };
}
