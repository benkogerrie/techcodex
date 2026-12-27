import type { APIRoute } from "astro";
import { contentLiveModules as liveModules } from "../../../data/content";
import { markdownResponse, sectionToMarkdown } from "../../../lib/markdown";

export function getStaticPaths() {
  return liveModules.flatMap((m) =>
    m.sections.map((s) => ({
      params: { module: m.slug, section: s.slug },
      props: { mod: m, section: s },
    })),
  );
}

export const GET: APIRoute = ({ props }) => {
  return markdownResponse(sectionToMarkdown(props.mod, props.section));
};
