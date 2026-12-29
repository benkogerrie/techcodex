// Amending acts that are published in the Official Journal but not yet in the text
// that TechCodex shows. Read in the English Official Journal edition of 29 December 2026.
// Every answer on the law concerned carries them, so an old value never stands alone.
const url = celex => `https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:${celex}`;
const IN_FORCE = "2027-01-18"; // twentieth day after publication on 29 December 2026

export const ACTS = {
  "32026R2810": { act: "Regulation (EU) 2026/2810", oj: "OJ L, 2026/2810, 29.12.2026", documentDate: "2026-12-16", published: "2026-12-29", entryIntoForce: IN_FORCE,
    subject: "digitalisation and common specifications",
    application: "Article 8: in force on 18 January 2027. The provisions listed there apply from 13 July 2029.",
    transition: "Article 7: Member States shall not impede the making available on the market of products placed on the market in accordance with the amended Regulation before 13 July 2029." },
  "32026R2835": { act: "Regulation (EU) 2026/2835", oj: "OJ L, 2026/2835, 29.12.2026", documentDate: "2026-12-16", published: "2026-12-29", entryIntoForce: IN_FORCE,
    subject: "measures for small mid-cap enterprises and further simplification",
    application: "Article 8: in force on 18 January 2027, without a later date of application." },
  "32026R2773": { act: "Regulation (EU) 2026/2773", oj: "OJ L, 2026/2773, 29.12.2026", documentDate: "2026-12-16", published: "2026-12-29", entryIntoForce: IN_FORCE,
    subject: "the European Chemicals Agency",
    application: "Article 63: in force on 18 January 2027, applies from 19 January 2028. Article 29(6) and (8), Article 54(3) and Articles 55 and 56 apply from 1 January 2028." },
  "32026L2867": { act: "Directive (EU) 2026/2867", oj: "OJ L, 2026/2867, 29.12.2026", documentDate: "2026-12-16", published: "2026-12-29", entryIntoForce: IN_FORCE,
    subject: "digitalisation and common specifications",
    application: "Article 15: Member States transpose by 19 January 2029 and apply the measures from that date. They apply the digital provisions listed there from 19 July 2029.",
    transition: "Article 14: Member States shall not impede the making available on the market of products placed on the market in accordance with the amended Directive before 19 July 2029." },
};
const listed = (celex, documentDate, published, subject, extra = {}) => ACTS[celex] = { act: `Regulation (EU) ${celex.slice(1, 5)}/${celex.slice(6)}`,
  oj: `OJ L, ${celex.slice(1, 5)}/${celex.slice(6)}, ${published.split("-").reverse().map(Number).join(".")}`, documentDate, published, subject, ...extra };
listed("32026R2382", "2026-10-21", "2026-11-03", "defence readiness, exemptions for defence", { entryIntoForce: "2026-11-23",
  application: "In force since 23 November 2026, for REACH without a later date. TechCodex has not described its contents." });
listed("32026R2501", "2026-11-12", "2026-11-13", "lead in certain fishing tackle (corrected by OJ L, 2026/90986, 17.11.2026)", { entryIntoForce: "2026-12-03",
  application: "In force since 3 December 2026. The annex holds dates per product. The corrigendum moves fishing wires and drop-in sinkers to 3 June 2027. TechCodex has not described its contents." });
listed("32026R2530", "2026-11-16", "2026-11-17", "lead in gunshot", { entryIntoForce: "2026-12-07",
  application: "In force since 7 December 2026. Read the annex for dates per use. TechCodex has not described its contents." });
listed("32026R2593", "2026-11-25", "2026-11-26", "creosote and creosote-related substances", { entryIntoForce: "2026-12-16",
  application: "In force since 16 December 2026, applies from 16 December 2027. TechCodex has not described its contents." });
listed("32026R2754", "2026-12-16", "2026-12-17", "carcinogens, germ cell mutagens and reproductive toxicants", { entryIntoForce: "2027-01-06",
  application: "In force on 6 January 2027. Several points of its annex apply from 1 February 2027. TechCodex has not described its contents." });
const LATER = "2029-07-13", NATIONAL = "2029-01-19", NATIONAL_DIGITAL = "2029-07-19";
const c = (provision, appliesFrom, effect, point, text) => ({ provision, appliesFrom, effect, point, ...text });
const replaced = t => ({ replacement: t }), inserted = t => ({ insertion: t });
const authority = who => `${who} give a competent authority the information and documentation in digital format, on a reasoned request.`;

