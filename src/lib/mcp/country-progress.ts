import { CLAIMED, OUTCOMES, overview, perCountry, PUBLISHER, SCOPE, states } from "../country-progress.js";
import { EU27 } from "../countries.js";
import { history, readings } from "../progress";
import { load } from "./freshness";
import { READ_ONLY_ANNOTATIONS } from "./protocol";
import type { McpTool } from "./tools";

export const countryProgressTool: McpTool = {
  name: "get_country_progress",
  description:
    "See whether an EU country appears on the official EU lists of certified or candidate EU Digital Identity Wallets (EUDI, eIDAS 2), of bodies that may certify wallets, and of notifying authorities and notified bodies under the Cyber Resilience Act. With a country code: entries, status, date, source and observed changes per list. Without: one outcome per list for all 27, with the names of the entries. An absent entry is not proof that nothing exists.",
  inputSchema: { type: "object", additionalProperties: false, properties: {
    country: { type: "string", pattern: "^[A-Za-z]{2}$", description: "EU country code, e.g. CZ or NL." },
  } },
  annotations: READ_ONLY_ANNOTATIONS,
  async handler(args, ctx) {
    const { country, ...rest } = args as Record<string, unknown>;
    const asked = typeof country === "string" ? country.trim().toUpperCase() : undefined;
    const code = asked === "EL" ? "GR" : asked;
    if (Object.keys(rest).length || (country !== undefined && !EU27.includes(code as string)))
      return { ok: false, error: { code: "invalid_params", message: "Use the two-letter code of an EU country, or omit country for all 27.", data: { countries: EU27 } } };
    const now = Date.now(), all = states(readings, await load(ctx), now);
    return { ok: true, data: { evaluatedAt: new Date(now).toISOString(), ...(code ? perCountry(all, history, code) : overview(all)),
      outcomes: OUTCOMES, scope: SCOPE, claimedMeaning: CLAIMED, publisherText: PUBLISHER, freshness: all.map(s => s.freshness) } };
  },
};
