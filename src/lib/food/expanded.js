// Each source refers to one reviewed publication. The 2007 corrigendum
// republishes 1924/2006 in full. Later changes are visible in the reading text.
const source = (celex, kind, date) => (provision, note) => ({ celex, kind, date, provision, note });
const fic = source("32011R1169", "original", "2011-11-22");
const ficReading = source("02011R1169-20250401", "consolidated", "2025-04-01");
const general = source("32002R0178", "original", "2002-02-01");
const generalReading = source("02002R0178-20260101", "consolidated", "2026-01-01");
const claims = source("32006R1924", "original", "2006-12-30");
const corrected = source("32006R1924R(01)", "corrigendum", "2007-01-18");
const amendment = source("32012R1047", "amendment", "2012-11-09");
const claimsReading = source("02006R1924-20141213", "consolidated", "2014-12-13");
const nutrition = (entry, note, changes = [], comparative = false) => [
  claims(comparative ? "Articles 1, 8 and 9" : "Articles 1 and 8", "The rules cover commercial claims on labels, in presentation and in advertising. Read the republished text for the conditions."),
  corrected("Articles 4(3), 5(3), 6 and 8(1)", "Assess the food ready to consume as directed. Check supporting evidence and the restrictions on drinks above 1.2% alcohol by volume."),
  ...changes,
  claimsReading((comparative ? "Article 9 and Annex, " : "Annex, ") + entry, note),
];