/** Per law: the module, the act, the amending article and every change, in the order of the act. */
export const PENDING = [
  { module: "eu-machinery-regulation-2023-1230", law: "Regulation (EU) 2023/1230", celex: "32026R2810", by: "Article 4", changes: [
    c("Article 3, point (22a)", LATER, "Adds a definition of ‘digital contact’.", "1", inserted("(22a) “digital contact” means any online communication channel that is up to date and accessible free of charge, such as an email address, through which an economic operator can be contacted without the need to register or to download or use additional applications specific to the economic operator;")),
    c("Article 10(2), (8) and (10)", LATER, "The EU declaration of conformity is drawn up in digital format. The product is accompanied by an internet address or machine-readable code that gives direct access to it. Information for authorities is digital.", "2", replaced(`Paragraph 2, second subparagraph: Where compliance of machinery or a related product with the essential health and safety requirements laid down in Annex III has been demonstrated by that conformity assessment procedure, manufacturers shall draw up the EU declaration of conformity, in digital format, in accordance with Article 21 and affix the CE marking in accordance with Article 24.
Paragraph 8, first subparagraph: Manufacturers shall ensure that the machinery or related product is accompanied by the internet address or machine-readable code at which or through which the EU declaration of conformity set out in Part A of Annex V can be accessed directly.
Paragraph 10, first sentence: Manufacturers shall, further to a reasoned request from a competent national authority, provide that authority with all the information and documentation, in digital format, necessary to demonstrate the conformity of the machinery or related products with this Regulation, in a language which can be easily understood by that authority.`)),
    c("Article 11(2), (8) and (10)", LATER, "The same for partly completed machinery: a digital EU declaration of incorporation, reachable through an internet address or machine-readable code.", "3", replaced(`Paragraph 2, second subparagraph: Where compliance of partly completed machinery with the relevant essential health and safety requirements set out in Annex III has been demonstrated in the technical documentation set out in Part B of Annex IV, manufacturers shall draw up the EU declaration of incorporation, in digital format, in accordance with Article 22.
Paragraph 8, first subparagraph: Manufacturers shall ensure that the partly completed machinery is accompanied by the internet address or machine-readable code at which or through which the EU declaration of incorporation set out in Part B of Annex V can be accessed directly.
Paragraph 10, first sentence: Manufacturers shall, further to a reasoned request from a competent national authority, provide that authority with all the information and documentation, in digital format, necessary to demonstrate the conformity of the partly completed machinery with this Regulation, in a language which can be easily understood by that authority.`)),
    c("Article 12(2), point (b)", LATER, authority("Authorised representatives"), "4", replaced("(b) further to a reasoned request from a competent national authority, provide that authority with all the information and documentation, in digital format, necessary to demonstrate the conformity of the product within the scope of this Regulation;")),
    c("Article 13(9)", LATER, authority("Importers of machinery and related products"), "5", replaced("First sentence: Importers shall, further to a reasoned request from a competent national authority, provide that authority with all the information and documentation, in digital format, necessary to demonstrate conformity of the machinery or related products with this Regulation in a language that can be easily understood by that authority.")),
    c("Article 14(8)", LATER, authority("Importers of partly completed machinery"), "6", replaced("First sentence: Importers shall, further to a reasoned request from a competent national authority, provide that authority with all the information and documentation, in digital format, necessary to demonstrate the conformity of the partly completed machinery with this Regulation in a language that can be easily understood by that authority.")),
    c("Article 15(2), point (b), and (6)", LATER, "Distributors verify that the internet address or machine-readable code of the EU declaration of conformity accompanies the product. Information for authorities is digital.", "7", replaced(`Paragraph 2, point (b): the machinery or related product is accompanied by the internet address or machine-readable code at which or through which the EU declaration of conformity referred to in Article 10(8) can be accessed directly;
Paragraph 6, first sentence: Distributors shall, further to a reasoned request from a competent national authority, provide that authority with all the information and documentation, in digital format, necessary to demonstrate the conformity of the machinery or related product with this Regulation in a language that can be easily understood by that authority.`)),
    c("Article 16(6)", LATER, authority("Distributors of partly completed machinery"), "8", replaced("First sentence: Distributors shall, further to a reasoned request from a competent national authority, provide that authority with all the information and documentation, in digital format, necessary to demonstrate the conformity of the partly completed machinery with this Regulation.")),
    c("Article 20(8)", "2027-01-20", "The European Parliament, too, can object to a common specification, with a detailed explanation. The amended text is in force on 18 January 2027. Article 20 itself applies from 20 January 2027.", "9", replaced("First sentence: Where a Member State or the European Parliament considers that a common specification, or parts thereof, does not entirely satisfy the essential health and safety requirements set out in Annex III which it covers, it shall inform the Commission thereof by submitting a detailed explanation.")),
    c("Article 21(5)", LATER, "Where other Union law requires a digital product passport, the declaration and any digital instructions go into that passport.", "10", inserted(`5. Where another piece of Union legislation applicable to machinery or related products requires that the economic operator include information that the product complies with the requirements set out in that piece of legislation in a digital product passport or requires that the economic operator upload the instructions and information in a digital product passport, the information set out in Part A of Annex V to be included in the EU declaration of conformity and the instructions for use and information referred to in Article 10(7), where provided in digital format, shall be provided in that digital product passport.
Where another piece of Union legislation applicable to machinery or related products requires that the economic operator upload the EU declaration of conformity or instructions and information in a digital product passport, the EU declaration of conformity required by this Article and the instructions for use and information referred to in Article 10(7), where provided in digital format, shall be provided in that digital product passport.`)),
    c("Article 22(5)", LATER, "The same for the declaration of incorporation and digital assembly instructions of partly completed machinery.", "11", inserted(`5. Where another piece of Union legislation applicable to partly completed machinery requires that the economic operator include the information that the product complies with the requirements set out in that piece of legislation in a digital product passport or requires that the economic operator upload the assembly instructions in a digital product passport, the information set out in Part B of Annex V to be included in the EU declaration of incorporation and the assembly instructions referred to in Article 11(7), where provided in digital format, shall be provided in that digital product passport.
Where another piece of Union legislation applicable to partly completed machinery requires that the economic operator upload the EU declaration of conformity or the assembly instructions in a digital product passport, the EU declaration of incorporation required by this Article and the assembly instructions referred to in Article 11(7), where provided in digital format, shall be provided in that digital product passport.`)),
    c("Article 25(6)", LATER, "Manufacturers give the notified body all information on the conformity assessment in digital format.", "12", inserted("6. Where the manufacturer provides the notified body carrying out the conformity assessment procedure with the information and documentation relating to conformity assessment procedures, all such information and documentation shall be in digital format.")),
    c("Annexes III, V, VII, IX and X", LATER, "The instructions hold the EU declaration of conformity, or the internet address or machine-readable code that gives direct access to it (Annex III, point 1.7.4.2). Digital contact added to those instructions, the marking of lifting chains, ropes and webbing (point 4.3.1), the declarations (Annex V) and applications to a notified body (Annexes VII, IX and X).", "13 and Annex IV"),
  ] },
  { module: "eu-battery-regulation-2023-1542", law: "Regulation (EU) 2023/1542", celex: "32026R2835", by: "Article 5", changes: [
    c("Article 47, first paragraph", IN_FORCE, "The turnover limit for battery due diligence rises from EUR 40 million to EUR 200 million. Chapter VII does not apply to operators below it, unless they are part of a group that reaches it.", "1", replaced("This Chapter does not apply to economic operators that had a net turnover of less than EUR 200 million in the financial year preceding the last financial year, and that are not part of a group, consisting of parent and subsidiary undertakings, whose net turnover on a consolidated basis equals or exceeds the limit of EUR 200 million in the financial year preceding the last financial year.")),
    c("Article 52(3) and (3a)", IN_FORCE, "The report on the due diligence policy is due by 18 August 2028, then at least every five years instead of every year, and without undue delay after a significant change. The due diligence obligations themselves start on 18 August 2027 (Article 48(1)). It may be part of the sustainability reporting under Directive 2013/34/EU.", "2"),
  ] },
  { module: "eu-battery-regulation-2023-1542", law: "Regulation (EU) 2023/1542", celex: "32026R2810", by: "Article 5", changes: [
    c("Article 3(1), point (23a)", LATER, "Adds a definition of ‘digital contact’.", "1"),
    c("Article 16(4)", IN_FORCE, "A Member State or the European Parliament can object to a common specification with a detailed explanation.", "2"),
    c("Article 17(4) and (5) and Article 18(2)", LATER, "Records for the conformity assessment, information for the notified body and the EU declaration of conformity are in electronic form.", "3 and 4"),
    c("Article 38(1)", LATER, "Instructions and safety information for stationary battery energy storage systems may be electronic. Safety information stays on paper where consumers may use the system. End-users can ask for paper up to 24 months after purchase, free of charge.", "5(a)"),
    c("Article 38(7) and (10)", LATER, "Manufacturers put a postal address and a digital contact on the battery and give information to authorities in electronic form.", "5(b) and (c)"),
    c("Articles 39, 40(3), 41(3) and (8) and 42(6)", LATER, "Suppliers, authorised representatives, importers and distributors give information in electronic form. Importers add a digital contact on the battery.", "6 to 9"),
    c("Annexes VIII, IX and XIII", LATER, "Amended in accordance with Annex V to the amending act. TechCodex has not described these changes.", "10 and Annex V"),
  ] },
  { module: "eu-espr-2024-1781", law: "Regulation (EU) 2024/1781", celex: "32026R2810", by: "Article 6", changes: [
    c("Article 79(1), point (a)(i)", IN_FORCE, "The date 31 December 2026 becomes 31 December 2028: the listed provisions of Directive 2009/125/EC keep applying two years longer for the listed products. The amending act is in force only on 18 January 2027, after the old date has passed. TechCodex found no rule in its Articles 6 to 8 for 1 to 17 January 2027. Recital 24 names regulatory continuity as the aim. This does not mean that all older ecodesign rules lapse: Article 79(1), point (b), is not amended and separately keeps other provisions of Directive 2009/125/EC for products under implementing measures adopted under Article 15 of that Directive, until those measures are repealed.", "8", replaced("the date ‘31 December 2026’ is replaced by the date ‘31 December 2028’")),
    c("Article 2, point (46a)", LATER, "Adds a definition of ‘digital contact’.", "1"),
    c("Articles 24(2), 27(10), 28(2), point (c), 29(8), 30(5) and 36(2)", LATER, "Information for authorities is in electronic form, within the periods stated there (30 days in Article 24(2), 15 days in the others).", "2 to 7"),
    c("Annex V, point 2", LATER, "The EU declaration of conformity states the postal address and digital contact of the manufacturer.", "9"),
  ] },
  { module: "eu-rohs-2011-65-ppwr-2025-40", law: "Directive 2011/65/EU (RoHS)", celex: "32026L2867", by: "Article 2", changes: [
    c("Article 3, point (10a)", NATIONAL_DIGITAL, "Adds a definition of ‘digital contact’.", "1(a)"),
    c("Article 3, point (14a), Article 7, point (e), and Article 16a", NATIONAL, "Common specifications can give a presumption of conformity where harmonised standards are missing. The last-resort power in Article 16a(3) ends on 19 January 2033.", "1(b), 2(b) and 7"),
    c("Article 7, points (c), (h) and (j), and Articles 8, 9 and 10", NATIONAL_DIGITAL, "The EU declaration of conformity and information for authorities are in electronic form. Manufacturers and importers state a postal address and a digital contact.", "2 to 5"),
    c("Article 13(4)", NATIONAL_DIGITAL, "Where other Union law requires a digital product passport, the declaration goes into that passport.", "6"),
    c("Annexes V and VI", NATIONAL, "Amended in accordance with Annex II to the amending act. Points 1 and 2(a) of that Annex apply from 19 July 2029. TechCodex has not described these changes.", "8 and Annex II"),
  ], unchanged: "Article 2 of the amending act does not change the restricted substances (Annex II) or the exemptions (Annexes III and IV)." },
  { module: "eu-reach-svhc-oel", law: "Regulation (EC) No 1907/2006 (REACH)", celex: "32026R2773", by: "Article 53", changes: [
    c("Article 75(2), Article 76, Article 77(1) and (3), points (b) and (c), Articles 78 to 90, Articles 92 to 110 and Article 118(1), (3) and (4)", "2028-01-19", "Deleted. The rules on the European Chemicals Agency move to Regulation (EU) 2026/2773. References are read with the correlation table in its Annex II.", "1 to 6"),
  ], unchanged: "Article 53 of this act does not change the Candidate List of substances of very high concern, Article 33 or the restrictions. Other published acts listed here do amend REACH, most of them Annex XVII (restrictions)." },
  ...[["32026R2754", "Annex XVII", "2027-01-06"], ["32026R2593", "Annex XVII", "2027-12-16"], ["32026R2530", "Annex XVII", "2026-12-07"], ["32026R2501", "Annex XVII, entry 63", "2026-12-03"], ["32026R2382", "Article 2(3)", "2026-11-23"]].map(([celex, provision, from]) =>
    ({ module: "eu-reach-svhc-oel", law: "Regulation (EC) No 1907/2006 (REACH)", celex, by: "see the act", changes: [c(provision, from, `Amended as regards ${ACTS[celex].subject}. Not described by TechCodex. ${ACTS[celex].application.replace(" TechCodex has not described its contents.", "")}`, "see the act")] })),
];

