// Statutory inspection duties for assets in use, per EU country. Facts in our own
// words. Every record names the text that was read. Nothing here comes from memory.
export const REVIEWED = "2026-12-30";

/** The assets of the coverage table. National rules decide in the last column group. */
export const ASSETS = {
  "passenger-car": { area: "vehicles", title: "Cars and vans up to 3.5 t", words: "car van apk tüv pti auto pkw voiture taxi bestelbus" },
  motorcycle: { area: "vehicles", title: "Motorcycles", words: "motorbike motor motorfiets motorrad moto" },
  truck: { area: "vehicles", title: "Trucks and trailers over 3.5 t", words: "lorry hgv vrachtwagen vrachtauto lkw camion oplegger trailer tanker aanhanger" },
  bus: { area: "vehicles", title: "Buses and coaches", words: "coach touringcar autobus" },
  "light-trailer": { area: "vehicles", title: "Trailers and caravans up to 3.5 t", words: "aanhanger trailer caravan aanhangwagen anhänger" },
  tachograph: { area: "vehicles", title: "Tachographs", words: "tachograaf" },
  "adr-pressure": { area: "vehicles", title: "Gas cylinders and pressure tanks for transport", words: "gas cylinder gasfles adr tped" },
  "animal-transport": { area: "vehicles", title: "Road vehicles for long animal journeys", words: "livestock veetransport" },
  lift: { area: "buildings", title: "Lifts, escalators and goods lifts", words: "elevator escalator roltrap aufzug ascenseur personenlift goederenlift personenaufzug" },
  electrical: { area: "buildings", title: "Electrical installations", words: "electricity elektra elektrische installatie elektrisch nen 3140 elektro" },
  "fire-protection": { area: "buildings", title: "Fire protection systems", words: "brandbeveiliging extinguisher brandblusser sprinkler fire alarm brandmeldinstallatie" },
  "heating-ac": { area: "buildings", title: "Heating, ventilation and air conditioning over 70 kW", words: "boiler ketel cv airco hvac epbd heating" },
  ventilation: { area: "buildings", title: "Workplace ventilation", words: "ventilatie afzuiging" },
  "energy-certificate": { area: "buildings", title: "Energy performance certificates", words: "epc energielabel energy label" },
  asbestos: { area: "buildings", title: "Asbestos before demolition or renovation", words: "asbest amiante" },
  refrigeration: { area: "installations", title: "Cooling, heat pumps and other F-gas equipment", words: "f-gas fgas koeling koelinstallatie warmtepomp heat pump leak" },
  "pressure-equipment": { area: "installations", title: "Pressure equipment", words: "drukapparatuur drukvat dampkessel stoomketel boiler steam compressor air receiver pressure vessel" },
  "combustion-plant": { area: "installations", title: "Medium combustion plants, 1 to 50 MW", words: "stookinstallatie mcp emissions" },
  "petrol-vapour": { area: "installations", title: "Petrol vapour recovery at filling stations", words: "tankstation petrol station vapour" },
  "explosive-atmosphere": { area: "installations", title: "Workplaces with explosive atmospheres", words: "atex explosion explosieveiligheid" },
  "industrial-site": { area: "installations", title: "Industrial and Seveso sites", words: "seveso brzo ied industrial emissions" },
  "medical-radiology": { area: "installations", title: "Medical X-ray and other radiological equipment", words: "x-ray xray röntgen" },
  "sealed-source": { area: "installations", title: "High-activity radioactive sources", words: "radioactive radioactief bron" },
  crane: { area: "work-equipment", title: "Cranes, hoists and lifting accessories", words: "kraan hijskraan hoist lifting takel kran grue sling" },
  forklift: { area: "work-equipment", title: "Forklift trucks and telehandlers", words: "heftruck telehandler verreiker stapler chariot" },
  mewp: { area: "work-equipment", title: "Work platforms", words: "hoogwerker aerial platform scissor lift hubarbeitsbühne" },
  "fall-protection": { area: "work-equipment", title: "Personal fall protection", words: "valbeveiliging harness harnas" },
  sprayer: { area: "work-equipment", title: "Pesticide sprayers", words: "spuitmachine veldspuit pesticide" },
  "work-equipment": { area: "work-equipment", title: "Other work equipment", words: "arbeidsmiddelen machine tools ladder arbeitsmittel" },
  aircraft: { area: "transport", title: "Aircraft", words: "vliegtuig aeroplane plane helicopter" },
  "passenger-ship": { area: "transport", title: "Passenger ships and ferries on domestic voyages", words: "ferry veerboot" },
  "inland-vessel": { area: "transport", title: "Inland waterway vessels", words: "binnenvaart binnenschip barge" },
  "road-tunnel": { area: "transport", title: "Road tunnels", words: "tunnel" },
  road: { area: "transport", title: "Main roads", words: "weg motorway snelweg" },
};
export const AREAS = { vehicles: "Vehicles", buildings: "Buildings", installations: "Installations and sites", "work-equipment": "Work equipment", transport: "Ships, aircraft and infrastructure" };

