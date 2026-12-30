import type { APIRoute } from "astro";
import { inspectionList } from "../lib/inspection-duties";
import { markdown } from "../lib/inspection-duties/index.js";
import { markdownResponse } from "../lib/markdown";
export const GET: APIRoute = () => markdownResponse(markdown(inspectionList()));
