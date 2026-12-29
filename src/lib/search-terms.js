// User words and the words that the legal texts use for the same thing, English and
// Dutch. Left: what people type. Right: what a record may say instead. An entry must
// mean the same or be the usual legal term. It is not a place for answers.
export const SAME = {
  // sanctions, dates, duties
  fine: "penalty administrative", penalty: "fine", sanction: "penalty fine", punishment: "penalty fine",
  deadline: "timeline by", expiry: "expire", postponed: "deferred", delayed: "deferred", replace: "repeal", repealed: "repeal", disappear: "abolish withdraw prohibit",
  duty: "obligation", responsibility: "obligation", must: "obligation", mandatory: "obligation shall", compulsory: "mandatory obligation",
  ban: "prohibit prohibition", banned: "prohibit prohibition", forbidden: "prohibit prohibition", illegal: "prohibit prohibition", prohibition: "prohibit", outlaw: "prohibit",
  exempt: "exemption exception derogation exclude", exemption: "exempt derogation exception", exception: "exemption derogation", excluded: "exclude scope", waiver: "derogation exemption",
  meaning: "definition", define: "definition", threshold: "limit", limit: "maximum value", maximum: "limit", target: "minimum", list: "annex",
  // actors
  company: "undertaking enterprise entity", firm: "undertaking enterprise", business: "enterprise undertaking", sme: "microenterprise small medium enterprise", startup: "sme small enterprise", smes: "microenterprise small medium enterprise",
  maker: "manufacturer", producer: "manufacturer", seller: "distributor", retailer: "distributor", shop: "distributor retail", reseller: "distributor", vendor: "provider manufacturer supplier", dealer: "distributor",
  supplier: "supply", staff: "worker employee personnel literacy", employee: "worker workplace", employees: "worker workplace", user: "deployer", hiring: "recruitment employment", job: "employment recruitment", applicant: "candidate recruitment",
  workplace: "worker employee employment occupational", work: "worker",
  hospital: "healthcare", hospitals: "healthcare", regulator: "authority", inspector: "inspection authority", foundation: "steward", garage: "motor vehicle", child: "children",
  // information, documents, security
  manual: "instruction", handbook: "instruction", leaflet: "instruction", qr: "data carrier", sticker: "label marking", labelling: "label", dpp: "digital product passport", sbom: "bill of materials",
  password: "authentication default configuration", login: "authentication", mfa: "multi-factor authentication", hack: "incident", breach: "incident", outage: "incident unavailable", bug: "vulnerability", patch: "security update", cyber: "cybersecurity", cybersecurity: "cyber",
  gadget: "product connected", gadgets: "product connected", iot: "connected digital elements", smart: "connected", device: "product", hosting: "cloud data processing", saas: "cloud data processing", egress: "switching charge", fee: "charge compensation", fees: "charge compensation", price: "charge compensation", contract: "contractual terms", clause: "contractual terms", unfair: "abusive",
  // AI
  chatbot: "interact transparency", deepfake: "deep fake transparency", llm: "general-purpose gpai", gpt: "general-purpose gpai", chatgpt: "general-purpose gpai", copyright: "copyright", screening: "recruitment filter evaluate", credit: "creditworthiness", scoring: "score creditworthiness", training: "training literacy", detection: "recognition infer", recognition: "infer detection", compute: "computation flops", biometric: "biometrics", ai: "artificial intelligence",
  // goods, environment, health
  repair: "repairability maintenance", spare: "spare", throw: "destruction discard", throwing: "destruction discard", destroy: "destruction", clothes: "apparel clothing textile", clothing: "apparel textile", garment: "apparel clothing", shoes: "footwear", recycle: "recycling recycled recovery", recycler: "recycling", recyclers: "recycling", reusable: "reuse", ev: "electric vehicle", car: "motor vehicle", cars: "motor vehicle", bike: "light means of transport", ebike: "light means of transport", scooter: "light means of transport", tractor: "agricultural forestry vehicle", tractors: "agricultural forestry vehicle",
  thin: "lightweight", bag: "carrier bag", empty: "empty", box: "packaging", parcel: "packaging e-commerce", hormone: "endocrine", carcinogen: "carcinogenic", cancer: "carcinogenic", exposure: "limit occupational", diesel: "engine exhaust", fumes: "fume emission", grocery: "food", groceries: "food", online: "distance", checkout: "purchase", 
  forklift: "lift truck", ladder: "work equipment", extinguisher: "fire", interval: "periodic frequency", often: "periodic interval", accredited: "accreditation scope", lab: "laboratory testing", dutch: "netherlands nl rva", german: "germany de dakks", decree: "bbl bal",
  // activities
  bakery: "bread manufacture", brewery: "beer manufacture", trucking: "freight transport road", freight: "transport", staffing: "employment agency", temp: "temporary", cleaning: "clean", plumber: "plumbing", hairdresser: "hairdressing", restaurant: "food service",
  // Dutch
  boete: "fine penalty", boetes: "fine penalty", verboden: "prohibit prohibition", verbod: "prohibition prohibit", verplicht: "obligation mandatory", verplichting: "obligation", verplichtingen: "obligation", eisen: "requirement essential", grenswaarde: "limit value exposure", werkplek: "occupational workplace", werknemer: "worker employee", werknemers: "worker employee", termijn: "deadline", vanaf: "timeline", uitzondering: "exemption derogation", uitzonderingen: "exemption derogation",
  lood: "lead", kwik: "mercury", stof: "substance", stoffen: "substance", gevaarlijke: "hazardous", batterij: "battery", batterijen: "battery", accu: "battery", batterijpaspoort: "battery passport", paspoort: "passport", verpakking: "packaging", verpakkingen: "packaging", transportverpakkingen: "transport packaging", herbruikbaar: "reuse reusable", hergebruik: "reuse", procent: "percent",
  machine: "machinery", machines: "machinery", afscherming: "guard", beveiligingsinrichting: "protective device", veiligheid: "safety", handleiding: "instruction", gebruiksaanwijzing: "instruction", fabrikant: "manufacturer", fabrikanten: "manufacturer", importeur: "importer", verkoper: "distributor", bedrijf: "undertaking enterprise", bedrijven: "undertaking enterprise", mkb: "sme microenterprise small medium", vergoeding: "compensation", datahouder: "data holder", gegevens: "data", delen: "sharing", overstappen: "switching", leverancier: "supplier provider",
  beveiliging: "security", kwetsbaarheid: "vulnerability", melden: "report notification", meldplicht: "reporting obligation notification", meldtermijn: "reporting deadline notification", entiteit: "entity", belangrijke: "important", essentiele: "essential", emotieherkenning: "emotion recognition", hoog: "high", risico: "risk", praktijken: "practices", kunstmatige: "artificial", intelligentie: "intelligence",
  keuring: "inspection periodic", keuren: "inspection", brandblusser: "fire extinguisher", heftruck: "forklift", ladders: "ladder", drukvat: "pressure vessel", gebouwen: "building", gebouw: "building", schoonmaken: "cleaning", schoonmaak: "cleaning", bierbrouwerij: "beer manufacture", bakkerij: "bread manufacture", vervoer: "transport", bouw: "construction", kapper: "hairdressing", uitzendbureau: "temporary employment agency", geaccrediteerd: "accreditation", laboratorium: "laboratory", vernietigen: "destruction", kleding: "apparel clothing", onderdelen: "spare parts", reparatie: "repair",
};

