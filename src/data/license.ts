import { SITE } from "./site";

/** TechCodex structuring, summaries and crosswalks. Decision by Robbie Höll. */
export const CC_BY_40 = "https://creativecommons.org/licenses/by/4.0/";
export const CC_BY_40_NAME = "CC BY 4.0";
export const ATTRIBUTION = "TechCodex, Robbie Höll";
export const MIT_LICENSE_URL = `${SITE.github}/blob/main/LICENSE`;

export const EURLEX_LEGAL_NOTICE =
  "https://eur-lex.europa.eu/content/legal-notice/legal-notice.html";
export const COMMISSION_DECISION_2011_833 =
  "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32011D0833";

export const LICENSE_PAGE = {
  path: "/license",
  title: "Licences and reuse",
  description:
    "Licences for TechCodex code (MIT) and structuring, summaries and crosswalks (CC BY 4.0), and where publisher terms apply to source texts.",
} as const;

export type SourceTerms = {
  id: string;
  publisher: string;
  usedIn: string;
  termsUrl: string;
  termsLabel: string;
  /** Factual sentence taken from a fetched official page, or a statement that terms were not verified. */
  note: string;
  verified: boolean;
};

/**
 * Publisher terms for source modules on main. Wording only states what an
 * official page says, or that a dedicated terms URL was not verified.
 */
