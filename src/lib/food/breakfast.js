// Article 6 is in the amending act. A consolidated product directive alone
// cannot establish the date test or the status of an individual batch.
export const cutover = "2026-06-14";
export const milestones = [
  ["2024-05-24", "Published in the Official Journal", "OJ L 2024/1438"],
  ["2024-06-13", "Directive entered into force", "Article 7"],
  ["2025-12-14", "Deadline to adopt and publish national measures", "Article 5(1)"],
  [cutover, "National measures apply, with a stock transition", "Articles 5–6"],
].map(([date, event, basis]) => ({ date, event, basis }));

const amending = (provision, note) => ({
  celex: "32024L1438", kind: "amendment", date: milestones[0].date, provision, note,
});
const stock = amending("Articles 5–7", "Check prior conformity, labelling or placing on the market before 14 June 2026 and remaining stock.");
function product(number, provision) {
  return [
    { celex: "32001L0" + number, kind: "original", date: number === 114 ? "2002-01-17" : "2002-01-12",
      provision: [112,114].includes(number) ? "Annex I before the 2024 additions" : provision, note: "Original product directive. Read with subsequent amendments." },
    stock,
    { celex: "02001L0" + number + "-20260614", kind: "consolidated", date: cutover,
      provision, note: "Reading text incorporating the changes. Check the amending act separately for existing stocks." },
  ];
}
export const breakfast = [
  {
    id: "honey", title: "Honey blends and countries of harvest",
    keywords: ["honey", "honing", "honingmengsel", "honingmengsels", "honingetiket", "2001/110", "honey origin", "herkomst honing", "honey labelling"],
    summary: "From 14 June 2026 the EU baseline for blends lists every country of harvest in the principal field of vision, largest share by weight first, with percentages. Below 30 g net, country names may use ISO alpha-2 codes.",
    caveat: "A country can allow percentages for only the top four origins in certain blends. All origins must still appear. The 5% tolerance per share uses the operator’s traceability records. Check old stock separately.",
    sources: [
      amending("Recital 5 and Article 1(1)(c), replacing Article 2(4)(a)", "The earlier EU/non-EU blend descriptions alone no longer meet the new baseline. A single origin still identifies the country of harvest. Recital 5 explains ties. The operative small-pack threshold is strictly below 30 g."),
      { celex: "02001L0110-20140623", kind: "consolidated", date: "2014-06-23", provision: "Article 2(4)(a)", note: "Earlier edition allowed collective indications for specified blends." },
      ...product(110, "Article 2(4)(a)"),
      { kind: "national", language: "NL", identifier: "Stb. 2025, 388", url: "https://zoek.officielebekendmakingen.nl/stb-2025-388.html",
        date: "2025-11-25", provision: "Article I, Warenwetbesluit honing Articles 5–7, explanatory note to Article 6 and Article VI",
        note: "The Netherlands uses the four-share option for more than four countries with over 50% combined in the largest four. The explanation rules out ties across fourth place." },
    ],
  },
  {
    id: "honey-correction", title: "Honey and the corrected pollen cross-reference",
    keywords: ["baker’s honey", "bakkershoning", "pollen", "filtered honey", "gefilterde honing", "honing rectificatie", "2026/90217", "honey correction"],
    summary: "The March 2026 correction fixes the reference in Annex II to the exception involving baker’s honey. Follow Annex I, point 3, fourth indent, instead of the deleted filtered-honey entry.",
    caveat: "This correction concerns the annexes. The origin rules and the stock transition have separate provisions.",
    sources: [
      { celex: "32024L1438R(01)", kind: "corrigendum", date: "2026-03-19", provision: "OJ L 2026/90217, Article 1(4)(a)", note: "Corrects the replacement instruction for Annex II, third paragraph." },
      amending("Article 1(4)", "Compare the originally published amendment with the correction."),
      ...product(110, "Annex I, point 3 and Annex II, third paragraph"),
    ],
  },
  {
    id: "fruit-juice", title: "Reduced-sugar fruit juice",
    keywords: ["fruit juice", "vruchtensap", "vruchtensappen", "vruchtensap met verlaagd suikergehalte", "reduced sugar juice", "2001/112", "fruitsap"],
    summary: "For the direct reduction route the threshold is at least 30% of naturally occurring sugars. Check the category, the authorised process and preservation of the other essential characteristics.",
    caveat: "Regulation 2026/2597 adds conditions on processing aids from 26 November 2026. A percentage alone cannot establish entitlement to the name. Check the category and alternative blending or water removal routes in points 6(b) and 7.",
    sources: [amending("Article 2(6) and Annex I, point 1(b)", "Adds three product definitions."), ...product(112, "Annex I, Part I, points 6 and 7 and Part II, point 3"),
      { celex:"32026R2597", kind:"amendment", date:"2026-11-23", provision:"Articles 1–2, amending Annex I, Part II, point 3",
        note:"Later than the June reading text. The additional processing-aid conditions concern the three reduced-sugar juice categories. The direct reduction threshold is unchanged." }],
  },
  {
    id: "jam", title: "Fruit content of jam and extra jam",
    keywords: ["jam", "extra jam", "vruchtenjam", "aardbeienjam", "marmalade", "fruitgehalte", "2001/113", "confituur"],
    summary: "For 1 kg of finished product the new general minima are 450 g of pulp or purée for jam and 500 g of unconcentrated pulp for extra jam. Passion fruit has separate minima of 80 g and 100 g respectively.",
    caveat: "Other fruit exceptions, proportional rules for mixtures, restrictions on mixing fruit and separate definitions of citrus marmalade matter. Check the full annex before classifying a recipe.",
    sources: [amending("Article 3(4) and Annex II, point 1(a)", "Replaces the jam and extra jam definitions."), ...product(113, "Annex I, Parts I and III")],
  },
  {
    id: "preserved-milk", title: "Lactose reduction in preserved milk",
    keywords: ["preserved milk", "evaporated milk", "dehydrated milk", "gedehydrateerde melk", "gecondenseerde melk", "melkpoeder", "2001/114", "lactose reduction", "lactoseverlaging"],
    summary: "For covered partly or wholly dehydrated preserved milk, the amended annex addresses lactose conversion. Resulting changes in composition must appear visibly, legibly and permanently on the pack.",
    caveat: "A Member State may restrict or prohibit these changes. Ordinary fresh milk and general lactose-free claims are outside this check.",
    sources: [amending("Article 4(2)(a)", "Adds a treatment and labelling condition."), ...product(114, "Annex I, point 3(d)")],
  },
];
