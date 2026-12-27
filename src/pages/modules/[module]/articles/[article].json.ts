import type { APIRoute } from "astro";
import { articleStaticPaths } from "../../../../data/articles-full";
import { articleToJson, jsonResponse } from "../../../../lib/markdown";

export function getStaticPaths() {
  return articleStaticPaths();
}

export const GET: APIRoute = ({ props }) => {
  return jsonResponse(articleToJson(props.mod, props.article));
};
