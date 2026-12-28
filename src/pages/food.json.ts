import { jsonResponse } from "../lib/markdown";
import { limits, topics, schema } from "../lib/food/index.js";
import { reviewed } from "../lib/food/transition.js";
import editions from "../lib/food/editions.json";
export const GET = () => jsonResponse({ reviewed, limits, tool: "lookup_food_law", inputSchema: schema, topics, editions });
