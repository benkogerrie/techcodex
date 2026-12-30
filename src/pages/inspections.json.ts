import type { APIRoute } from "astro";
import { inspectionList } from "../lib/inspection-duties";
import { jsonResponse } from "../lib/markdown";
export const GET: APIRoute = () => jsonResponse(inspectionList());
