// Selected Annex conditions only. Keep the two alternative fibre tests
// independent and preserve an unknown ingredient purpose as unknown.
const amount = (description, maximum) => ({ type:"number", minimum:0, ...(maximum && { maximum }), description });
const flag = description => ({ type:"boolean", description });
export const cases = {
  "sugar-free": ["sugars_g"],
  "low-sugars": ["sugars_g"],
  "no-added-sugars": ["added_sugars","sweetening_food","natural_sugars"],
  "fibre-claims": ["level","fibre_g_100g","fibre_g_100kcal"],
  "protein-claims": ["level","protein_energy_percent"],
  "no-added-salt": ["added_salt","salted_ingredient","sodium_g","salt_g"],
};
export const claimSchema = {
  type:"object", additionalProperties:false,
  description:"Selected nutrition claim only. Use the food ready for consumption as directed. Omit unknowns. No serving sizes or rounded estimates.",
  properties:{
    basis:{ type:"string", enum:["solid","liquid","alcohol_above_1_2"], description:"Ready-to-consume form. Use alcohol_above_1_2 for beverages above 1.2% alcohol by volume." },
    level:{ type:"string", enum:["source","high"], description:"Fibre or protein claim level" },
    sugars_g:amount("Total sugars in g per 100 g solid or 100 ml liquid"),
    added_sugars:flag("Any added mono- or disaccharides?"),
    sweetening_food:flag("Any other food used for sweetening?"),
    natural_sugars:flag("Naturally occurring sugars present?"),
    fibre_g_100g:amount("Fibre in g per 100 g, including for liquids",100),
    fibre_g_100kcal:amount("Fibre in g per 100 kcal",50),
    protein_energy_percent:amount("Percentage of energy supplied by protein",100),
    added_salt:flag("Sodium or salt added directly?"),
    salted_ingredient:flag("Any ingredient containing added sodium or salt?"),
    sodium_g:amount("Total sodium in g per 100 g solid or 100 ml liquid"),
    salt_g:amount("Salt equivalent in g per 100 g solid or 100 ml liquid"),
  },
};

export function checkClaim(topic, facts) {
  if (!Object.hasOwn(cases,topic) || !facts || typeof facts !== "object" || Array.isArray(facts))
    throw Error("Use a claim object for a supported nutrition claim.");
  const allowed = ["basis", ...cases[topic]];
  for (const [k,v] of Object.entries(facts)) {
    if (!allowed.includes(k)) throw Error("Unexpected field for this claim. Check the topic and units.");
    const spec = claimSchema.properties[k];
    if (typeof v !== spec.type || (spec.enum && !spec.enum.includes(v)) ||
        (spec.type === "number" && (!Number.isFinite(v) || v < 0 || v > (spec.maximum ?? (facts.basis === "solid" && k !== "fibre_g_100kcal" ? 100 : Infinity)))))
      throw Error("Invalid value for " + k + ". Check units and range.");
  }
  const { basis, level, sugars_g, added_sugars, sweetening_food, natural_sugars, fibre_g_100g, fibre_g_100kcal,
    protein_energy_percent, added_salt, salted_ingredient, sodium_g, salt_g } = facts;
  if (fibre_g_100g !== undefined && fibre_g_100kcal !== undefined &&
      ((fibre_g_100g === 0) !== (fibre_g_100kcal === 0) || fibre_g_100g > 9 * fibre_g_100kcal + 1e-10))
    throw Error("Inconsistent fibre values. Use the same prepared food for both units.");
  if (sodium_g !== undefined && salt_g !== undefined) throw Error("Provide either sodium or its salt equivalent.");
  const result = (outcome, reason, missing = []) => ({ outcome, reason, missing, facts,
    provision:"Regulation (EC) 1924/2006, Articles 4(3), 5(3), 6, 8 and Annex",
    limit:"Selected condition only. Verify composition, evidence, applicability and exact wording before use." });
  const ask = (...keys) => result("unresolved","More information is needed.", keys);
  const test = (ok,reason) => result(ok ? "condition_met" : "condition_not_met", reason);
  if (basis === "alcohol_above_1_2") return result("out_of_scope","Article 4(3) restricts claims on these beverages. These nutrition claims are excluded.");
  if (!basis) return ask("basis");
  const unit = basis === "solid" ? "100 g" : "100 ml";
  if (topic === "sugar-free" || topic === "low-sugars") {
    if (sugars_g === undefined) return ask("sugars_g");
    const limit = topic === "sugar-free" ? 0.5 : basis === "solid" ? 5 : 2.5;
    return test(sugars_g <= limit, "Total sugars " + sugars_g + " g per " + unit + ". Maximum " + limit + " g on this basis.");
  }
  if (topic === "no-added-sugars") {
    if (added_sugars || sweetening_food) return test(false,"Added sugars or a food used for sweetening rule out the claim.");
    const missing = ["added_sugars","sweetening_food","natural_sugars"].filter(k => facts[k] === undefined);
    if (missing.length) return ask(...missing);
    return test(true, "Neither addition was reported." + (natural_sugars ? " Check the accompanying statement about naturally occurring sugars in the target language." : ""));
  }
  if (topic === "no-added-salt") {
    if (added_salt || salted_ingredient) return test(false,"Check both direct additions and ingredients containing added salt or sodium.");
    const amount = sodium_g ?? salt_g, max = sodium_g === undefined ? 0.30 : 0.12;
    const label = "Maximum " + max + (sodium_g === undefined ? " g salt" : " g sodium") + " per " + unit + ".";
    if (amount > max) return test(false,label);
    const missing = ["added_salt","salted_ingredient"].filter(k => facts[k] === undefined);
    if (amount === undefined) missing.push("sodium_g or salt_g");
    if (missing.length) return ask(...missing);
    return test(true,"Neither addition was reported. " + label);
  }
  if (!level) return ask("level");
  if (topic === "protein-claims") {
    const min = level === "high" ? 20 : 12;
    if (protein_energy_percent === undefined) return ask("protein_energy_percent");
    return test(protein_energy_percent >= min,"At least " + min + "% of energy must come from protein.");
  }
  const min = level === "high" ? 6 : 3;
  const passes = fibre_g_100g >= min || fibre_g_100kcal >= min / 2;
  const missing = ["fibre_g_100g","fibre_g_100kcal"].filter(k => facts[k] === undefined);
  if (!passes && missing.length) return ask(missing.join(" or "));
  return test(passes,"At least " + min + " g per 100 g or " + (min/2) + " g per 100 kcal. Either route suffices.");
}
