import type { APIRoute } from "astro";
import { jsonResponse } from "../../lib/markdown";
import { registerCoverage } from "../../lib/register-coverage.mjs";
export const GET: APIRoute = () => jsonResponse(registerCoverage());
