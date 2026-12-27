import type { APIRoute } from "astro";
import { liveModules } from "../../../data/catalog";
import { jsonResponse, sectionToJson } from "../../../lib/markdown";

export function getStaticPaths() {
  return liveModules.flatMap((m) =>
    m.sections.map((s) => ({
      params: { module: m.slug, section: s.slug },
      props: { mod: m, section: s },
    })),
  );
}

export const GET: APIRoute = ({ props }) => {
  return jsonResponse(sectionToJson(props.mod, props.section));
};
