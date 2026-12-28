import type { APIRoute } from "astro";
import { markdownResponse } from "../../lib/markdown";
import { marineList, marineMarkdown } from "../../lib/marine";
export const GET: APIRoute = () => markdownResponse(marineMarkdown(marineList()));