export const SOURCE_TERMS: SourceTerms[] = [
  {
    id: "eur-lex",
    publisher: "EUR-Lex / Publications Office of the EU",
    usedIn: "EU legal texts quoted or indexed in live modules",
    termsUrl: EURLEX_LEGAL_NOTICE,
    termsLabel: "EUR-Lex legal notice",
    note:
      "The EUR-Lex legal notice states that copyright for the editorial content of that website, the summaries of EU legislation and the consolidated texts, which is owned by the EU, is licensed under the Creative Commons Attribution 4.0 International licence, and that the content may be re-used provided the source is acknowledged and any changes are indicated. It also states that some documents may be subject to special conditions of use mentioned in the respective Official Journal or document, and that content not owned by the EU may require permission from the rights holders. Commission Decision 2011/833/EU sets conditions for reuse of documents held by the Commission or on its behalf by the Publications Office.",
    verified: true,
  },
  {
    id: "bwb-koop",
    publisher: "BWB / KOOP (officielebekendmakingen.nl and the BWB-XML repository)",
    usedIn: "NL Bbl & Bal EU-Crosswalk",
    termsUrl:
      "https://www.overheid.nl/help/officiele-bekendmakingen/bestanden-en-hergebruik",
    termsLabel: "Officiële bekendmakingen — files and reuse",
    note:
      "The official help page states that Article 11 of the Dutch Copyright Act provides that there is no copyright in laws, decrees and ordinances issued by public authority, so that information may be reused unless the publication indicates otherwise, and it flags privacy-sensitive content. A dedicated terms page was not found on repository.officiele-overheidspublicaties.nl (the host returned no document). See also Overheid.nl on reusing information.",
    verified: true,
  },
  {
    id: "rva",
    publisher: "Raad voor Accreditatie (RvA)",
    usedIn: "Dutch RvA accreditation scopes; EA & NL RvA index",
    termsUrl: "https://www.rva.nl/",
    termsLabel: "RvA home",
    note:
      "No dedicated reuse-licence URL was verified on the RvA site. The publisher’s own terms apply. Official pages: the public register and the RvA page on the Wet open overheid. That Woo page describes access to public information; it does not itself grant a reuse licence.",
    verified: false,
  },
  {
    id: "dakks",
    publisher: "Deutsche Akkreditierungsstelle (DAkkS)",
    usedIn: "German DAkkS accreditation scopes",
    termsUrl: "https://www.dakks.de/de/impressum.html",
    termsLabel: "DAkkS imprint (Impressum)",
    note:
      "The imprint identifies DAkkS as publisher and states that DAkkS accepts no warranty for correctness, completeness or currency of the website. It does not set a reuse licence. The publisher’s own terms apply. Official register: accredited-body search.",
    verified: true,
  },
  {
    id: "ea",
    publisher: "European co-operation for Accreditation (EA)",
    usedIn: "European Accreditation Bodies (EA) & NL RvA Index",
    termsUrl: "https://european-accreditation.org/legal-notices-and-privacy-policy/",
    termsLabel: "EA legal notices and privacy policy",
    note:
      "The EA legal notices state that the website and its related contents are the exclusive property of European co-operation for Accreditation, and that users are only granted a free, personal, non-exclusive, non-assignable right to access and use the website, including printing webpages.",
    verified: true,
  },
  {
    id: "nando",
    publisher: "European Commission (SMCS / NANDO)",
    usedIn: "EU NANDO Notified Bodies Index",
    termsUrl: "https://commission.europa.eu/legal-notice_en",
    termsLabel: "European Commission legal notice",
    note:
      "No dedicated terms page was found on the SMCS host. The Commission legal notice states that, unless otherwise indicated, content owned by the EU on Commission websites is licensed under CC BY 4.0, that reuse is allowed provided appropriate credit is given and changes are indicated, and that the Commission’s reuse policy is implemented by Commission Decision 2011/833/EU. Software and industrial-property subject matter are excluded. Whether a given NANDO record is Commission-owned content is determined by that notice and any notice on the record, not by TechCodex.",
    verified: true,
  },
  {
    id: "echa",
    publisher: "European Chemicals Agency (ECHA)",
    usedIn: "EU REACH SVHC / OEL (Candidate List)",
    termsUrl: "https://echa.europa.eu/",
    termsLabel: "ECHA home",
    note:
      "An official terms URL was not verified: requests to echa.europa.eu from this environment returned HTTP 403. The publisher’s own terms apply. Official source used in the module: the Candidate List on chem.echa.europa.eu.",
    verified: false,
  },
  {
    id: "eurostat",
    publisher: "Eurostat",
    usedIn: "EU NACE Rev. 2.1 & HS/CN Classification Crosswalk",
    termsUrl: "https://ec.europa.eu/eurostat/web/main/help/copyright-notice",
    termsLabel: "Eurostat copyright notice and free re-use of data",
    note:
      "The Eurostat copyright notice states that content owned by the EU is licensed under the Creative Commons Attribution 4.0 International licence, that the content may be re-used provided the source is acknowledged and any changes are indicated, and that reuse of statistical data, metadata, publications and other dissemination tools published on that website for commercial or non-commercial purposes is authorised provided the source is acknowledged. It points to the Commission Decision of 12 December 2011 and states that general principles can be subject to conditions in individual copyright notices and do not extend to third-party material.",
    verified: true,
  },
];

export const RVA_REGISTER = "https://www.rva.nl/alle-geaccrediteerden/";
export const RVA_WOO = "https://www.rva.nl/open-overheid/";
export const DAKKS_REGISTER = "https://www.dakks.de/de/akkreditierte-stellen-suche.html";
export const OVERHEID_HERGEBRUIK =
  "https://www.overheid.nl/over-deze-site/informatie-hergebruiken";
export const ECHA_CANDIDATE_LIST =
  "https://chem.echa.europa.eu/obligation-lists/candidateList";
export const BWB_REPOSITORY = "https://repository.officiele-overheidspublicaties.nl";

export function licenseUrls() {
  return {
    canonical: `${SITE.url}${LICENSE_PAGE.path}`,
    html: `${SITE.url}${LICENSE_PAGE.path}`,
    md: `${SITE.url}${LICENSE_PAGE.path}.md`,
    json: `${SITE.url}${LICENSE_PAGE.path}.json`,
  };
}

