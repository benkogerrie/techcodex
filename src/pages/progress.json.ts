import type { APIRoute } from "astro";
import { jsonResponse } from "../lib/markdown";
import { progressList } from "../lib/progress";
export const GET: APIRoute = () => jsonResponse(progressList());
