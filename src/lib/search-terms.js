// Words that people use and the words of the legal texts.
//
// EQUAL: the same meaning, such as a translation or an abbreviation. "|" separates
// alternatives. A result with every word of one alternative contains the word.
// RELATED: the usual legal term, but not the same meaning. It helps the order only and
// never counts as a word found. "+" joins words that must occur together in a record.
// Leave out a word that has its own legal meaning in one of the laws, such as producer
// (extended producer responsibility) or user (Data Act).
export const EQUAL = {
  ban: "prohibition|prohibited", banned: "prohibited|prohibition", forbidden: "prohibited", prohibition: "prohibited", prohibited: "prohibition",
  exempt: "exemption", exemption: "exempt", dpp: "digital product passport", sbom: "software bill of materials", mfa: "multi-factor authentication", gpai: "general-purpose ai", deepfake: "deep fake", ai: "artificial intelligence",
  sme: "small medium enterprise|small medium-sized", ev: "electric vehicle", ebike: "light means of transport", lmt: "light means of transport", cyber: "cybersecurity",
  // Dutch
  boete: "fine", verboden: "prohibited|prohibition", verbod: "prohibition|prohibited", verplicht: "mandatory|required", verplichtingen: "obligation", eis: "requirement", eisen: "requirement", grenswaarde: "limit value", werkplek: "workplace|occupational", werknemer: "worker|employee", termijn: "deadline", uitzondering: "exemption|exception|derogation",
  ingangsdatum: "entry into force|date of application", geldt: "applies|application", handhaving: "enforcement", toezicht: "supervision|surveillance", aansprakelijkheid: "liability|liable", registratieplicht: "registration", conformiteitsbeoordeling: "conformity assessment", klokkenluider: "whistleblower", speelgoed: "toy", statiegeld: "deposit return",
  lood: "lead", kwik: "mercury", gevaarlijke: "hazardous", batterij: "battery", batterijen: "battery", accu: "battery", batterijpaspoort: "battery passport", paspoort: "passport", verpakking: "packaging", verpakkingen: "packaging", transportverpakkingen: "transport packaging", herbruikbaar: "reusable|reuse", hergebruik: "reuse", procent: "percent|percentage",
  afscherming: "guard", beveiligingsinrichting: "protective device", veiligheid: "safety", handleiding: "instructions", gebruiksaanwijzing: "instructions", fabrikant: "manufacturer", fabrikanten: "manufacturer", importeur: "importer", bedrijf: "undertaking|enterprise", bedrijven: "undertaking|enterprise", mkb: "small medium enterprise|small medium-sized", vergoeding: "compensation", datahouder: "data holder", gegevens: "data", overstappen: "switching", leverancier: "supplier",
  beveiliging: "security", kwetsbaarheid: "vulnerability", kwetsbaarheden: "vulnerability", melden: "report|notify", meldplicht: "reporting obligation", entiteit: "entity", belangrijke: "important", essentiele: "essential", emotieherkenning: "emotion recognition", hoog: "high", risico: "risk", praktijken: "practices", kunstmatige: "artificial", intelligentie: "intelligence",
  brandblusser: "fire extinguisher", heftruck: "forklift", gebouw: "building", gebouwen: "building", schoonmaken: "cleaning", schoonmaak: "cleaning", vervoer: "transport", bouw: "construction", kapper: "hairdressing", uitzendbureau: "temporary employment agency", geaccrediteerd: "accredited|accreditation", laboratorium: "laboratory", vernietigen: "destruction", kleding: "clothing|apparel", reparatie: "repair",
};

