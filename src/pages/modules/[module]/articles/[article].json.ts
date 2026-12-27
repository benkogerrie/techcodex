import type { APIRoute } from "astro";
import { findLiveModule } from "../../../../data/catalog";
import {
  MACHINERY_ARTICLES,
  articleRouteSlug,
} from "../../../../data/machinery/deepdive";
import { MACHINERY_SLUG } from "../../../../data/machinery/meta";
import { articleToJson, jsonResponse } from "../../../../lib/markdown";

export function getStaticPaths() {
  const mod = findLiveModule(MACHINERY_SLUG);
  if (!mod) return [];
  return MACHINERY_ARTICLES.map((article) => ({
    params: { module: MACHINERY_SLUG, article: articleRouteSlug(article.article_number) },
    props: { mod, article },
  }));
}

export const GET: APIRoute = ({ props }) => {
  return jsonResponse(articleToJson(props.mod, props.article));
};
