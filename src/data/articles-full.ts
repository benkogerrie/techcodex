/**
 * Astro-only registry of full per-article datasets.
 * Imported by static article HTML / Markdown / JSON routes.
 * Never import this module from src/lib/mcp or src/data/catalog.
 */
import { findLiveModule } from "./catalog";
import { AI_ACT_ARTICLES } from "./ai-act/articles-full";
import { AI_ACT_SLUG } from "./ai-act/meta";
import { CRA_ARTICLES } from "./cra/articles-full";
import { CRA_SLUG } from "./cra/meta";
import { MACHINERY_ARTICLES } from "./machinery/articles-full";
import { MACHINERY_SLUG } from "./machinery/meta";
import { articleRouteSlug, type CodexArticle } from "../lib/articles";
import { articleAmendment } from "../lib/pending-amendments.js";
import { withExceptions } from "../lib/exceptions.js";
import { markExtracts } from "../lib/extracts.js";
import type { ModuleDoc } from "../lib/types";

const withAmendment = (slug: string, article: Record<string, any>) => ({
  ...article,
  unconsolidated_amendment: article.unconsolidated_amendment ?? articleAmendment(slug, article.article_number),
});

export type ArticlePageProps = {
  mod: ModuleDoc;
  article: CodexArticle;
};

const BUNDLES: { slug: string; articles: CodexArticle[] }[] = [
  { slug: MACHINERY_SLUG, articles: MACHINERY_ARTICLES },
  { slug: AI_ACT_SLUG, articles: AI_ACT_ARTICLES },
  { slug: CRA_SLUG, articles: CRA_ARTICLES },
];

export function articleStaticPaths(): { params: { module: string; article: string }; props: ArticlePageProps }[] {
  return BUNDLES.flatMap(({ slug, articles }) => {
    const mod = findLiveModule(slug);
    if (!mod) return [];
    return articles.map((article) => ({
      params: { module: slug, article: articleRouteSlug(article.article_number) },
      props: { mod, article: withAmendment(slug, withExceptions(markExtracts(article))) as CodexArticle },
    }));
  });
}

export { MACHINERY_ARTICLES, AI_ACT_ARTICLES, CRA_ARTICLES };