// form: regulation = applies directly in every EU country. directive = a minimum that
// each country puts into its own law, which may be stricter. except = countries to
// which the act is not addressed. sideOf = assets of which the act covers only a part,
// such as the tachograph in a truck. There it never sets the level.
const eu = (assets, id, celex, form, name, applies, when, who, extra = {}) => ({ id, assets: assets.split(" "), celex, form, name, applies, when, who, ...extra });
/** The edition that was read, where it is not the act as first published. */
export const READ = { "32014L0045": "02014L0045-20230520", "32014R0165": "02014R0165-20241231", "32024R0573": "02024R0573-20240220", "32024L1275": "02024L1275-20260524",
  "32009L0128": "02009L0128-20190726", "32010L0035": "02010L0035-20260530", "32010L0075": "02010L0075-20240804", "32009L0126": "02009L0126-20190726", "32014R1321": "02014R1321-20260807",
  "32009L0045": "02009L0045-20220731", "32016L1629": "02016L1629-20260101", "32008L0096": "02008L0096-20191216", "32005R0001": "02005R0001-20191214", "32009L0148": "02009L0148-20231220" };
const NO_PORT = "A country without seaports may opt out under conditions.";
export const EU = [
  eu("passenger-car", "eu-pti-light", "32014L0045", "directive", "Directive 2014/45/EU, Article 5(1)(a) and (b)", "Cars and vans up to 3.5 tonnes that can exceed 25 km/h.",
    "First test within 4 years of first registration, then at least every 2 years. Taxis and ambulances: within 1 year, then every year.", "A testing centre authorised by the country of registration.", { note: "Countries may exempt some vehicles, such as historic and emergency vehicles. They may require an earlier test, for example after an accident or a change of owner." }),
  eu("truck", "eu-pti-heavy", "32014L0045", "directive", "Directive 2014/45/EU, Article 5(1)(b) and (c)", "Goods vehicles and trailers over 3.5 tonnes. Wheeled tractors above 40 km/h, used mainly on public roads for commercial haulage, have 4 years and then every 2 years.",
    "First test within 1 year of first registration, then at least every year.", "A testing centre authorised by the country of registration.", { note: "Countries may exempt some vehicles, such as historic and emergency vehicles. They may require an earlier test, for example after an accident or a change of owner." }),
  eu("bus", "eu-pti-bus", "32014L0045", "directive", "Directive 2014/45/EU, Article 5(1)(b)", "Vehicles for passengers with more than eight seats besides the driver.",
    "First test within 1 year of first registration, then at least every year.", "A testing centre authorised by the country of registration.", { note: "Countries may exempt some vehicles, such as historic and emergency vehicles. They may require an earlier test, for example after an accident or a change of owner." }),
  eu("motorcycle", "eu-pti-motorcycle", "32014L0045", "directive", "Directive 2014/45/EU, Articles 2 and 5(2)", "Motorcycles, powered tricycles and heavy quadricycles with a combustion engine above 125 cm³ (L3e, L4e, L5e, L7e).",
    "No EU interval. Each country sets its own. Article 2 lets a country use other road safety measures instead of a test.", "Set by the country.", { optional: true }),
  eu("tachograph truck bus passenger-car", "eu-tachograph", "32014R0165", "regulation", "Regulation (EU) No 165/2014, Article 23", "Only vehicles that must have a tachograph under Regulation (EC) No 561/2006: goods transport over 3.5 tonnes including the trailer, over 2.5 tonnes in international transport or cabotage since 1 July 2026, and vehicles for more than nine persons including the driver. Exceptions exist, for example regular bus services up to 50 km and some own-account transport. Private cars are outside it.",
    "Tachograph: at least every 2 years.", "A workshop approved for tachographs.", { sideOf: ["truck", "bus", "passenger-car"] }),
  eu("adr-pressure", "eu-tped", "32010L0035", "directive", "Directive 2010/35/EU, with the annexes of Directive 2008/68/EC", "Gas cylinders, tubes, pressure drums and tanks for transporting dangerous goods. Breathing-apparatus cylinders, fire extinguishers and aerosols are outside the Directive.",
    "Periodic and intermediate inspections, plus an exceptional check after damage or change. The intervals stand in the ADR, RID and ADN rules and depend on the gas and the receptacle. They are not listed here.", "A notified body.", { noInterval: true }),
  eu("animal-transport", "eu-animal-transport", "32005R0001", "regulation", "Regulation (EC) No 1/2005, Article 18", "Road vehicles for long journeys with live animals. Countries may derogate for journeys up to 12 hours.",
    "Inspection before approval. The certificate lasts at most 5 years and ends earlier after a change that affects animal welfare.", "The competent authority or a body it designates."),
  eu("heating-ac", "eu-epbd-systems", "32024L1275", "directive", "Directive (EU) 2024/1275, Articles 23 to 25", "Heating, ventilation and air-conditioning systems with a combined rated output above 70 kW. Exempt are buildings with the automation or monitoring of Article 13(10) or (11), and systems under an energy performance contract or run by a utility if the effect is equivalent. A country may also choose equivalent alternative measures.",
    "At least every 5 years. At least every 3 years where the generators exceed 290 kW.", "An independent qualified or certified expert.", { note: "Countries had to put this into national law by 29 May 2026. Check whether the country has done so." }),
  eu("energy-certificate", "eu-epc", "32024L1275", "directive", "Directive (EU) 2024/1275, Articles 19 and 20", "Buildings that are built, thoroughly renovated, sold, rented or whose lease is renewed, and existing buildings owned or occupied by public bodies. Countries may exclude some categories.",
    "The certificate lasts at most 10 years. Buildings offered for sale or rent must have a valid one.", "An independent qualified or certified expert.", { note: "Countries had to put this into national law by 29 May 2026. Check whether the country has done so." }),
  eu("asbestos", "eu-asbestos", "32009L0148", "directive", "Directive 2009/148/EC, as amended by Directive (EU) 2023/2668", "Premises built before the national asbestos ban, before demolition, maintenance or renovation starts.",
    "Before the work, each time. The employer first gathers information from owners and registers. Where that is missing, the material must be examined.", "A qualified operator under national law.", { note: "Countries had to put this into national law by 21 December 2025. Check whether the country has done so." }),
  eu("refrigeration heating-ac fire-protection truck", "eu-fgas", "32024R0573", "regulation", "Regulation (EU) 2024/573, Articles 5 and 6", "Only equipment with F-gases: refrigeration, air conditioning, heat pumps, fire protection, organic Rankine cycles, switchgear and cooling units of refrigerated trucks and trailers, with 5 tonnes CO₂ equivalent of Annex I gases or 1 kg of Annex II section 1 gases, or more. Exceptions exist for labelled hermetically sealed equipment and some switchgear.",
    "Leak check at least every 12 months below 50 tonnes CO₂ equivalent (or 10 kg), every 6 months from 50 to 500 tonnes (or 10 to 100 kg), every 3 months from 500 tonnes (or 100 kg). A leakage detection system doubles each interval. From 500 tonnes (or 100 kg) stationary cooling, heat pumps and fire protection need a detection system. It is itself checked every 12 months, or every 6 years for switchgear.", "A certified person for most equipment. For vehicle air conditioning a training attestation is enough. Article 5 names no certificate for switchgear.",
    { sideOf: ["fire-protection", "truck", "heating-ac"], note: "From 12 March 2027 the duty also covers refrigerated vans, containers and train wagons, and air conditioning and heat pumps in heavy vehicles, vans, mobile machinery, trains, trams and aircraft." }),
  eu("refrigeration", "eu-ozone", "32024R0590", "regulation", "Regulation (EU) 2024/590, Article 21", "Older stationary cooling, heat pump and fire protection systems with 3 kg or more of ozone-depleting substances. Labelled hermetically sealed systems below 6 kg are exempt.",
    "At least every 12 months from 3 kg, every 6 months from 30 kg and every 3 months from 300 kg.", "Personnel with the qualification set by the country."),
  eu("combustion-plant", "eu-mcp", "32015L2193", "directive", "Directive (EU) 2015/2193, Annex III", "Combustion plants from 1 MW to below 50 MW rated thermal input. Some plants are excluded, see Article 2(3). Existing plants up to 5 MW need a permit or registration only from 1 January 2029.",
    "First emission measurement within 4 months of the permit, registration or start, whichever is latest. Then at least every 3 years up to 20 MW and every year above 20 MW. Plants with few operating hours may follow a count of hours, but at least every 5 years.", "The operator arranges the measurements."),
  eu("petrol-vapour", "eu-petrol", "32009L0126", "directive", "Directive 2009/126/EC, Article 5", "Stage II vapour recovery at petrol pumps.",
    "At least every year. At least every 3 years with an automatic monitoring system.", "Set by the country."),
  eu("explosive-atmosphere", "eu-atex-work", "31999L0092", "directive", "Directive 1999/92/EC, Annex II, point 2.8", "Workplaces with areas where explosive atmospheres may occur.",
    "Verification of explosion safety before first use. The Directive gives no repeat interval.", "A person competent in explosion protection.", { event: true }),
  eu("industrial-site", "eu-seveso", "32012L0018", "directive", "Directive 2012/18/EU, Article 20(4)", "Sites with large amounts of dangerous substances.",
    "Site visit at least every year for upper-tier sites and every 3 years for lower-tier sites, unless the authority has a risk-based programme.", "The competent authority inspects. The operator cooperates.", { authority: true }),
  eu("industrial-site", "eu-ied", "32010L0075", "directive", "Directive 2010/75/EU, Article 23(4)", "Installations with an industrial emissions permit.",
    "Site visit at least every year for the highest risks and every 3 years for the lowest.", "The competent authority inspects. The operator cooperates.", { authority: true }),
  eu("medical-radiology", "eu-radiology", "32013L0059", "directive", "Directive 2013/59/Euratom, Article 60", "Medical radiological equipment.",
    "Acceptance test before clinical use, performance tests on a regular basis and after maintenance that can affect performance. The interval is national.", "The undertaking arranges the tests.", { noInterval: true }),
  eu("sealed-source", "eu-sealed-source", "32013L0059", "directive", "Directive 2013/59/Euratom, Article 91 and Annex XV", "High-activity sealed radioactive sources, medical or industrial.",
    "Regular tests such as leak tests, and regular verification that each source is present and in good condition. The interval is national.", "The undertaking that is responsible for the source.", { noInterval: true }),
  eu("crane forklift mewp work-equipment", "eu-work-equipment", "32009L0104", "directive", "Directive 2009/104/EC, Article 5", "Equipment used at work whose safety depends on installation, or that can deteriorate and become dangerous.",
    "After installation and before first use, after moving to a new site, periodically, and after accidents, changes or long standstill. The interval is national.", "A competent person under national law or practice.", { noInterval: true }),
  eu("sprayer", "eu-sprayer", "32009L0128", "directive", "Directive 2009/128/EC, Article 8", "Pesticide application equipment in professional use. Countries may exempt handheld and knapsack equipment. They may set other intervals for equipment that does not spray and for types with very little use. Boom sprayers over 3 m and sprayers on trains or aircraft never count as such.",
    "At least every 3 years. New equipment at least once within 5 years of purchase.", "Set by the country."),
  eu("aircraft", "eu-airworthiness", "32014R1321", "regulation", "Regulation (EU) No 1321/2014, Annex I, points M.A.901 and M.A.902", "Aircraft under Part-M. Light aircraft can fall under Part-ML, which is not covered here.",
    "Airworthiness review certificate valid for 1 year. It can be extended twice by 1 year if the aircraft stays under the same continuing airworthiness management and approved maintenance.", "The competent authority or an approved organisation."),
  eu("passenger-ship", "eu-passenger-ship", "32009L0045", "directive", "Directive 2009/45/EC, Articles 3, 12 and 13", "Passenger ships of 24 metres or longer on domestic voyages. High-speed craft follow the surveys of their own code. Several types are excluded, such as sailing ships, traditional ships and ships used only in ports.",
    "Survey before service, then every 12 months. The safety certificate lasts at most 12 months, with a possible extension of one month.", "The flag administration or an organisation it authorises.", { note: NO_PORT }),
  eu("passenger-ship", "eu-ferry", "32017L2110", "directive", "Directive (EU) 2017/2110, Articles 1 and 5", "Ro-ro passenger ships and high-speed passenger craft in regular service, either between a port of the flag country and a non-EU port or on domestic voyages in Class A sea areas. Ships under Directive 2009/16/EC are excluded.",
    "One inspection in every 12-month period, plus one during service 4 to 8 months later.", "The authority of the country.", { authority: true, note: NO_PORT }),
  eu("inland-vessel", "eu-inland", "32016L1629", "directive", "Directive (EU) 2016/1629, Article 10", "Craft that need a Union inland navigation certificate, in general from 20 metres long or 100 m³. Ferries are excluded.",
    "Technical inspection for the certificate. New passenger and high-speed vessels: at most 5 years. Other new craft: at most 10 years. Existing craft: set per vessel within those limits.", "The competent authority, with an inspection body where used.", { except: ["DK", "EE", "IE", "GR", "ES", "CY", "LV", "MT", "PT", "SI", "FI"] }),
  eu("road-tunnel", "eu-tunnel", "32004L0054", "directive", "Directive 2004/54/EC, Article 12", "Tunnels over 500 m on the trans-European road network.",
    "At most 6 years between inspections.", "An inspection entity independent of the tunnel manager.", { authority: true }),
  eu("road", "eu-road", "32008L0096", "directive", "Directive 2008/96/EC, Articles 5 and 6", "The trans-European road network, motorways and other primary roads. Countries may exempt low-risk primary roads.",
    "Safety assessment of the network at least every 5 years. Periodic road inspections as often as safety requires.", "The authority of the country.", { authority: true }),
];

