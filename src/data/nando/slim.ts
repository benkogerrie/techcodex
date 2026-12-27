/**
 * Slim Module 11 ModuleDoc for the MCP Worker catalog and search index.
 * Full notified-body records and scopes live in static JSON assets.
 */
import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import {
  NANDO_BASE_SOURCE,
  NANDO_COUNTS,
  NANDO_ID,
  NANDO_SLUG,
  NANDO_SOURCE,
  legislationSource,
} from "./meta";
import slim from "./slim-index.json";

const C = NANDO_COUNTS;

function section(
  slug: string,
  title: string,
  summary: string,
  citations: string[],
  extra: {
    items?: CatalogItem[];
    blocks?: SectionDoc["blocks"];
    source?: SectionDoc["source"];
  } = {},
): SectionDoc {
  return {
    id: slug,
    slug,
    title,
    summary,
    citations,
    source: extra.source ?? NANDO_SOURCE,
    items: extra.items,
    itemsLayout: extra.items ? "hidden" : undefined,
    blocks: extra.blocks ?? [{ type: "p", text: summary }],
  };
}

const keywordBlock = (text: string): SectionDoc["blocks"][number] => ({
  type: "p",
  text,
});

function bodyItems(slug: string): CatalogItem[] {
  return slim.bodies
    .filter((b) => b.legislation_slug === slug)
    .map((b) => ({
      id: `notification-${b.notification_id}`,
      citation: `${b.nb_number ?? b.body_type} ${b.legislation_celex}`,
      title: b.official_name,
      text: [
        b.nb_number ?? "",
        b.nb_number_numeric != null ? String(b.nb_number_numeric) : "",
        b.official_name,
        b.country_iso2,
        b.country_name,
        b.body_type,
        b.legislation_slug,
        b.legislation_celex,
      ]
        .filter(Boolean)
        .join(" "),
      part: b.legislation_slug,
    }));
}

const nlItems: CatalogItem[] = slim.nl.map((org) => ({
  id: org.organization_refe_cd,
  citation: org.notifications.map((n) => n.nb_number ?? n.body_type).join(", "),
  title: org.official_name,
  text: [
    org.official_name,
    ...org.notifications.flatMap((n) => [
      n.nb_number ?? "",
      n.body_type,
      n.legislation_slug,
      n.legislation_celex,
    ]),
  ]
    .filter(Boolean)
    .join(" "),
  part: "nl",
}));

const verified = slim.verified_at;

