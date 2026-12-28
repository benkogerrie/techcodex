import { lookup, schema } from "../food/index.js";
import { READ_ONLY_ANNOTATIONS } from "./protocol";
import type { McpTool } from "./tools";

export const foodTool: McpTool = {
  name: "lookup_food_law",
  description: "Selected EU food labelling provisions, language corrections and EUR-Lex editions. Includes traceability, recall, origin, QUID and date marking. Find a topic via search_codex. For sugar, salt, protein or fibre conditions pass claim with basis and the topic’s claim_fields. Unknown inputs stay unresolved. For honey, juice, jam or preserved milk, supply as_of for the 2024/1438 stock transition. Unknown facts stay open. Only NL honey has a national option check.",
  inputSchema: schema,
  annotations: READ_ONLY_ANNOTATIONS,
  handler(args) {
    try { return { ok: true, data: lookup(args) }; }
    catch (e) {
      return { ok: false, error: { code: "invalid_params", message: e instanceof Error ? e.message : "Invalid food input." } };
    }
  },
};