// Test regimes as the Commission reported them in 2025. Numbers are years: first test,
// then the following intervals. The last number repeats. "" = no regime in the table.
export const REPORT = { name: "Commission impact assessment SWD(2025) 96, tables 41 to 45", celex: "52025SC0096", published: "2025",
  url: "https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=SWD:2025:96:FIN" };
//      cars and vans | motorcycles | trucks | buses | light trailers
const T = `HR 1-1-1|1-1-1|1|1|3-1-1
LV 2-2-1-1|2-2-2|1|1-1-0.5|2-2-2
BE 4-1-1||1|1|1-1-1
AT 3-2-1|3-2-1|1|1|2-1-1
BG 3-2-1|2-2-2|1|0.5-0.5-0.5|1-1-1
SE 3-2-1|4-2-2|1|1|4-2-2
LU 4-2-1|4-2-2|1|1|4-2-2
IE 4-2-2-2-1||1|1|
NL 4-2-2-1||1|1|
PT 4-2-2-1||1|1-1-1 (0.5-0.5 from 8 years)|
SI 4-2-2-1|4-2-2|1|1-0.5-0.5|4-2-2
ES 4-2-2-2-1|4-2-2|1|1-1-1 (0.5-0.5 from 5 years)|1-1-1
FI 4-2-2-2-1||1|1|2-2-2
RO 3-2-2-2-2-1|2-2-2|1|1-0.5-0.5|2-2-2
CY 4-2-2|4-2-2|1|1|4-2-2
EE 4-2-2-2-1|4-2-2-2-1|1|1-1-1 (0.5-0.5 from 10 years)|1-1-1
DE 3-2-2|2-2-2|1|1|2-2-2
LT 3-2-2|3-2-2|1|1-0.5-0.5|3-2-2
PL 3-2-1|3-1-1|1|1|3-2-2
CZ 4-2-2|6-4-4|1|1|4-2-2
DK 4-2-2||1|1|
FR 4-2-2|4-2-2|1|0.5-0.5-0.5|
GR 4-2-2|4-2-2|1|1|
HU 4-2-2|4-2-2|1|1|4-2-2
IT 4-2-2|4-2-2|1|1|4-2-2
MT 4-2-2||1|1|2-2-2
SK 4-2-2|4-2-2|1|1-1-1 (0.5-0.5 from 8 years for buses over 5 t)|4-2-2`;
export const VEHICLE_ASSETS = ["passenger-car", "motorcycle", "truck", "bus", "light-trailer"];
export const REGIMES = Object.fromEntries(T.split("\n").map(l => [l.slice(0, 2), l.slice(3).split("|")]));
export const REGIME_NOTES = {
  "ES truck": "The same table counts 19 tests in 14 years for Spain, more than one a year. Older trucks therefore seem to be tested more often. Check national law.",
  "NL passenger-car": "Fuel type can matter in national law and is not shown.",
};

