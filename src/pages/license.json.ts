import type { APIRoute } from "astro";
import { licenseJson } from "../data/license";
import { jsonResponse } from "../lib/markdown";

export const GET: APIRoute = () => jsonResponse(licenseJson());
