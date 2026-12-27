import type { SourceRef } from "../../lib/types";

export const NANDO_ID = "eu-nando-notified-bodies";
export const NANDO_SLUG = "eu-nando-notified-bodies";

export const NANDO_SMCS_URL =
  "https://webgate.ec.europa.eu/single-market-compliance-space/#/notified-bodies";
export const NANDO_SEARCH_API =
  "https://webgate.ec.europa.eu/es/search-api/rest/search";

export const MACHINERY_MODULE_PATH = "/modules/eu-machinery-regulation-2023-1230";
export const AI_ACT_MODULE_PATH = "/modules/eu-ai-act-2024-1689";
export const CRA_MODULE_PATH = "/modules/eu-cra-2024-2847";
export const BATTERY_MODULE_PATH = "/modules/eu-battery-regulation-2023-1542";

/** Counts from the verified Module 11 spec. Kept here so the Worker never imports source.json. */
export const NANDO_COUNTS = {
  notifications_total: 517,
  distinct_organization_refe_cd: 412,
  distinct_official_names: 406,
  distinct_nb_numbers: 313,
  organizations_notified_under_more_than_one_of_the_6: 47,
  machinery_2023_1230: 60,
  ped_2014_68_eu: 370,
  ped_nb: 225,
  ped_rtpo: 134,
  ped_ui: 11,
  atex_2014_34_eu: 81,
  batteries_2023_1542: 6,
  ai_act_2024_1689: 0,
  cra_2024_2847: 0,
  machinery_2006_42_ec: 151,
  machinery_nb_in_both: 59,
  machinery_nb_only_2023_1230: 1,
  machinery_nb_only_2006_42: 92,
  nl_organizations: 21,
  nl_notifications: 22,
  name_collisions: 6,
} as const;

export const NANDO_SECTIONS = [
  "overview",
  "machinery-2023-1230",
  "ped-2014-68-eu",
  "atex-2014-34-eu",
  "batteries-2023-1542",
  "ai-act-2024-1689",
  "cra-2024-2847",
  "nl-notified-bodies",
] as const;

export const NANDO_LEGISLATION_IDS = {
  machinery_2023_1230: 162400,
  ped_2014_68_eu: 153841,
  atex_2014_34_eu: 153101,
  batteries_2023_1542: 162960,
  ai_act_2024_1689: 168380,
  cra_2024_2847: 167953,
  machinery_2006_42_ec: 131881,
} as const;

export const NANDO_SOURCE: SourceRef = {
  name: "EU NANDO / Single Market Compliance Space",
  url: NANDO_SMCS_URL,
};

/** Module-level JSON-LD isBasedOn: EUR-Lex CELEX of the first linked legislation. */
export const NANDO_BASE_SOURCE: SourceRef = {
  name: "EUR-Lex — Regulation (EU) 2023/1230",
  url: eurlexUrl("32023R1230"),
};

export function nandoSourceRef(): SourceRef {
  return { name: NANDO_SOURCE.name, url: NANDO_SMCS_URL };
}

export function nandoSectionAssetPath(sectionSlug: string): string {
  return `/modules/${NANDO_SLUG}/${sectionSlug}.json`;
}

export function eurlexUrl(celex: string): string {
  return `https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:${celex}`;
}

export function legislationSource(celex: string, title: string): SourceRef {
  return {
    name: `EUR-Lex — ${title} (CELEX ${celex})`,
    url: eurlexUrl(celex),
    celex,
  };
}