export const nandoModuleSlim: ModuleDoc = {
  id: NANDO_ID,
  slug: NANDO_SLUG,
  title: "EU NANDO Notified Bodies Index",
  shortTitle: "NANDO notified bodies",
  status: "live",
  version: `${verified} (NANDO published list)`,
  officialCitation:
    "EU NANDO (New Approach Notified and Designated Organisations) notified-body lists in the European Commission Single Market Compliance Space, published-list snapshot 2026-12-27",
  officialSource: NANDO_BASE_SOURCE,
  effectiveDate: null,
  lastVerified: verified,
  publishedDate: verified,
  summary: `Live NANDO index of notified bodies for six Union legislations plus the predecessor Machinery Directive 2006/42/EC as reference. Snapshot ${verified}: ${C.notifications_total} published notifications (${C.machinery_2023_1230} Machinery Regulation 2023/1230, ${C.ped_2014_68_eu} PED 2014/68/EU, ${C.atex_2014_34_eu} ATEX 2014/34/EU, ${C.batteries_2023_1542} Battery Regulation 2023/1542, ${C.ai_act_2024_1689} AI Act 2024/1689, ${C.cra_2024_2847} CRA 2024/2847), ${C.distinct_organization_refe_cd} organisations, ${C.distinct_nb_numbers} NB numbers. Cross-links Modules 1, 4, 5 and 6.`,
  sections: [
    section(
      "overview",
      "Overview, methodology and audit findings",
      `EU NANDO notified-body index for six Union legislations plus the predecessor Machinery Directive 2006/42/EC as reference. Published-list snapshot ${verified}: ${C.notifications_total} notifications, ${C.distinct_organization_refe_cd} organisations, ${C.distinct_nb_numbers} NB numbers.`,
      [
        "NANDO / SMCS published list",
        "Regulation (EU) 2023/1230",
        "Directive 2014/68/EU",
        "Directive 2014/34/EU",
        "Regulation (EU) 2023/1542",
        "Regulation (EU) 2024/1689",
        "Regulation (EU) 2024/2847",
        "Directive 2006/42/EC",
      ],
      {
        source: NANDO_BASE_SOURCE,
        blocks: [
          keywordBlock(
            `NANDO notified bodies SMCS Single Market Compliance Space ${C.notifications_total} notifications ${C.distinct_organization_refe_cd} organisations ${C.distinct_nb_numbers} NB numbers NBnull notificationStatusId PDF_LIST RSS Expired unique_bodies_summary Module 1 Module 4 Module 5 Module 6 eu-machinery-regulation-2023-1230 eu-ai-act-2024-1689 eu-cra-2024-2847 eu-battery-regulation-2023-1542`,
          ),
        ],
      },
    ),
    section(
      "machinery-2023-1230",
      "Machinery Regulation (EU) 2023/1230",
      `${C.machinery_2023_1230} notified bodies under Regulation (EU) 2023/1230 (NANDO 162400, CELEX 32023R1230). Reference: ${C.machinery_2006_42_ec} bodies under 2006/42/EC; NB 1339 only under 2023/1230.`,
      ["Regulation (EU) 2023/1230 (CELEX 32023R1230)", "Directive 2006/42/EC (CELEX 32006L0042)", "NANDO 162400"],
      {
        source: legislationSource("32023R1230", "Regulation (EU) 2023/1230"),
        items: bodyItems("machinery-2023-1230"),
        blocks: [
          keywordBlock(
            "Machinery Regulation 2023/1230 32023R1230 NANDO 162400 60 notified bodies 2006/42/EC 32006L0042 151 NB 1339 Seilbahnbüro Schupfer 0121 IFA",
          ),
        ],
      },
    ),
    section(
      "ped-2014-68-eu",
      "Pressure Equipment Directive 2014/68/EU",
      `${C.ped_2014_68_eu} notified bodies under PED 2014/68/EU (NANDO 153841, CELEX 32014L0068): NB ${C.ped_nb}, RTPO ${C.ped_rtpo}, UI ${C.ped_ui}.`,
      ["Directive 2014/68/EU (CELEX 32014L0068)", "NANDO 153841"],
      {
        source: legislationSource("32014L0068", "Directive 2014/68/EU"),
        items: bodyItems("ped-2014-68-eu"),
        blocks: [
          keywordBlock(
            "PED Pressure Equipment Directive 2014/68/EU 32014L0068 NANDO 153841 370 RTPO UI NBnull",
          ),
        ],
      },
    ),
    section(
      "atex-2014-34-eu",
      "ATEX Directive 2014/34/EU",
      `${C.atex_2014_34_eu} notified bodies under ATEX 2014/34/EU (NANDO 153101, CELEX 32014L0034).`,
      ["Directive 2014/34/EU (CELEX 32014L0034)", "NANDO 153101"],
      {
        source: legislationSource("32014L0034", "Directive 2014/34/EU"),
        items: bodyItems("atex-2014-34-eu"),
        blocks: [
          keywordBlock(
            "ATEX 2014/34/EU 32014L0034 NANDO 153101 81 explosive atmospheres",
          ),
        ],
      },
    ),
    section(
      "batteries-2023-1542",
      "Battery Regulation (EU) 2023/1542",
      `${C.batteries_2023_1542} notified bodies under Battery Regulation (EU) 2023/1542 (NANDO 162960): NB 0402 RISE, NB 0413 INTERTEK SEMKO AB, NB 0598 SGS FIMKO OY, NB 1008 TÜV Rheinland InterCert, NB 2443 TÜV SÜD Danmark, NB 3028 BUREAU VERITAS MAGYARORSZÁG.`,
      ["Regulation (EU) 2023/1542 (CELEX 32023R1542)", "NANDO 162960", "Module 6"],
      {
        source: legislationSource("32023R1542", "Regulation (EU) 2023/1542"),
        items: bodyItems("batteries-2023-1542"),
        blocks: [
          keywordBlock(
            "Battery Regulation 2023/1542 32023R1542 NANDO 162960 NB 0402 RISE 0413 INTERTEK SEMKO 0598 SGS FIMKO 1008 InterCert 2443 TÜV SÜD Danmark 3028 BUREAU VERITAS MAGYARORSZÁG",
          ),
        ],
      },
    ),
    section(
      "ai-act-2024-1689",
      "AI Act (EU) 2024/1689 — live notified-body status",
      `Zero notified bodies under the AI Act (EU) 2024/1689 on ${verified}. SMCS totalResults 0; PDF_LIST "No entries found."; RSS 0 items. Tracked explicitly so the first notification is detected as a change.`,
      ["Regulation (EU) 2024/1689 (CELEX 32024R1689)", "NANDO 168380", "Module 4"],
      {
        source: legislationSource("32024R1689", "Regulation (EU) 2024/1689"),
        blocks: [
          keywordBlock(
            "AI Act 2024/1689 32024R1689 NANDO 168380 0 notified bodies live tracking No entries found first-notification",
          ),
        ],
      },
    ),
    section(
      "cra-2024-2847",
      "Cyber Resilience Act (EU) 2024/2847 — live notified-body status",
      `Zero notified bodies under the Cyber Resilience Act (EU) 2024/2847 on ${verified}. SMCS totalResults 0; PDF_LIST "No entries found."; RSS 0 items. Tracked explicitly so the first notification is detected as a change.`,
      ["Regulation (EU) 2024/2847 (CELEX 32024R2847)", "NANDO 167953", "Module 5"],
      {
        source: legislationSource("32024R2847", "Regulation (EU) 2024/2847"),
        blocks: [
          keywordBlock(
            "CRA Cyber Resilience Act 2024/2847 32024R2847 NANDO 167953 0 notified bodies live tracking No entries found first-notification",
          ),
        ],
      },
    ),
    section(
      "nl-notified-bodies",
      "Dutch notified bodies",
      `${C.nl_organizations} Dutch organisations / ${C.nl_notifications} notifications. LRQA Nederland B.V., NB 0343, under both PED and ATEX. For Module 13 (RvA); matching is not done here.`,
      ["unique_bodies_summary.nl_bodies", "NANDO Netherlands"],
      {
        items: nlItems,
        blocks: [
          keywordBlock(
            "Netherlands NL Dutch notified bodies 21 organisations 22 notifications LRQA Nederland NB 0343 DEKRA 0344 Aboma 0399 Kiwa RvA Module 13",
          ),
        ],
      },
    ),
  ],
};
