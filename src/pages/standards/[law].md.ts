import type { APIRoute } from "astro";
import { markdownResponse } from "../../lib/markdown";
import { STANDARDS_LAWS, standardsList, standardsMarkdown, type StandardsLaw } from "../../lib/standards";
export const getStaticPaths = () => STANDARDS_LAWS.map(law => ({ params: { law } }));
export const GET: APIRoute = ({ params }) => markdownResponse(standardsMarkdown(standardsList(params.law as StandardsLaw)));
