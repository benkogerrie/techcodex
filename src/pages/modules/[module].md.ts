import type { APIRoute } from "astro";
import { allModules, findModule } from "../../data/catalog";
import { isLive, markdownResponse, moduleToMarkdown, plannedToMarkdown } from "../../lib/markdown";

export function getStaticPaths() {
  return allModules.map((m) => ({ params: { module: m.slug } }));
}

export const GET: APIRoute = ({ params }) => {
  const mod = findModule(params.module!);
  if (!mod) return new Response("Not found", { status: 404 });
  return markdownResponse(isLive(mod) ? moduleToMarkdown(mod) : plannedToMarkdown(mod));
};