// partial: the rule covers only part of the asset, or leaves the interval open.
// National rules on intervals. evidence: law = text of the national act read (possibly
// on a site that republishes it), authority = public authority or public institute,
// other = inspection company or certification body.
const nat = (country, assets, id, name, url, evidence, applies, when, who, extra = {}) => ({ country, assets: assets.split(" "), id, name, url, evidence, applies, when, who, ...extra });
const PL = "Regulation of 30 October 2018 on technical supervision of handling equipment, Dz.U. 2018 poz. 2176, Annex 1", PLU = "https://eli.gov.pl/eli/DU/2018/2176/ogl/pol/pdf", PLN = "Read in the text as published in 2018. Check later amendments.", PLW = "The technical supervision body, usually UDT.";
const IT = "Legislative Decree 81/2008, Annex VII", ITU = "https://www.codiceappalti.it/DLGS_81_2008/ALLEGATO_VII_-_VERIFICHE_DI_ATTREZZATURE/5363", ITW = "First check via INAIL. Later checks by the local health authority or an authorised body.";
const CZ = "Government Regulation 193/2022 Sb., Annex 2", CZU = "https://www.tzb-info.cz/pravni-predpisy/narizeni-c-193-2022-sb-o-vyhrazenych-technickych-zdvihacich-zarizenich-a-pozadavcich-na-zajisteni-jejich-bezpecnosti";
const FR = "INRS, ED 828 Principales vérifications périodiques, September 2026", FRU = "https://www.inrs.fr/dam/inrs/CataloguePapier/ED/TI-ED-828/.pdf";
const IE = "Safety, Health and Welfare at Work (General Application) Regulations 2007, S.I. 299/2007, Schedule 1, Part B", IEU = "https://revisedacts.lawreform.ie/eli/2007/si/299/schedule/1/revised/en/html";
export const NATIONAL = [
  nat("PL", "lift", "pl-lift", PL, PLU, "law", "Lifts for persons or goods, escalators, lifting devices for disabled persons.", "Lifts, construction passenger hoists, escalators and moving walks: every year. Lifting devices for disabled persons: every 2 years. Small goods lifts without access for persons: every 3 years.", PLW, { note: PLN }),
  nat("PL", "crane", "pl-crane", PL, PLU, "law", "Cranes, overhead cranes, hoists and winches.", "Mobile, tower, fast-erecting, rail-mounted and portable cranes over 3.2 t: every year. Powered general overhead cranes: every 2 years. Special overhead cranes: every year. Other stationary and portable cranes and powered hoists: control check every 2 years. Manual cranes and hoists over 2 t: every 3 years.", PLW, { note: PLN }),
  nat("PL", "forklift", "pl-forklift", PL, PLU, "law", "Powered lift trucks.", "Trucks with a boom, a raised operator, a seat or an operator platform: every year. Pedestrian and remote-controlled trucks: control check every 2 years.", PLW, { note: PLN }),
  nat("PL", "mewp", "pl-mewp", PL, PLU, "law", "Movable work platforms.", "Mobile, suspended and mast platforms: every year. Stationary platforms: control check every 2 years. Loading platforms: every 3 years.", PLW, { note: PLN }),
  nat("IT", "crane", "it-crane", IT, ITU, "law", "Powered lifting appliances over 200 kg.", "Every 1 to 3 years, by mobility, sector and age. Mobile, in construction, steel, ports or quarries: every year. Mobile, in other regular use: every 2 years, or every year when older than 10 years. Fixed, in those sectors: every 2 years, or every year when older than 10 years. Fixed, in other regular use: every 3 years, or every 2 years when older than 10 years.", ITW),
  nat("IT", "forklift", "it-telehandler", IT, ITU, "law", "Self-propelled trucks with a telescopic boom. Ordinary mast forklifts are not named in the Annex.", "Every year.", ITW, { partial: true }),
  nat("IT", "mewp", "it-mewp", IT, ITU, "law", "Mobile, suspended and mast-climbing platforms and aerial ladders.", "Motorised mobile platforms and aerial ladders: every year. Manual vertical platforms, suspended platforms and mast-climbing platforms: every 2 years.", ITW),
  nat("IT", "pressure-equipment", "it-pressure", IT, ITU, "law", "Vessels, steam generators and piping in the categories of the Annex.", "Functional check every 2 to 5 years by fluid group and category. Steam generators: functional and internal check every 2 years. Integrity check every 10 years.", ITW),
  nat("IT", "heating-ac", "it-heating", IT, ITU, "law", "Central heating generators with pressurised hot water, above 116 kW in total.", "Every 5 years.", ITW, { partial: true }),
  nat("CZ", "lift", "cz-lift", CZ, CZU, "law", "Lifts for persons, or persons and goods, that are a permanent part of a building. Stairlifts and escalators are outside this regulation.", "Professional check every 2 to 4 months, by building and lift category. Professional test every 3 years, or 6 years for goods-only lifts. Inspection: first after 9 years, then every 6 years, not for goods-only lifts.", "Service staff for the checks, a test technician for the tests. The Regulation sets who may do the inspection.", { note: "The Ministry of Regional Development gives the same test and inspection intervals in its overview for housing.", partial: true }),
  nat("CZ", "crane", "cz-crane", CZ, CZU, "law", "Powered cranes and hoists over 1,000 kg, manual ones over 5,000 kg.", "Daily check each shift and a check every 3 months. Revision every 1 to 4 years and test every 2 to 8 years, by usage group. Tower, mobile, loader and cable cranes: revision every year, test every 2 years, or every year when older than 14 years.", "Qualified persons, including a revision technician.", { note: "Lift trucks, vehicle lifts and slings are expressly outside this regulation. Other duties can apply to them." }),
  nat("CZ", "mewp", "cz-mewp", CZ, CZU, "law", "Powered platforms above 1.5 m, and mobile, suspended and mast-climbing platforms.", "Check before use, regular check at most every 3 months, test every year.", "Qualified persons."),
  nat("SK", "electrical", "sk-electrical", "Decree 508/2009 Z. z., Annex 8", "https://www.new.sez-kes.sk/assets/files/obsah/67-ZZ_2009_508_20140901.pdf", "law", "Electrical installations and lightning protection, by building and environment.", "Homes and offices in masonry buildings: 5 years. Schools and hotels: 3 years. High-rise, public assembly and combustible buildings: 2 years. Mobile units: 1 year. Temporary installations: 6 months. Lightning protection: 1 to 4 years. The shortest applicable interval counts.", "A revision technician.", { note: "Read in the version of 1 September 2014. Check later amendments. The same decree covers lifting, pressure and gas equipment. Those tables were not clear enough to record." }),
  nat("FR", "lift", "fr-lift", FR + ", on the building code and the orders of 18 November 2004 and 29 December 2010", FRU, "authority", "Lifts in buildings. Lifts and goods lifts at workplaces also have a general check.", "Technical inspection every 5 years. General check at workplaces every 12 months. Separate from inspection: a maintenance visit at least every 6 weeks.", "An approved technical inspector for the 5-year inspection. A qualified person for the yearly check.", { partial: true, note: "Escalators were not checked." }),
  nat("FR", "pressure-equipment", "fr-pressure", FR + ", on the order of 20 November 2017", FRU, "authority", "Pressure equipment in service.", "Periodic inspection: non-metallic mobile vessels and diving cylinders 1 year, steam generators 2 years, other vessels 4 years. Requalification usually every 10 years, sooner for some vessels and fluids. An approved inspection plan can allow other intervals.", "A competent person, a recognised inspection service or an authorised body, by task."),
  nat("FR", "ventilation", "fr-ventilation", FR + ", on the orders of 8 and 9 October 1987", FRU, "authority", "Ventilation at workplaces.", "At least every year. Every 6 months for recycled air in rooms with specific pollution.", "A competent person."),
  nat("FR", "crane", "fr-crane", "Académie de Normandie, overview of periodic checks, on the order of 1 March 2004", "https://media.ac-normandie.fr/-/intranet/sante_securite_travail/registres_documents/verifications_controles_periodiques.pdf", "authority", "Lifting appliances and accessories.", "Lifting appliances: 12 months in general, 6 months for particular types, which include forklifts and platforms for lifting people. Check the order for mobile cranes. Accessories: 12 months.", "A qualified person, from inside or outside the organisation.", { partial: true }),
  nat("FR", "forklift mewp", "fr-forklift-mewp", "Académie de Normandie, overview of periodic checks, on the order of 1 March 2004", "https://media.ac-normandie.fr/-/intranet/sante_securite_travail/registres_documents/verifications_controles_periodiques.pdf", "authority", "Forklift trucks and mobile platforms for lifting people.", "Every 6 months.", "A qualified person, from inside or outside the organisation."),
  nat("FR", "electrical", "fr-electrical", "DREETS Centre-Val de Loire, periodic checks", "https://centre-val-de-loire.dreets.gouv.fr/sites/centre-val-de-loire.dreets.gouv.fr/IMG/pdf/6-_verifications_periodiques.pdf", "authority", "Electrical installations and safety lighting at workplaces.", "Every year.", "Not stated in the part that was read.", { partial: true }),
  nat("BE", "crane", "be-lifting", "General Regulation for Labour Protection (RGPT/ARAB), Articles 280 and 281", "https://employment.belgium.be/sites/default/files/content/documents/Bien-%C3%AAtre%20au%20travail/R%C3%A9glementation/art280_281_RGPT.pdf", "law", "Lifting appliances for people or loads. Article 281 no longer applies to lifts. How it applies to work platforms and forklifts was not checked.", "Before use and after a change that affects safety. Full inspection at least every 12 months. Cables, chains, hooks, brakes and similar parts every 3 months, with a written exception possible for rarely used equipment that lifts only goods.", "A recognised external service for technical inspections."),
  nat("BE", "lift", "be-lift", "Vinçotte, list of technical inspections 2023, on the Royal Decree of 9 March 2003", "https://mensura.be/uploads/media/666985b7dd3a0/vincotte-listes-des-controles-techniques-2023-01-fr.pdf", "other", "Lifts. The list marks the yearly inspection as the one for private lifts.", "Preventive inspection every 3 months, 6 months or year, depending on the lift. Risk analysis every 15 years.", "A recognised external service for technical inspections.", { partial: true }),
  nat("ES", "lift", "es-lift", "Royal Decree 355/2024 (ITC AEM 1), as explained by the Community of Madrid", "https://www.comunidad.madrid/consumo/inspeccion-revision-ascensores-conozca-todos-datos", "authority", "All lifts, from 1 July 2024.", "Industrial buildings and buildings open to the public: every 2 years. Buildings with more than 20 homes or more than four floors: every 4 years. Other lifts: every 6 years.", "An authorised inspection body.", { also: { name: "Royal Decree 355/2024, consolidated", url: "https://www.boe.es/buscar/act.php?id=BOE-A-2024-7258" }, partial: true, note: "Escalators were not checked." }),
  nat("PT", "lift", "pt-lift", "Decree-Law 320/2002, Article 8, as restated in municipal regulations in the Diário da República", "https://diariodarepublica.pt/dr/detalhe/aviso/2447-2004-1508977", "authority", "Lifts, goods lifts, escalators and moving walks. Madeira and the Azores have their own decrees.", "Lifts in commercial buildings open to the public: every 2 years. In mixed buildings, or residential buildings with more than 32 homes or 8 floors: every 4 years. Escalators and moving walks: every 2 years. Goods lifts: every 6 years. Read Article 8 for other lifts.", "The municipality, usually through an inspection body.", { also: { name: "Diário da República, Aviso 618/2004", url: "https://diariodarepublica.pt/dr/detalhe/aviso/618-2004-2319409" }, note: "Read in regulations from 2004. Check later amendments of the Decree-Law.", partial: true }),
  nat("GR", "lift", "gr-lift", "Ergocert, on Ministerial Decision FEK B 2604/2008", "https://ergocert.gr/en/ypiresies/anelkystires/", "other", "Existing lifts.", "Every 1 to 6 years, by use of the building.", "An inspection body.", { partial: true }),
  nat("SE", "lift", "se-lift", "Boverket, supervision of lifts and other motorised devices", "https://www.boverket.se/sv/PBL-kunskapsbanken/lov--byggande/tillsyn/exempel-pa-tillsynsomraden/hissar-och-andra-motordrivna-anordningar/", "authority", "Lifts and other motorised devices in buildings.", "Before first use, then at intervals between 6 months and 6 years, by type.", "An inspection body.", { partial: true }),
  nat("SE", "crane forklift mewp pressure-equipment", "se-work", "Work Environment Authority, AFS 2023:11, chapters 10 and 13, annexes 7 and 12", "https://av.se/globalassets/filer/publikationer/foreskrifter/konsoliderade-foreskrifter/arbetsutrustning-och-personlig-skyddsutrustning-saker-anvandning-afs2023-11-konsoliderad.pdf", "law", "Lifting devices and pressurised devices at work.", "Recurring inspection is required. The annexes set the interval per type. TechCodex has not extracted those intervals.", "An inspection body, where the rules require one.", { noInterval: true }),
  nat("IE", "lift", "ie-lift", IE, IEU, "law", "Hoists and lifts at work, and goods lifts on vehicles.", "Hoist or lift: every 6 months. Tailboard goods lift: every 12 months.", "A competent person.", { partial: true }),
  nat("IE", "crane", "ie-crane", IE, IEU, "law", "Cranes, winches and lifting accessories.", "Cranes and winches for loads: every 12 months. Lifting accessories and tower crane climbing rigs: every 6 months.", "A competent person.", { partial: true }),
  nat("IE", "forklift", "ie-forklift", IE, IEU, "law", "Forklift trucks and telehandlers with their attachments.", "Every 12 months. Every 6 months if used to lift people.", "A competent person.", { partial: true }),
  nat("IE", "mewp", "ie-mewp", IE, IEU, "law", "Mobile, suspended and mast-climbing platforms.", "Every 6 months.", "A competent person.", { partial: true }),
];