export const RELATED = {
  fine: "penalty administrative", penalty: "fine", boete: "penalty administrative", sanction: "penalty fine", punishment: "penalty fine",
  deadline: "timeline", expiry: "expire", postponed: "deferred", delayed: "deferred", replace: "repeal", disappear: "abolish withdraw prohibited",
  duty: "obligation", responsibility: "obligation", mandatory: "obligation", compulsory: "mandatory obligation", ban: "prohibit", illegal: "prohibited", outlaw: "prohibited",
  exempt: "exception derogation exclude", exemption: "derogation exception", exception: "exemption derogation", excluded: "exclude scope", waiver: "derogation exemption",
  meaning: "definition", mean: "definition", define: "definition", threshold: "limit", limit: "maximum value", maximum: "limit",
  company: "undertaking enterprise entity", firm: "undertaking enterprise", business: "enterprise undertaking", sme: "microenterprise", startup: "sme small enterprise",
  maker: "manufacturer", seller: "distributor", retailer: "distributor", reseller: "distributor", dealer: "distributor", vendor: "provider manufacturer supplier",
  staff: "worker employee personnel literacy", employee: "worker workplace", employer: "deployer worker workplace", workplace: "worker employee employment occupational", hiring: "recruitment employment", job: "employment recruitment", applicant: "candidate recruitment", cv: "recruitment employment candidate",
  hospital: "healthcare", regulator: "authority", inspector: "inspection authority", director: "management+body", garage: "motor+vehicle", child: "children",
  manual: "instruction", handbook: "instruction", leaflet: "instruction", qr: "data+carrier", sticker: "label marking", labelling: "label",
  password: "authentication default configuration", login: "authentication", hack: "incident", outage: "incident unavailable", bug: "vulnerability", patch: "security+update",
  gadget: "product connected", iot: "connected digital elements", smart: "connected", device: "product", hosting: "cloud data+processing", saas: "cloud data+processing", egress: "switching charge", fee: "charge compensation", price: "charge compensation", contract: "contractual+terms", clause: "contractual+terms",
  chatbot: "interact transparency", deepfake: "transparency", llm: "general-purpose gpai", gpt: "general-purpose gpai", chatgpt: "general-purpose gpai", screening: "recruitment filter evaluate", credit: "creditworthiness", scoring: "score creditworthiness", detection: "recognition infer", recognition: "infer detection", compute: "computation flops",
  repair: "repairability maintenance", throw: "destruction discard", destroy: "destruction", clothing: "apparel textile", garment: "apparel clothing", shoes: "footwear", recycle: "recycled recovery", reusable: "reuse", car: "motor+vehicle vehicle", bike: "light+means+transport", scooter: "light+means+transport", tractor: "agricultural forestry vehicle",
  thin: "lightweight", bag: "carrier", parcel: "packaging e-commerce", hormone: "endocrine", carcinogen: "carcinogenic", cancer: "carcinogenic", exposure: "limit occupational", diesel: "engine exhaust", fumes: "fume emission", grocery: "food", online: "distance", checkout: "purchase",
  forklift: "lift+truck", ladder: "work+equipment", interval: "periodic frequency", often: "periodic interval", accredited: "accreditation scope", lab: "laboratory testing", dutch: "netherlands nl rva", german: "germany de dakks", decree: "bbl bal",
  bakery: "bread", brewery: "beer", trucking: "freight transport road", temp: "temporary employment", plumber: "plumbing", hairdresser: "hairdressing", restaurant: "food+service",
  toepassing: "application", bestuurder: "management+body", zorgplicht: "risk+management+measures", meldplicht: "notification", meldtermijn: "reporting+deadline notification", verplicht: "obligation", stof: "substance", stoffen: "substance", delen: "sharing",
  verkoper: "distributor", vanaf: "timeline", keuring: "inspection periodic", keuren: "inspection", drukvat: "pressure+vessel", machine: "machinery", bierbrouwerij: "beer", bakkerij: "bread", grenswaarde: "exposure", eisen: "essential", onderdelen: "spare+parts",
};

/** Laws by name. `part` splits a module that holds two laws. Matched on the question as typed. */
export const LAWS = [
  { name: /\bnis\s?-?2\b|\b2022\/2555\b/i, module: "eu-nis2-directive-2022-2555" },
  { name: /\bcra\b|\bcyber resilience act\b|\b2024\/2847\b/i, module: "eu-cra-2024-2847" },
  { name: /\bai[- ](?:act|verordening|regulation)\b|\bartificial intelligence act\b|\b2024\/1689\b|^\s*ai\s*$/i, module: "eu-ai-act-2024-1689" },
  { name: /\bdata act\b|\bdataverordening\b|\b2023\/2854\b/i, module: "eu-data-act-2023-2854" },
  { name: /\bbatter(?:y|ies) (?:regulation|act)\b|\bbatterijverordening\b|\b2023\/1542\b/i, module: "eu-battery-regulation-2023-1542" },
  { name: /\bespr\b|\becodesign regulation\b|\b2024\/1781\b/i, module: "eu-espr-2024-1781" },
  { name: /\brohs\b|\b2011\/65\b/i, module: "eu-rohs-2011-65-ppwr-2025-40", part: "rohs" },
  { name: /\bppwr\b|\bpackaging (?:regulation|and packaging waste regulation)\b|\bverpakkingsverordening\b|\b2025\/40\b/i, module: "eu-rohs-2011-65-ppwr-2025-40", part: "ppwr" },
  { name: /\bmachinery (?:regulation|directive)\b|\bmachineverordening\b|\b2023\/1230\b/i, module: "eu-machinery-regulation-2023-1230" },
  // "reach" is also a verb. Only capitals or a legal neighbour make it the law.
  { name: /\bREACH\b|\b[Rr]each (?=regulation|verordening|annex|article|candidate|restriction|svhc)/, module: "eu-reach-svhc-oel" },
  { name: /\bnace\b|\bsbi\b/i, module: "eu-nace-rev-2-1-hs-cn" },
  { name: /\b(?:activity|sector|agency) (?:code|classification)\b(?! of| practice)/i, module: "eu-nace-rev-2-1-hs-cn", unless: true },
];

/** Subjects that one law governs. A light preference, not a filter: other laws mention them too. */
export const SUBJECTS = [
  [/\bai (?:systems?|models?|tools?)\b|\bhigh[- ]risk ai\b/i, "eu-ai-act-2024-1689"],
  [/\bmachine(?:ry|s)?\b/i, "eu-machinery-regulation-2023-1230"],
  [/\b(?:batter(?:y|ies)|batterij(?:en)?)\b/i, "eu-battery-regulation-2023-1542"],
];
