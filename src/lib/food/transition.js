import { checkClaim, claimSchema } from "./claims.js";
import { breakfast, cutover, milestones } from "./breakfast.js";

export const reviewed = "2026-12-28";
const topicIds = new Set(breakfast.map(t => t.id));
const dateFields = ["as_of", "labelled_on", "placed_on"];
const booleans = ["prior_compliant", "stock_remaining"];
const date = { type: "string", format: "date" };
const measures = {
  as_of: { ...date, description: "Market date under review, YYYY-MM-DD. For the four breakfast directives only." },
  labelled_on: { ...date, description: "Date this lot was labelled." },
  placed_on: { ...date, description: "Date this lot was placed on the market." },
  prior_compliant: { type: "boolean", description: "Conformity with the previous rules at the qualifying event. Omit if unknown." },
  stock_remaining: { type: "boolean", description: "Stock of the same lot remains. Omit if unknown." },
  market: { type: "string", enum: ["NL", "other-EU"], description: "Honey only. The national exception is reviewed only for NL." },
  origin_shares: { type: "array", minItems: 2, maxItems: 250, items: { type: "number", exclusiveMinimum: 0, maximum: 100 },
    description: "Honey only. One exact weight percentage per distinct harvest country, up to 2 decimals, sum 100. Separate check of the new rule." },
};
export const inputs = (topics) => ({
  type: "object", additionalProperties: false, required: ["topic"],
  properties: { topic: { type: "string", enum: topics }, claim:claimSchema, ...measures },
});

function requireInput(condition, message) {
  if (!condition) throw new Error(message);
}
// Compare integer hundredths. The tolerance mentioned in the directive does
// not turn the strict "more than" condition into a rounded >= comparison.
function honeyOption({ origin_shares: shares, market }) {
  requireInput(shares !== undefined, "Supply origin_shares when market is set.");
  requireInput(Array.isArray(shares) && shares.length >= 2 && shares.length <= 250 &&
    shares.every(v => Number.isFinite(v) && v > 0 && v <= 100 && Math.round(v * 100) / 100 === v),
    "Supply positive percentages with up to two decimals, one per harvest country.");
  const parts = shares.map(n => Math.round(n * 100)).sort((a, b) => b - a);
  requireInput(parts.reduce((a, b) => a + b) === 10000, "Country shares must add up to 100%.");
  const four = parts.slice(0, 4).reduce((a, b) => a + b);
  const tie = parts[3] === parts[4] && parts.length > 4;
  let outcome, reason;
  if (parts.length <= 4 || four <= 5000) {
    outcome = "threshold_not_met";
    reason = "The option requires more than four countries and a combined top four above 50%.";
  } else if (market !== "NL") {
    outcome = "national_rule_unchecked";
    reason = tie ? "Recital 5 points to the standard rule on ties across fourth place. Check national implementation."
      : "The numeric conditions alone are insufficient. Check the law of the market country.";
  } else if (tie) {
    outcome = "dutch_tie_exclusion";
    reason = "Fourth and fifth place are tied. The Dutch explanatory note directs use of the standard rule.";
  } else {
    outcome = "dutch_option";
    reason = "The Dutch option allows percentages for only the largest four shares. List all countries in descending weight order.";
  }
  return { question: "Can percentages be limited to four under the new honey rule?",
    market: market ?? "unspecified", countries: parts.length, largest_up_to_four_percent: four / 100,
    outcome, reason, basis: "2001/110/EC Article 2(4)(a) as amended and recital 5 of 2024/1438. For NL see Stb. 2025, 388 Article I, Article 6 and its explanation." };
}

function lot(a) {
  const basis = "Directive (EU) 2024/1438, Articles 5–7";
  const result = (outcome, reason, missing = []) => ({ as_of: a.as_of, basis, outcome, reason, missing });
  if (a.as_of < milestones[0].date || a.as_of > reviewed)
    return result("outside_review", "The requested date is outside the publication-to-review window.");
  if (a.as_of < cutover)
    return result("before_application", "The application date for the amended measures has not been reached. Consult the earlier national rules.");
  if (a.prior_compliant === false || a.stock_remaining === false)
    return result("transition_unavailable", "Prior conformity and remaining stock are both necessary.");
  const events = ["labelled_on", "placed_on"];
  const early = events.find(k => a[k] && a[k] < cutover);
  if (!early && events.every(k => a[k]))
    return result("transition_unavailable", "Neither event occurred before 14 June 2026. The boundary day is excluded.");
  const missing = booleans.filter(k => a[k] === undefined);
  if (!early) missing.unshift(events.filter(k => !a[k]).join(" or "));
  if (missing.length)
    return result("unresolved", "A qualifying event, prior conformity and remaining stock must all be established.", missing);
  return result("transition_supported", "The supplied facts support Article 6 sell-through until stocks run out. Qualifying event: " + early + ".");
}

export function assess(a) {
  const keys = Object.keys(a).filter(k => k !== "topic");
  if (keys.includes("claim")) {
    requireInput(keys.length === 1, "Keep claim facts separate from the stock test.");
    return { claim_check: checkClaim(a.topic,a.claim) };
  }
  if (!topicIds.has(a.topic)) {
    requireInput(!keys.length, "Date and batch inputs are supported only for the four breakfast directives.");
    return {};
  }
  requireInput(keys.every(k => Object.hasOwn(measures, k)), "Unexpected field.");
  for (const k of keys) {
    const v = a[k];
    if (dateFields.includes(k)) {
      requireInput(typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !v.startsWith("0000") &&
        Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v, "Use a real YYYY-MM-DD date for " + k + ".");
      if (k !== "as_of") requireInput(a.as_of && v <= a.as_of, "Events cannot follow the date under review.");
    }
    if (booleans.includes(k)) requireInput(typeof v === "boolean", "Use true or false for " + k + ".");
  }
  requireInput(!keys.length || a.as_of, "Supply as_of when checking a lot or origin shares.");
  const option = keys.includes("origin_shares") || keys.includes("market");
  if (option) {
    requireInput(a.topic === "honey" && a.as_of >= cutover && a.as_of <= reviewed, "Use the honey topic and a reviewed date on or after 14 June 2026.");
    requireInput(!keys.includes("market") || ["NL", "other-EU"].includes(a.market), "Use NL or other-EU.");
  }
  return { milestones, ...(a.as_of ? { stock_check: lot(a) } : {}),
    ...(option ? { new_rule_only: honeyOption(a) } : {}) };
}
