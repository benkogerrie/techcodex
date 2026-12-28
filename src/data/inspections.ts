import type { ModuleDoc, SectionDoc } from "../lib/types";

export const inspectionSlug = "workplace-inspections";
export const equipment = ["lift", "forklift", "air-receiver", "work-equipment", "crane", "electrical", "fire-protection", "mewp", "fall-protection"];
export const countries = ["NL", "DE"];
const arbo = "https://www.arboportaal.nl/onderwerpen/veiligheid-op-het-werk/arbeidsmiddelen/keuring-van-arbeidsmiddelen";
const germanLaw = "https://www.gesetze-im-internet.de/betrsichv_2015/";
const annex = germanLaw + "anhang_2.html";
const general = germanLaw + "__14.html";

type Rule = {
  country: string;
  equipment: string;
  title: string;
  applies: string;
  timing: string;
  inspector: string;
  check: string;
  citation: string;
  url: string;
  additional?: {name: string; url: string};
};

const rules: Rule[] = [
  {
    "country": "NL",
    "equipment": "crane",
    "title": "Cranes · Hijskranen",
    "applies": "Check rated load and load moment separately. The owner arranges inspections and keeps maintenance evidence.",
    "timing": "At 2 tonnes rated load or more, inspect annually. For designated mobile and tower cranes with a load moment of at least 10 tonne-metres, also arrange reinspection every 2 years. Assess general work equipment duties even below these thresholds.",
    "inspector": "A competent person or institution for the annual check and a designated NL-CBI for the two-year reinspection.",
    "check": "Verify crane type, rated capacity, load chart, exemptions, date of first use and both inspection records.",
    "citation": "Warenwetbesluit machines art. 6d · Nederlandse Arbeidsinspectie",
    "url": "https://www.nlarbeidsinspectie.nl/onderwerpen/warenwet/hijskranen",
    "additional": {
      "name": "General duties",
      "url": "https://www.arboportaal.nl/onderwerpen/veiligheid-op-het-werk/arbeidsmiddelen/keuring-van-arbeidsmiddelen"
    }
  },
  {
    "country": "DE",
    "equipment": "crane",
    "title": "Cranes · Krane",
    "applies": "Selected Annex 3 section 1 table 1 cranes. Match the precise design and drive to the statutory table before applying these intervals.",
    "timing": "Inspect bridge, gantry and standard tower cranes at least annually. The specific mobile tower crane variant described in table 1 requires at least six-monthly checks. Both tower types also need expert inspections at least every 4 operating years, in years 14 and 16 and annually thereafter.",
    "inspector": "A zur Prüfung befähigte Person conducts recurring basic checks. A Prüfsachverständiger conducts the additional tower inspections and inspects changes subject to inspection.",
    "check": "Check commissioning duties per table, years of operation and exceptional events. Keep records for the entire operating life.",
    "citation": "BetrSichV Anhang 3 Abschnitt 1 Nr. 3, Tabelle 1",
    "url": "https://www.gesetze-im-internet.de/betrsichv_2015/anhang_3.html",
    "additional": {
      "name": "BetrSichV § 14",
      "url": "https://www.gesetze-im-internet.de/betrsichv_2015/__14.html"
    }
  },
  {
    "country": "NL",
    "equipment": "electrical",
    "title": "Electrical installations · Elektrische installaties",
    "applies": "Workplace electrical installations and protective provisions. Assess electrical work equipment separately under Article 7.4a.",
    "timing": "Check protective measures regularly and remedy safety defects promptly. Determine the interval from risk, environment and use. For equipment whose safety depends on installation, inspect before use and after reassembly.",
    "inspector": "Assign appropriately competent electrical personnel. For Article 7.4a inspections use a competent person or institution.",
    "check": "Review the RI&E, protective devices, drawings, modifications and any separate insurer or sector requirements. Articles 3.2 and 3.4 give no single calendar interval.",
    "citation": "Arbeidsomstandighedenbesluit arts. 3.2, 3.4 and 3.5",
    "url": "https://www.arboportaal.nl/externe-bronnen/wetgeving/arbobesluit-artikel-3.4",
    "additional": {
      "name": "Arboportaal · Article 7.4a",
      "url": "https://www.arboportaal.nl/onderwerpen/veiligheid-op-het-werk/arbeidsmiddelen/keuring-van-arbeidsmiddelen"
    }
  },
  {
    "country": "DE",
    "equipment": "electrical",
    "title": "Electrical installations · Elektrische Anlagen",
    "applies": "Electrical installations and equipment within DGUV Vorschrift 3. Check which accident insurance rules govern the workplace.",
    "timing": "Inspect before commissioning and before reuse following modification or repair. Manufacturer or installer confirmation under § 5(4) can cover the initial check. Set recurring intervals to detect foreseeable faults in time.",
    "inspector": "An Elektrofachkraft or staff under their direction and supervision for initial and post-work checks. Apply task-specific qualifications and BetrSichV where applicable for repeat tests.",
    "check": "Identify fixed and portable equipment, environmental exposure, fault history and the applicable electrical rules.",
    "citation": "DGUV Vorschrift 3 § 5",
    "url": "https://publikationen.dguv.de/widgets/pdf/download/article/1052#page=6",
    "additional": {
      "name": "BetrSichV § 14",
      "url": "https://www.gesetze-im-internet.de/betrsichv_2015/__14.html"
    }
  },
  {
    "country": "NL",
    "equipment": "fire-protection",
    "title": "Fire protection · Brandbeveiliging",
    "applies": "Identify which systems the Bbl requires, including equivalent measures. Article 6.35 excludes extinguishers installed solely for occupational safety.",
    "timing": "Required fire detection and evacuation alarm certificates last 3 years from issue, or 1 year with mandatory forwarding to the fire brigade. Required automatic extinguishing and smoke control certificates last 1 year. Test mandatory dry risers and pump installations on delivery and every 5 years. Service and function-check required portable or wheeled extinguishers and hose reels at least every 2 years.",
    "inspector": "Use the relevant CCV inspection scheme for mandatory certificates. Arrange competent maintenance separately and follow NEN 1594 for the dry riser test.",
    "check": "Confirm building use, required systems, forwarding obligation, certificate issue dates and service records. Maintain alarms throughout certificate validity.",
    "citation": "Besluit bouwwerken leefomgeving arts. 6.32–6.36 · IPLO",
    "url": "https://iplo.nl/regelgeving/regels-voor-activiteiten/gebruiken-bouwwerk/rijksregels/brandveiligheidsinstallaties/"
  },
  {
    "country": "DE",
    "equipment": "fire-protection",
    "title": "Fire protection · Brandschutz",
    "applies": "Workplace fire alarms and extinguishing equipment under ArbStättV. The specific service interval below concerns fire extinguishers.",
    "timing": "Maintain safety systems and check their function regularly. ASR A2.2 specifies extinguisher maintenance every 2 years. Observe shorter manufacturer intervals. Employers may use longer ones expressly permitted by the manufacturer.",
    "inspector": "A Fachkundiger for extinguisher servicing. Establish separate qualifications for pressure tests and installed systems.",
    "check": "Check manufacturer instructions, local conditions, state building rules and pressure equipment duties. Record servicing and replace or repair defective equipment promptly.",
    "citation": "ArbStättV § 4(3)",
    "url": "https://www.gesetze-im-internet.de/arbst_ttv_2004/__4.html",
    "additional": {
      "name": "ASR A2.2 § 7.4.2 · DGUV Information 205-001 § 8.9.1",
      "url": "https://publikationen.dguv.de/widgets/pdf/download/article/324#page=53"
    }
  },
  {
    "country": "NL",
    "equipment": "mewp",
    "title": "Mobile elevating work platforms · Hoogwerkers",
    "applies": "Purpose-built mobile elevating work platforms exposed to deterioration. Assess suspended work baskets and construction hoists under their own rules.",
    "timing": "Determine repeat inspections from wear, operating conditions and risk. Arboportaal gives annual inspection as guidance. Inspect safety-critical installation before use after assembly and reassess after exceptional events that could compromise safety.",
    "inspector": "A person or institution competent for the platform type, hydraulics, stability and safety devices.",
    "check": "Check the RI&E, manufacturer limits, overloads, damage, repairs and inspection evidence at the workplace.",
    "citation": "Arbeidsomstandighedenbesluit art. 7.4a · Arboportaal",
    "url": "https://www.arboportaal.nl/onderwerpen/veiligheid-op-het-werk/arbeidsmiddelen/keuring-van-arbeidsmiddelen"
  },
  {
    "country": "DE",
    "equipment": "mewp",
    "title": "Mobile elevating work platforms · Hubarbeitsbühnen",
    "applies": "Mobile work platforms within the scope of the lifting platform inspection guidance.",
    "timing": "Set recurring inspections by risk under § 14. DGUV guidance gives a maximum of 1 year between checks after first commissioning. Shorten as needed. Check again after safety-relevant extraordinary events and changes subject to inspection before reuse.",
    "inspector": "A zur Prüfung befähigte Person competent in the specific platform. Review additional requirements after modifications.",
    "check": "Verify assembly conditions, rated load, emergency lowering, safety devices, operating history and previous findings.",
    "citation": "BetrSichV § 14",
    "url": "https://www.gesetze-im-internet.de/betrsichv_2015/__14.html",
    "additional": {
      "name": "DGUV Grundsatz 308-002 · Prüfung von Hebebühnen",
      "url": "https://publikationen.dguv.de/widgets/pdf/download/article/64"
    }
  },
  {
    "country": "NL",
    "equipment": "fall-protection",
    "title": "Personal fall protection · Valbeveiliging",
    "applies": "Personal harnesses, lanyards and connectors used where collective protection is insufficient. Verify permanent anchors separately.",
    "timing": "Use, store, maintain and inspect each component according to its instructions. Determine the periodic interval from the manual and use conditions. After a fall, isolate affected equipment until its suitability is established.",
    "inspector": "Train users for pre-use checks. Follow the competence and authorisation requirements in the product instructions for periodic examinations.",
    "check": "Check component IDs, service life, damage, fall history and the inspection log. Obtain the specific instructions before assigning a due date.",
    "citation": "Arbeidsomstandighedenbesluit art. 8.3 · Arboportaal",
    "url": "https://www.arboportaal.nl/onderwerpen/persoonlijke-beschermingsmiddelen/gebruik-van-persoonlijke-beschermingsmiddelen",
    "additional": {
      "name": "Arboportaal · Valbeveiliging",
      "url": "https://www.arboportaal.nl/onderwerpen/persoonlijke-beschermingsmiddelen/verschillende-soorten-persoonlijke-beschermingsmiddelen/valbeveiliging"
    }
  },
  {
    "country": "DE",
    "equipment": "fall-protection",
    "title": "Personal fall protection · PSA gegen Absturz",
    "applies": "Personal fall arrest PPE covered by DGUV Regel 112-198. Check fixed systems and their special provisions separately.",
    "timing": "Check before use. DGUV Regel 112-198 calls for expert examination as needed and at least every 12 months. Follow shorter product intervals. Remove damaged or fall-loaded equipment from use pending assessment.",
    "inspector": "Users perform pre-use checks. A sachkundige Person with relevant equipment knowledge conducts the periodic examination.",
    "check": "Verify product identification, user changes, use conditions, manufacturer limits, fall loading and examination records.",
    "citation": "PSA-BV § 2(4)",
    "url": "https://www.gesetze-im-internet.de/psa-bv/__2.html",
    "additional": {
      "name": "DGUV Regel 112-198",
      "url": "https://publikationen.dguv.de/widgets/pdf/download/article/1013"
    }
  },
  {
    country: "NL", equipment: "lift", title: "Passenger lifts · Personenliften",
    applies: "Permanent passenger lifts covered by the Dutch lift decree. Check the exclusions in Article 1(2), especially slow platforms and construction hoists.",
    timing: "First in-service inspection within 12 months of first use, then at most 18 months apart. For a covered lift used during building construction, inspect before first use and at most every 3 months. Inspect before reuse after repair or modification under Article 18(3).",
    inspector: "An NL-conformiteitsbeoordelingsinstantie (NL-CBI) designated for lift inspections in service.",
    check: "Confirm the lift type, construction phase, first use, inspection mark, repair history and any shorter deadline.",
    citation: "Warenwetbesluit liften 2016, arts. 1 and 18", url: "https://zoek.officielebekendmakingen.nl/stb-2016-81.html"
  },
  {
    country: "DE", equipment: "lift", title: "Passenger lifts · Aufzugsanlagen",
    applies: "Lifts within BetrSichV Annex 2, section 2 no. 2. Include commercial operators where § 2(3) applies.",
    timing: "Inspect before commissioning and after changes subject to inspection. Set the main inspection interval by risk and maintenance needs, at most 2 years. An intermediate inspection falls halfway between main inspections.",
    inspector: "Zugelassene Überwachungsstelle (ZÜS) authorised for lifts, including the intermediate inspection.",
    check: "Confirm the installation category, commissioning record, actual main interval and any shortening required by the ZÜS.",
    citation: "BetrSichV, Anhang 2 Abschnitt 2 Nr. 2–4", url: annex,
    additional: {name: "BetrSichV § 2", url: germanLaw + "__2.html"}
  },
  {
    country: "NL", equipment: "forklift", title: "Forklift trucks · Heftrucks",
    applies: "Ordinary workplace forklifts exposed to wear or deterioration that may create danger. Check special rules if converted for other lifting operations.",
    timing: "Inspect as often as needed for safety. Arboportaal gives annual inspection as guidance. Art. 7.4a sets a risk-based interval. Severe use may require shorter intervals.",
    inspector: "A person or institution competent for the truck and its attachments. Document competence, including for internal inspectors.",
    check: "Review the RI&E, duty cycle, load, attachments, damage and manufacturer instructions. Keep written inspection evidence at the workplace.",
    citation: "Arbeidsomstandighedenbesluit art. 7.4a · Arboportaal guidance", url: arbo
  },
  {
    country: "DE", equipment: "forklift", title: "Forklift trucks · Flurförderzeuge",
    applies: "Industrial trucks in workplaces covered by DGUV Vorschrift 68. Verify the applicable accident insurance institution and version, including Vorschrift 69 for relevant public employers.",
    timing: "Where § 37 applies, inspect the truck, attachments and required narrow-aisle safety systems at least annually. Narrow-aisle safeguards also require a daily function check unless failure is clearly signalled automatically. Shorten intervals where risk requires.",
    inspector: "Sachkundiger under § 37. Also satisfy the BetrSichV requirements for a zur Prüfung befähigte Person where § 14 applies.",
    check: "Identify the insurer, truck class, attachments, narrow-aisle operation and risk assessment. Keep the inspection record.",
    citation: "DGUV Vorschrift 68 §§ 37–39", url: "https://publikationen.dguv.de/widgets/pdf/download/article/1123#page=26",
    additional: {name: "BetrSichV § 14", url: general}
  },
  {
    country: "NL", equipment: "air-receiver", title: "Compressor air receivers · Persluchtvaten",
    applies: "Classify the receiver separately from the compressor. Check designation and exclusions under Articles 2–3, including the separate regime for simple pressure vessels.",
    timing: "For designated vessels check commissioning and reinspection duties. For qualifying PED Annex II tables 1–4 vessels the standard period is 4 years under Article 5(1)(b). A 6-year follow-up requires the conditions in (e). Use the inspection declaration and Articles 6–10 for actual timing.",
    inspector: "Designated NL-CBI or eligible NL-keuringsdienst van gebruikers within its authority.",
    check: "Obtain nameplate PS, volume, medium, temperature, conformity declaration, category, installation and previous declaration before applying an interval.",
    citation: "Warenwetbesluit drukapparatuur 2016 arts. 21–22 · Warenwetregeling drukapparatuur 2016 arts. 2–10",
    url: "https://zoek.officielebekendmakingen.nl/stcrt-2016-37419.html",
    additional: {name: "Nederlandse Arbeidsinspectie · Drukapparatuur", url: "https://www.nlarbeidsinspectie.nl/onderwerpen/warenwet/drukapparatuur"}
  },
  {
    country: "DE", equipment: "air-receiver", title: "Compressor air receivers · Druckluftbehälter",
    applies: "Classify the pressure installation and each vessel under Annex 2 section 4. Check the scope in no. 2, allocation tables in no. 6 and special cases in no. 7.",
    timing: "Check commissioning and changes under no. 4. Determine separate recurring installation, external, internal and strength inspection duties under nos. 5–7. The applicable maxima depend on classification and test type.",
    inspector: "ZÜS or zur Prüfung befähigte Person with pressure-specific qualifications, as allocated separately for each inspection.",
    check: "Collect PS, operating pressure, volume, fluid group, vessel type, operating conditions, prior test reports and the risk assessment. Resolve the table row before scheduling.",
    citation: "BetrSichV, Anhang 2 Abschnitt 4 Nr. 2–7", url: annex
  },
  {
    country: "NL", equipment: "work-equipment", title: "General work equipment · Arbeidsmiddelen",
    applies: "Employer-provided equipment where safety depends on installation or deterioration can cause danger. Check equipment-specific decrees first.",
    timing: "For installation-dependent safety inspect before first use and after reassembly or relocation. For deterioration use risk-based repeat inspections. Reassess after exceptional events affecting safety.",
    inspector: "A competent person or institution for the specific equipment and test.",
    check: "Assess setup, exposure, wear, incidents and RI&E. Keep written evidence at the workplace.",
    citation: "Arbeidsomstandighedenbesluit art. 7.4a · Arboportaal guidance", url: arbo
  },
  {
    country: "DE", equipment: "work-equipment", title: "General work equipment · Arbeitsmittel",
    applies: "Employer-provided equipment with installation-dependent safety or harmful influences creating hazards. Check special regimes under §§ 15–16 and the annexes first.",
    timing: "Inspect installation-dependent equipment before first use and after assembly. Set repeat intervals under § 3(6) where deterioration poses risks. Inspect after changes requiring inspection or safety-relevant exceptional events before reuse.",
    inspector: "Zur Prüfung befähigte Person with relevant training, experience and recent professional activity.",
    check: "Review the risk assessment, installation, damage history and inspection record under § 14(7).",
    citation: "BetrSichV § 14", url: general,
    additional: {name: "BetrSichV § 3(6)", url: germanLaw + "__3.html"}
  }
];

