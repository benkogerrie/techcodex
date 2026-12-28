import { markdownResponse } from "../lib/markdown";
import { asMarkdown } from "../lib/food/index.js";
export const GET = () => markdownResponse(asMarkdown());
