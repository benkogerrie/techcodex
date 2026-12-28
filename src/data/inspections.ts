import type { ModuleDoc, SectionDoc } from "../lib/types";

export const inspectionSlug = "workplace-inspections";
export const equipment = ["lift", "forklift", "air-receiver", "work-equipment"];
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
  summary: "Compare duties for passenger lifts, forklifts, compressor air receivers and general work equipment. " + caution,
  sections: rules.map(section)
};
