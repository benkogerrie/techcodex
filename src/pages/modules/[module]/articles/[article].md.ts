import type { APIRoute } from "astro";
import { articleStaticPaths } from "../../../../data/articles-full";
import { articleToMarkdown, markdownResponse } from "../../../../lib/markdown";

export function getStaticPaths() {
  return articleStaticPaths();
}

export const GET: APIRoute = ({ props }) => {
  return markdownResponse(articleToMarkdown(props.mod, props.article));
};
