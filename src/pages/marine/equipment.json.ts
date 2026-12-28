import type { APIRoute } from "astro";
import { jsonResponse } from "../../lib/markdown";
import { marineList } from "../../lib/marine";
export const GET: APIRoute = () => jsonResponse(marineList());