// The articles of these modules carry the new text themselves.
const ARTICLES = new Set(["eu-machinery-regulation-2023-1230"]);
export const NOTE = "Published amendments that are not in the text shown here. Check appliesFrom for the date in your question. From that date the text shown is no longer the full law. Effects are summaries by TechCodex. The amending act in the Official Journal prevails.";

/** For a module answer. Null where TechCodex knows of no pending act: that is no proof that none exists. */
export function pendingAmendments(slug) {
  const acts = PENDING.filter(p => p.module === slug).map(({ module, law, celex, by, changes, unchanged }) => {
    const { act, ...facts } = ACTS[celex];
    return { celex, act, law, amendingArticle: by, ...facts, official: url(celex),
      changes: changes.map(({ provision, appliesFrom, effect, replacement, insertion }) => ({ provision, appliesFrom, effect, ...(!ARTICLES.has(module) && (replacement ?? insertion) && { text: replacement ?? insertion }) })), ...(unchanged && { unchanged }) };
  });
  return acts.length ? { note: NOTE, acts } : null;
}

/** For one article, in the form that TechCodex already uses. */
export function articleAmendment(slug, number) {
  const found = PENDING.filter(p => p.module === slug).flatMap(p => p.changes.filter(x => x.provision.match(/^Article (\w+)/)?.[1] === String(number)).map(change => ({ p, change })));
  // The field holds one amendment. A second one must not vanish in silence.
  if (found.length > 1) throw new Error(`Several pending amendments for ${slug} article ${number}`);
  for (const { p, change } of found) {
    const { act, oj, entryIntoForce, transition } = ACTS[p.celex];
    return {
      amending_act_celex: p.celex, amending_act: act, amending_provision: p.by, point: change.point,
      status: `Published in the Official Journal (${oj}), not in the text of this article. Applies from ${change.appliesFrom}.`,
      amending_act_entry_into_force: entryIntoForce,
      amending_act_application: `Applies from ${change.appliesFrom}.${change.appliesFrom === LATER && transition ? ` ${transition}` : ""}`,
      effect: change.effect,
      ...(change.replacement && { replacement_text_verbatim: change.replacement }),
      ...(change.insertion && { inserted_text_verbatim: change.insertion }),
    };
  }
  return null;
}

