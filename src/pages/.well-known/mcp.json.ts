import type { APIRoute } from "astro";
import { jsonResponse } from "../../lib/markdown";
import { mcpDiscovery } from "../../lib/mcp/discovery";

export const GET: APIRoute = () => jsonResponse(mcpDiscovery());
