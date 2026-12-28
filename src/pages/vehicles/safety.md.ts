import type { APIRoute } from "astro";
import { markdownResponse } from "../../lib/markdown";
import { vehicleSafetyList, vehicleSafetyMarkdown } from "../../lib/vehicles";
export const GET: APIRoute = () => markdownResponse(vehicleSafetyMarkdown(vehicleSafetyList()));
