import type { APIRoute } from "astro";
import { licenseMarkdown } from "../data/license";
import { markdownResponse } from "../lib/markdown";

export const GET: APIRoute = () => markdownResponse(licenseMarkdown());