/** Laws by the names that people use. A named law outranks the same words in another law. */
export const LAWS = [
  [/\bnis\s?-?2\b|\b2022\/2555\b/, "eu-nis2-directive-2022-2555"],
  [/\bcra\b|\bcyber resilience act\b|\b2024\/2847\b/, "eu-cra-2024-2847"],
  [/\bai\b.*\bact\b|\bai[- ](act|verordening|regulation|system|systems|rules|model|models|tool|tools)\b|\b2024\/1689\b/, "eu-ai-act-2024-1689"],
  [/\bdata act\b|\bdataverordening\b|\b2023\/2854\b/, "eu-data-act-2023-2854"],
  [/\bbatter(y|ies) (regulation|act)\b|\bbatterijverordening\b|\b2023\/1542\b/, "eu-battery-regulation-2023-1542"],
  [/\bespr\b|\becodesign\b|\b2024\/1781\b/, "eu-espr-2024-1781"],
  [/\brohs\b|\bppwr\b|\bpackaging (regulation|and packaging waste)\b|\bverpakkingsverordening\b|\b2011\/65\b|\b2025\/40\b/, "eu-rohs-2011-65-ppwr-2025-40"],
  [/\bmachinery (regulation|directive|rules)\b|\bmachineverordening\b|\b2023\/1230\b/, "eu-machinery-regulation-2023-1230"],
  [/\breach\b|\bsvhc\b/, "eu-reach-svhc-oel"],
  [/\bnace\b|\bsbi\b|\bcpa\b|\b(activity|sector|industry|business) (code|classification)\b|\bagency code\b/, "eu-nace-rev-2-1-hs-cn"],
];