export function licenseMarkdown(): string {
  const urls = licenseUrls();
  const sources = SOURCE_TERMS.filter((s) => s.id !== "eur-lex").map((s) =>
    [
      `### ${s.publisher}`,
      "",
      `Used in: ${s.usedIn}.`,
      "",
      `Official page: [${s.termsLabel}](${s.termsUrl}).`,
      "",
      s.note,
      "",
    ].join("\n"),
  ).join("\n");
  return [
    `# ${LICENSE_PAGE.title}`,
    "",
    `Source: ${SITE.name} (${SITE.url})`,
    `Maintained by ${SITE.maintainer.name} — ${SITE.maintainer.role}`,
    "",
    SITE.disclaimer,
    "",
    `Canonical: ${urls.canonical}`,
    `JSON: ${urls.json}`,
    "",
    LICENSE_PAGE.description,
    "",
    "## Site code",
    "",
    `The site code is licensed under the MIT License. See the [LICENSE file in the repository](${MIT_LICENSE_URL}). That file is titled “MIT License”.`,
    "",
    "## TechCodex structuring, summaries and crosswalks",
    "",
    `TechCodex’s own structuring, summaries and crosswalks are licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](${CC_BY_40}). Attribution: ${ATTRIBUTION}.`,
    "",
    "## EU legal texts",
    "",
    `Union legal acts remain subject to the reuse rules of EUR-Lex and the Publications Office of the EU. See the [EUR-Lex legal notice](${EURLEX_LEGAL_NOTICE}) and [Commission Decision 2011/833/EU](${COMMISSION_DECISION_2011_833}).`,
    "",
    SOURCE_TERMS.find((s) => s.id === "eur-lex")!.note,
    "",
    "## Authentic text",
    "",
    "The authentic, legally binding text remains the Official Journal of the European Union as published on EUR-Lex. TechCodex is not an official publication of the European Union.",
    "",
    "## National and other source publishers",
    "",
    "For the sources below, the publisher’s own terms apply. TechCodex does not license those materials.",
    "",
    sources,
    "Additional official links used on this page:",
    "",
    `- RvA public register: [${RVA_REGISTER}](${RVA_REGISTER})`,
    `- RvA Wet open overheid: [${RVA_WOO}](${RVA_WOO})`,
    `- DAkkS register: [${DAKKS_REGISTER}](${DAKKS_REGISTER})`,
    `- Overheid.nl, reusing information: [${OVERHEID_HERGEBRUIK}](${OVERHEID_HERGEBRUIK})`,
    `- BWB-XML repository host: [${BWB_REPOSITORY}](${BWB_REPOSITORY})`,
    `- ECHA Candidate List: [${ECHA_CANDIDATE_LIST}](${ECHA_CANDIDATE_LIST})`,
    "",
  ].join("\n");
}

export function licenseJson() {
  const urls = licenseUrls();
  return {
    techcodex: {
      version: SITE.version,
      generated: SITE.lastVerified,
      disclaimer: SITE.disclaimer,
    },
    title: LICENSE_PAGE.title,
    description: LICENSE_PAGE.description,
    canonical: urls.canonical,
    html: urls.html,
    md: urls.md,
    json: urls.json,
    code: {
      license: "MIT",
      url: MIT_LICENSE_URL,
    },
    structuring: {
      license: CC_BY_40_NAME,
      url: CC_BY_40,
      attribution: ATTRIBUTION,
    },
    euLegalTexts: {
      publisher: "EUR-Lex / Publications Office of the EU",
      legalNotice: EURLEX_LEGAL_NOTICE,
      commissionDecision2011_833: COMMISSION_DECISION_2011_833,
    },
    authenticText:
      "The authentic, legally binding text remains the Official Journal of the European Union as published on EUR-Lex.",
    sources: SOURCE_TERMS.map((s) => ({
      id: s.id,
      publisher: s.publisher,
      usedIn: s.usedIn,
      termsUrl: s.termsUrl,
      termsLabel: s.termsLabel,
      note: s.note,
      officialPageVerified: s.verified,
    })),
  };
}