/** Per monitored source: a short flag that travels with every answer built on it. */
const SOURCES = { machinery: "eu-machinery-regulation-2023-1230", battery: "eu-battery-regulation-2023-1542", espr: "eu-espr-2024-1781", "rohs-ppwr": "eu-rohs-2011-65-ppwr-2025-40", "reach-oel": "eu-reach-svhc-oel" };
export function pendingFlag(source) {
  const acts = PENDING.filter(p => p.module === SOURCES[source]);
  return acts.length ? { advice: "Published amendments are not in the text shown. Read pendingAmendments of the module, or the official act, before you rely on it.",
    acts: acts.map(p => ({ celex: p.celex, firstAppliesFrom: p.changes.map(x => x.appliesFrom).sort()[0] })), module: SOURCES[source] } : null;
}

/** Keep the amendment recorded with the article and add the new wording to it. */
export function withText(slug, number, recorded) {
  const read = articleAmendment(slug, number);
  if (!recorded || !read) return recorded ?? read;
  // Two different acts on one article do not fit in this field and must not merge.
  if (recorded.amending_act_celex !== read.amending_act_celex) throw new Error(`Two amending acts for ${slug} article ${number}`);
  const { replacement_text_verbatim, inserted_text_verbatim, effect } = read;
  return { ...recorded, effect: `${recorded.effect}. ${effect}`, ...(replacement_text_verbatim && { replacement_text_verbatim }), ...(inserted_text_verbatim && { inserted_text_verbatim }) };
}

export function pendingMarkdown(slug) {
  const p = pendingAmendments(slug);
  if (!p) return "";
  return ["", "## Published amendments not yet in this text", "", p.note, "", ...p.acts.flatMap(a => [
    `### ${a.act}, amending ${a.law}`, "", `${a.oj}. ${a.application}${a.transition ? ` ${a.transition}` : ""} [Official text](${a.official})`, "",
    "| Provision | Applies from | Effect |", "| --- | --- | --- |", ...a.changes.map(x => `| ${x.provision} | ${x.appliesFrom} | ${x.effect} |`), "", ...(a.unchanged ? [a.unchanged, ""] : [])])].join("\n");
}