const caution = "Screening guide for selected workplace duties. Verify current law and site conditions before setting dates. Check statutory designation separately from accreditation.";
function section(rule: Rule): SectionDoc {
  const slug = rule.country.toLowerCase() + "-" + rule.equipment;
  const source = { name: rule.citation, url: rule.url };
  return {
    id: slug, slug, title: rule.country + " · " + rule.title, summary: rule.applies,
    source, citations: [rule.citation], dataset: {...rule, caution},
    blocks: [
      {type: "h2", text: "When to inspect"}, {type: "p", text: rule.timing},
      {type: "h2", text: "Who can inspect"}, {type: "p", text: rule.inspector},
      {type: "h2", text: "What to verify"}, {type: "p", text: rule.check},
      {type: "meta", fields: [
        {label: "Source", value: source.name, href: source.url},
        ...(rule.additional ? [{label: "Further reading", value: rule.additional.name, href: rule.additional.url}] : []),
        {label: "Accreditation", value: "Search scopes", href: "https://techcodex.org/accreditations"}
      ]},
      {type: "note", text: caution}
    ]
  };
}

export const inspections: ModuleDoc = {
  id: inspectionSlug, slug: inspectionSlug, status: "live", version: "2026-12-28",
  title: "Workplace inspections in the Netherlands and Germany", shortTitle: "Workplace inspections",
  officialCitation: "EU framework: Directive 2009/104/EC, Article 5. See each section for the applicable national source.",
  officialSource: {
    name: "Directive 2009/104/EC, Article 5",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32009L0104",
    celex: "32009L0104"
  },
  effectiveDate: null, publishedDate: "2026-12-28",
  lastVerified: "2026-12-28",
  summary: "Compare duties for cranes, electrical installations, fire protection, mobile elevating work platforms, fall protection, passenger lifts, forklifts, compressor air receivers and general work equipment. " + caution,
  sections: rules.map(section)
};
