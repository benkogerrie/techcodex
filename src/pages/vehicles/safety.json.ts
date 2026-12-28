import type { APIRoute } from "astro";
import { jsonResponse } from "../../lib/markdown";
import { vehicleSafetyList } from "../../lib/vehicles";
export const GET: APIRoute = () => jsonResponse(vehicleSafetyList());