export const expanded = [
  {
    id: "sugar-free", title: "Sugar-free and the limit for total sugars",
    keywords: ["sugars free", "zero sugar", "zero sugars", "suikervrij", "suikervrije", "zonder suiker", "zonder suikers"],
    summary: "A sugar-free claim allows at most 0.5 g of sugars per 100 g or 100 ml, as applicable. Include naturally occurring sugars. The same limit applies to wording that conveys the same meaning to consumers.",
    caveat: "A rounded zero per serving cannot establish the value per 100 g or 100 ml. A no-added-sugars claim has a separate ingredient test.",
    sources: [
      fic("Annex I, points 7–9", "Sugars include mono- and disaccharides. Polyols count towards carbohydrate but are excluded from sugars."),
      ...nutrition("sugars-free", "The maximum is inclusive. Use total sugars on the appropriate basis."),
    ],
  },
  {
    id: "low-sugars", title: "Low sugars in solids and liquids",
    keywords: ["low sugar", "low in sugars", "low in sugar", "suikerarm", "suikerarme", "laag suikergehalte", "reduced sugars", "reduced sugar", "verlaagd gehalte aan suikers", "minder suiker"],
    summary: "For low sugars, the maximum is 5 g of sugars per 100 g for solids or 2.5 g per 100 ml for liquids. Identify the product form before selecting the limit.",
    caveat: "The threshold check covers low sugars only. Reduced sugars is comparative. Check a reduction of at least 30% against a similar food, energy no higher than the comparator, and the comparison rules in Article 9.",
    sources: nutrition("low sugars and reduced nutrient content", "State the difference for equal quantities. Compare a range in the same category whose composition would preclude that claim, including other brands.", [
      amendment("Annex, point 2", "The extra energy condition applies to reduced sugars. Article 9 of Regulation 1924/2006 governs the comparison."),
    ], true),
  },
  {
    id: "no-added-sugars", title: "No added sugars and ingredients used for sweetening",
    keywords: ["no added sugar", "no sugar added", "without added sugar", "without added sugars", "geen suiker toegevoegd", "geen suikers toegevoegd", "zonder toegevoegde suiker", "zonder toegevoegde suikers", "van nature aanwezige suikers"],
    summary: "Check for added mono- or disaccharides and any other food added for its sweetening properties. Either rules out the claim. Ask why an ingredient such as fruit concentrate was used.",
    caveat: "The nutrition table alone cannot establish the recipe or the purpose of an ingredient. Naturally occurring sugars trigger a separate labelling consideration.",
    sources: nutrition("with no added sugars", "For naturally present sugars the English text says “should” and the Dutch text uses “dient”. Check the accompanying statement “contains naturally occurring sugars” in the target language."),
  },
  {
    id: "fibre-claims", title: "Source of fibre and high fibre",
    keywords: ["source of fibre", "source of fiber", "high fibre", "high fiber", "high in fibre", "high in fiber", "bron van vezels", "vezelbron", "vezelrijk", "vezelrijke", "rijk aan vezels"],
    summary: "Source of fibre requires at least 3 g per 100 g or 1.5 g per 100 kcal. High fibre requires at least 6 g per 100 g or 3 g per 100 kcal. Either route suffices for the relevant threshold.",
    caveat: "Check that fibre and energy refer to the same quantity of prepared food. A value per 100 ml needs energy data or a reliable conversion to a mass basis.",
    sources: [fic("Article 31(1) and Annex XIV", "Use 2 kcal per gram of fibre for the energy calculation. Check that the values refer to the same food."), ...nutrition("source of fibre and high fibre", "The Dutch text confirms 100 kcal as the energy denominator despite a stray opening bracket in the English high-fibre entry.")],
  },
  {
    id: "protein-claims", title: "Source of protein and high protein",
    keywords: ["source of protein", "high protein", "high in protein", "protein rich", "bron van eiwitten", "bron van eiwit", "eiwitbron", "eiwitrijk", "eiwitrijke", "rijk aan eiwitten", "proteïnerijk"],
    summary: "Protein must supply at least 12% of the food’s energy for source of protein and at least 20% for high protein. For a kcal calculation, multiply protein grams by four, divide by total kcal and multiply by 100.",
    caveat: "Use the same food quantity for both values. A weight percentage alone cannot establish the energy share. Check unrounded data near a threshold.",
    sources: [
      fic("Article 31(1) and Annex XIV", "Use 4 kcal or 17 kJ per gram of protein, matching the unit used for total energy."),
      ...nutrition("source of protein and high protein", "Both thresholds measure the share of total energy supplied by protein."),
    ],
  },
  {
    id: "health-claims", title: "Nutrition claims and health claims",
    keywords: ["nutrition claim", "nutrition claims", "health claim", "health benefits", "voedingsclaim", "voedingsclaims", "gezondheidsclaim", "gezondheidsclaims", "gezondheidsvoordeel"],
    summary: "A nutrition claim describes a beneficial nutritional property. A health claim links a food, category or constituent to health. Check a nutrition claim against the Annex and a health claim against the applicable authorisation, wording and conditions of use.",
    caveat: "General references to health or well-being need an accompanying specific listed health claim. A nutrient threshold alone cannot establish that a health claim is authorised. This card does not check individual authorisations or transitional cases.",
    sources: [
      claims("Articles 1–2, 6, 8 and 10", "Classify the message conveyed by the commercial communication, including implied claims."),
      corrected("Articles 2(2)(4)–(5), 6, 8 and 10", "The republished text distinguishes the two types of claim and requires substantiation."),
      claimsReading("Articles 10, 12–14, 20 and 28", "Check accompanying information, prohibited types, the Union register and any applicable transitional provision."),
    ],
  },
  {
    id: "primary-ingredient-origin", title: "When a primary ingredient comes from a different place",
    keywords: ["primary ingredient", "primary ingredients", "ingredient origin", "origin labelling", "origin labeling", "primair ingrediënt", "primaire ingrediënt", "primaire ingrediënten", "herkomstvermelding", "oorsprongsvermelding", "herkomst ingrediënten"],
    summary: "When a food’s stated or implied origin differs from its primary ingredient’s origin, give the ingredient origin in a permitted form or state that it differs. A flag or picture can signal origin.",
    caveat: "Check ingredients above 50% and those consumers usually associate with the name and for which quantity is generally required. Check customary names, protected geographical indications and registered trade marks separately.",
    sources: [
      source("32018R0775", "original", "2018-05-29")("Articles 1–4", "The rules apply from 1 April 2020. Foods marketed or labelled before then may be marketed until stocks run out."),
      fic("Articles 2(2)(q), 13 and 26(3)", "Identify each primary ingredient. The name-association test may apply even where no ingredient exceeds half of the food."),
      source("32019R0802", "amendment", "2019-05-20")("Recitals 1–2 and Article 1", "This corrects the Greek version of the scope provisions only. The English and Dutch provisions remain unchanged."),
      source("02018R0775-20190609", "consolidated", "2019-06-09")("Articles 2–3", "Use the same field of vision and respect minimum type size. For an origin given in words, the ingredient statement also needs at least 75% of the origin indication’s x-height."),
    ],
  },
  {
    id: "food-traceability", title: "Tracing food through suppliers and business customers",
    keywords: ["traceability of food", "food traceability records", "one step back one step forward", "traceerbaarheid", "traceerbaarheid levensmiddelen", "traceerbaarheid voedsel", "levensmiddelen traceren", "voedseltracering"],
    summary: "Across production, processing and distribution, food businesses must be able to identify who supplied them and which other businesses they supplied. Their systems must make this information available to competent authorities on request.",
    caveat: "The downstream identification duty concerns business recipients. Article 18 gives no single retention period for every food. Check additional sector rules before specifying records or deadlines.",
    sources: [
      general("Article 18(1)–(3)", "The supplier side also covers substances intended or expected to be incorporated into food."),
      generalReading("Article 18(4)–(5)", "Check product identification or labelling, supporting documentation and any specific sector requirements."),
    ],
  },
  {
    id: "withdrawal-recall", title: "Food withdrawal, consumer recall and notification",
    keywords: ["food recall", "food recalls", "food withdrawal", "recall of food", "terugroepactie", "voedsel terugroepen", "terugroepen van levensmiddelen", "levensmiddelen terugroepen", "terughalen van levensmiddelen", "onveilige levensmiddelen"],
    summary: "Article 19(1) covers food the operator imported, produced, processed, manufactured or distributed. If the operator considers or has reason to believe it fails food safety requirements and it has left the initial operator’s immediate control, immediately initiate withdrawal and inform competent authorities.",
    caveat: "If the product may have reached consumers, inform them effectively and accurately of the reason. Recall supplied products if necessary when other measures cannot ensure a high level of health protection.",
    sources: [
      general("Articles 14 and 19(1)–(2)", "Check the safety criteria and the separate duties of retailers and distributors within their activities."),
      generalReading("Article 19(3)–(4)", "Immediate notification also applies where the operator considers or has reason to believe food it marketed may injure health. Check duties to report actions and cooperate."),
    ],
  },
  {
    id: "date-marking", title: "Best before and use by on prepacked food",
    keywords: ["best before", "best before date", "use by", "use by date", "date of minimum durability", "houdbaarheidsdatum", "minimale houdbaarheid", "ten minste houdbaar tot", "te gebruiken tot", "THT", "TGT", "THT datum", "TGT datum"],
    summary: "Best before marks how long properly stored food retains its specific properties. Use by replaces it for microbiologically highly perishable foods likely to pose an immediate health danger after a short time. Food is deemed unsafe after its use-by date.",
    caveat: "Annex X lists exceptions to minimum durability marking. For use by, include the required storage conditions and mark each individual prepacked portion. The dates do not settle the separate question of time after opening.",
    sources: [
      fic("Articles 2(2)(r), 9(1)(f), 24 and Annex X", "Article 24 refers to the food safety criteria in Article 14(2)–(5) of Regulation 178/2002."),
      general("Article 14(2)–(5)", "These paragraphs distinguish injury to health and unfitness for consumption."),
      ficReading("Annex X, points 1–2", "Use “best before” when the day is given and “best before end” otherwise. Check the required date precision for the durability period."),
    ],
  },
  {
    id: "nutrition-declaration", title: "What belongs in the nutrition declaration",
    keywords: ["nutritional declaration", "nutrition information", "nutritional information", "nutrition table", "nutrition label", "voedingswaardevermelding", "voedingswaardetabel", "voedingswaarde declaratie", "voedingswaardedeclaratie", "voedingsetiket"],
    summary: "For an ordinary prepacked food requiring the full declaration, give energy in kJ and kcal, then fat, saturates, carbohydrate, sugars, protein and salt in grams per 100 g or 100 ml. Use average values for the food as sold unless the preparation conditions apply.",
    caveat: "Check Annex V, including packages with a largest surface below 25 cm². Other EU rules can still require nutrition information. Food supplements and natural mineral waters have separate regimes.",
    sources: [
      fic("Articles 9(1)(l), 16, 29–35 and Annexes V and XV", "Check portion rules, units and presentation. Prepared values require sufficiently detailed preparation instructions."),
      claimsReading("Article 7", "A product claim can trigger compulsory nutrition information. Generic advertising is excepted. Check any extra declaration for the substance claimed."),
      ficReading("Articles 30–35 and 49", "Check Article 35 before adding symbols or graphics. Article 49 updates the claims regulation. A fibre claim requires the amount of fibre to be declared."),
    ],
  },
  {
    id: "ingredient-quantity", title: "When an ingredient percentage is required (QUID)",
    keywords: ["QUID", "KWID", "quantitative indication of ingredients", "ingredient percentage", "ingredient percentages", "kwantitatieve ingrediëntendeclaratie", "kwantitatieve vermelding", "percentage ingrediënten", "ingrediëntpercentage"],
    summary: "Check ingredients or categories named or usually associated with the food name, emphasised in words or images, or essential to characterise and distinguish the food. Normally declare the percentage at use in or beside the name, or with the ingredient in the list.",
    caveat: "Check exceptions for small quantities used for flavouring and ingredients with the prescribed drained net weight. Moisture loss, volatile ingredients and reconstitution can change the calculation.",
    sources: [
      fic("Article 22 and Annex VIII, points 1–3", "Check each trigger and exception. The ingredient name alone cannot settle every case."),
      ficReading("Annex VIII, point 4(a)–(d)", "After moisture loss, relate inputs to finished weight. If an indicated amount or the total indicated exceeds 100%, state the weight used per 100 g of finished product."),
    ],
  },
  {
    id: "no-added-salt", title: "No added sodium or salt and a corrected Dutch unit",
    keywords: ["no added sodium", "without added salt", "without added sodium", "geen zout toegevoegd", "zonder toegevoegd zout", "geen natrium toegevoegd", "zonder toegevoegd natrium", "geen natrium zout toegevoegd", "gecorrigeerd zout", "rectificatie zout", "rectificatie natrium", "no added salt correction"],
    summary: "Check both the recipe and the total sodium level. No sodium or salt may be added directly or through ingredients containing added sodium or salt. The maximum is 0.12 g sodium, equivalent to 0.30 g salt, per 100 g or 100 ml.",
    caveat: "The Dutch 2012 publication printed 100 mg as the mass denominator. The 2017 correction replaces this with 100 g. The claim is distinct from salt-free.",
    sources: [
      amendment("Annex, point 1", "This inserts the no-added-sodium or salt entry into the nutrition claims Annex. The English text uses 100 g."),
      { ...source("32012R1047R(02)", "corrigendum", "2017-05-17")("Annex, point 1, Dutch edition", "The Dutch correction changes the mass denominator and leaves the volume denominator at 100 ml."), language: "NL" },
      fic("Annex I, point 11", "Multiply sodium by 2.5 to obtain the salt equivalent in the same units."),
      claimsReading("Articles 5, 6, 8 and Annex, no added sodium/salt", "The Dutch reading text incorporates a correction published after the consolidation date."),
    ],
  },
];
