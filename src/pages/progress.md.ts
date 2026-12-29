import type { APIRoute } from "astro";
import { markdownResponse } from "../lib/markdown";
import { progressList, progressMarkdown } from "../lib/progress";
export const GET: APIRoute = () => markdownResponse(progressMarkdown(progressList()));
