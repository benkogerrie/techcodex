// Checked against EN and NL Publications Office texts. A consolidation date
// identifies a reading edition. Later corrections can appear under that date.
const fic = (provision, note) => ({
  celex: "32011R1169", kind: "original", date: "2011-11-22", provision, note,
});
const reading = (provision, note) => ({
  celex: "02011R1169-20250401", kind: "consolidated", date: "2025-04-01", provision, note,
});

export const references = [
  {
    id: "allergen-declaration", title: "Declaring allergens on prepacked food",
    keywords: ["food information", "voedselinformatie", "food allergens", "levensmiddelen allergenen", "allergens", "allergen", "allergenen", "allergenenvermelding", "ingrediëntenlijst"],
    summary: "Check ingredients and processing aids, including derivatives, that remain in the food even in altered form. Identify and emphasise the relevant Annex II name in the ingredients list. If there is no list, use “contains” followed by the name.",
    caveat: "Check the specific exclusions in Annex II. A separate indication is unnecessary where the food’s name already clearly identifies the substance. Unintended traces raise a separate question.",
    sources: [
      fic("Articles 9(1)(c), 21(1), 36(3)(a) and Annex II", "Where multiple ingredients or aids derive from one listed source, make the link clear for each."),
      reading("Article 21 and Annex II", "Check the applicable version of the list. The mustard entry changed in 2025."),
    ],
  },
  {
    id: "mustard-exception", title: "Mustard and the narrow exception for behenic acid",
    keywords: ["mustard", "mosterd", "mosterdzaad", "behenic acid", "beheenzuur", "emulsifiers", "emulgatoren", "E 470a", "E470a", "E 471", "E471", "E 477", "E477", "2024/2512"],
    summary: "From 1 April 2025 the exception covers mustard-seed behenic acid of at least 85% purity, obtained after two distillation steps and used to make E 470a, E 471 or E 477. Mustard otherwise remains listed.",
    caveat: "An E number alone cannot establish the acid’s source, purity or processing history. Check the supplier’s evidence and any other mustard ingredients.",
    sources: [
      fic("Annex II, point 10", "The 2011 text listed mustard and its products without this exception."),
      { celex: "32024R2512", kind: "amendment", date: "2024-09-25", provision: "Articles 1–3",
        note: "The amendment applies from 1 April 2025. Article 2 allows nonconforming foods lawfully placed on the market or labelled before then to be sold until those stocks run out." },
      reading("Annex II, point 10", "The consolidated entry shows the exception. Check Article 2 of the amending act separately for existing stocks."),
    ],
  },
  {
    id: "distance-selling", title: "Food sold online and information due before purchase",
    keywords: ["online food", "food online", "online levensmiddelen", "distance selling", "online labelling", "online verkoop", "verkoop op afstand", "webshop", "voorverpakt", "non-prepacked", "niet-voorverpakt", "best before", "use by", "houdbaarheidsdatum"],
    summary: "For prepacked food sold at a distance, provide mandatory food information before purchase, except the best-before or use-by date. All mandatory particulars must be available at delivery. The date exception does not cover allergens.",
    caveat: "For loose food, food packed on request at the point of sale or prepacked for direct sale, check Article 44 and national rules. Article 14(3) excludes vending machines and automated shops from the pre-purchase rule.",
    sources: [
      fic("Articles 9(1)(c) and (f), 14(1)–(3)", "Use the sales material or another clearly identified, suitable method free of extra charge."),
      reading("Articles 14(2) and 44(1)–(2)", "For non-prepacked distance sales apply the timing rules to the required particulars. Allergen information is mandatory. National rules can add details or specify the format."),
    ],
  },
  {
    id: "after-opening", title: "Storage and time for consumption after opening",
    keywords: ["food after opening", "after opening", "na het openen", "na opening", "na openen", "consumptietermijn", "uiterste consumptiedatum", "bewaarvoorschriften", "storage conditions", "houdbaar na openen", "2026/90602"],
    summary: "Where appropriate, indicate storage conditions and/or how long the food may be consumed after opening. The July 2026 Dutch correction replaces “uiterste consumptiedatum” with “consumptietermijn” in Article 25(2).",
    caveat: "The after-opening period is distinct from the date under Article 24. Article 25(2) supplies no universal number of days.",
    sources: [
      fic("Articles 24 and 25(2)", "Compare the English wording about a time limit with the original Dutch wording about a use-by date."),
      { celex: "32011R1169R(26)", kind: "corrigendum", language: "NL", date: "2026-07-21",
        provision: "OJ L 2026/90602, Article 25(2)", note: "Dutch language correction. The reference line prints 2021, but the original regulation was published in OJ L 304 on 22 November 2011." },
      reading("Article 25(2), NL marker C8", "The Dutch reading text dated 1 April 2025 already incorporates the July 2026 correction. Use the Official Journal to establish publication chronology."),
    ],
  },
  {
    id: "caffeine-drinks", title: "High-caffeine drinks and the coffee or tea exception",
    keywords: ["caffeine", "cafeïne", "cafeine", "cafeïnegehalte", "energiedrank", "energy drink", "coffee", "koffie", "tea", "thee", "150 mg/l", "2026/90353"],
    summary: "For ready-to-drink beverages, Annex III point 4.1 applies above 150 mg/l of caffeine from all sources combined. The exception requires a coffee or tea base, including extracts, and the term coffee or tea in the name.",
    caveat: "For reconstituted products, compare the English “dried” with the Dutch “gehydrateerde” in the official texts. Flag this wording for review before classifying a powder.",
    sources: [
      fic("Article 10(1) and Annex III, point 4.1", "Where required, show the prescribed warning together with the beverage name in the same field of vision. Follow the warning with the amount in brackets in mg per 100 ml."),
      { celex: "32011R1169R(25)", kind: "corrigendum", language: "NL", date: "2026-05-04",
        provision: "OJ L 2026/90353, Annex III, point 4.1", note: "The Dutch correction clarifies the coffee and tea exception in the left column. The threshold remains strictly above 150 mg/l." },
      reading("Annex III, points 4.1–4.2, NL marker C7", "Point 4.1 covers drinks. Point 4.2 concerns other foods with caffeine added for a physiological purpose."),
    ],
  },
  {
    id: "formed-meat-fish", title: "Formed meat and fish in multilingual labelling",
    keywords: ["formed meat", "formed fish", "samengesteld uit stukjes", "samengesteld vlees", "samengestelde vis", "carne ricomposta", "pesce ricomposto"],
    summary: "Check whether a meat product, meat preparation or fishery product made from joined pieces could look like a single piece. Annex VI gives specific wording by language. The original English publication lists superseded Spanish, Slovak and Italian indications.",
    caveat: "Check the prescribed expression in the intended language. A translation of the original 2011 English table can miss later corrections.",
    sources: [
      fic("Annex VI, Part A, point 7", "Check the product category, how the pieces are joined and how the product appears."),
      { celex: "32011R1169R(12)", kind: "corrigendum", date: "2016-09-30", provision: "OJ L 266, p. 7, Annex VI, Part A, point 7",
        note: "Corrects the Spanish and Slovak entries. The Spanish terms are “elaborado a partir de piezas de carne” and “elaborado a partir de piezas de pescado”." },
      { celex: "32011R1169R(20)", kind: "corrigendum", date: "2023-06-01", provision: "OJ L 142, p. 41, Annex VI, Part A, point 7",
        note: "The Italian entries now read “costituito da parti di carne” and “costituito da parti di pesce”." },
      reading("Annex VI, Part A, point 7", "The two corrections are marked C2 and C3 in English and C4 and C6 in Dutch. Compare by provision and publication date."),
    ],
  },
  {
    id: "gluten-claims", title: "Gluten-free and very low gluten statements",
    keywords: ["gluten", "gluten-free", "gluten free", "glutenvrij", "glutenvrije", "very low gluten", "zeer laag glutengehalte", "haver", "oats", "828/2014", "1155/2013"],
    summary: "For food as sold to the final consumer, “gluten-free” has a ceiling of 20 mg/kg. “Very low gluten” has a ceiling of 100 mg/kg and requires a qualifying ingredient from wheat, rye, barley, oats or their crosses specially processed to reduce gluten.",
    caveat: "For either statement, oats have their own 20 mg/kg ceiling and must be specially handled to prevent contamination by wheat, rye, barley or their crosses. Article 4 prohibits these statements for infant and follow-on formula.",
    sources: [
      { celex: "32013R1155", kind: "amendment", date: "2013-11-16", provision: "Article 1",
        note: "Adds Article 36(3)(d) to Regulation 1169/2011 as the basis for EU implementing rules on gluten information." },
      { celex: "32014R0828", kind: "original", date: "2014-07-31", provision: "Articles 3–5 and Annex, Parts A and B",
        note: "Implementing Regulation 828/2014 contains the conditions for the two statements. It applies from 20 July 2016." },
      reading("Article 36(3)(d) and Annex II, point 1", "Check cereal allergen declarations separately from the conditions for a voluntary gluten statement."),
    ],
  },
];
