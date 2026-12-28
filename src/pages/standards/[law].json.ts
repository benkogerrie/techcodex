import type { APIRoute } from "astro";
import { jsonResponse } from "../../lib/markdown";
import { STANDARDS_LAWS, standardsList, type StandardsLaw } from "../../lib/standards";
export const getStaticPaths = () => STANDARDS_LAWS.map(law => ({ params: { law } }));
export const GET: APIRoute = ({ params }) => jsonResponse(standardsList(params.law as StandardsLaw));
