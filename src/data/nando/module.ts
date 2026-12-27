import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import {
  AI_ACT_MODULE_PATH,
  BATTERY_MODULE_PATH,
  CRA_MODULE_PATH,
  MACHINERY_MODULE_PATH,
  NANDO_BASE_SOURCE,
  NANDO_COUNTS,
  NANDO_ID,
  NANDO_SEARCH_API,
  NANDO_SLUG,
  NANDO_SMCS_URL,
  NANDO_SOURCE,
  eurlexUrl,
  legislationSource,
} from "./meta";
import {
  ANOMALIES,
  API_NOTES,
  REFERENCE_LEGISLATIONS,
  UNIQUE_BODIES_SUMMARY,
  VERIFICATION_DATE,
  bodiesAsItems,
  legislationById,
  nlBodyItems,
} from "./source";

const C = NANDO_COUNTS;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function legislation(id: number) {
  return asRecord(legislationById(id));
}

const L_MACH = legislation(162400);
const L_PED = legislation(153841);
const L_ATEX = legislation(153101);
const L_BAT = legislation(162960);
const L_AI = legislation(168380);
const L_CRA = legislation(167953);
const L_MD = asRecord(REFERENCE_LEGISLATIONS[0]);

const nbnull = asRecord(ANOMALIES.nbnull);
const pitfall = asRecord(ANOMALIES.notificationStatusId_eq_1_pitfall);
const pitfallCounts = asRecord(pitfall.counts_latest_YX_status1_vs_published);
const nb0121 = asRecord(asRecord(ANOMALIES.pending_or_parallel_records).machinery_nb_0121);
const nb0121Published = asRecord(nb0121.published_record);
const nb0121Excluded = asRecord(nb0121.excluded_record);

function countryRows(
  rows: Array<{ country_iso2: string; country_name: string; count?: number; notifications?: number }>,
): string[][] {
  return rows.map((r) => [
    r.country_iso2,
    r.country_name,
    String(r.count ?? r.notifications ?? ""),
  ]);
}

function typeRows(byType: Record<string, number> | undefined): string[][] {
  const t = byType ?? {};
  return [
    ["NB", String(t.NB ?? 0)],
    ["RTPO", String(t.RTPO ?? 0)],
    ["UI", String(t.UI ?? 0)],
  ];
}

const machinerySource = legislationSource("32023R1230", "Regulation (EU) 2023/1230");
const pedSource = legislationSource("32014L0068", "Directive 2014/68/EU");
const atexSource = legislationSource("32014L0034", "Directive 2014/34/EU");
const batterySource = legislationSource("32023R1542", "Regulation (EU) 2023/1542");
const aiActSource = legislationSource("32024R1689", "Regulation (EU) 2024/1689");
const craSource = legislationSource("32024R2847", "Regulation (EU) 2024/2847");
const META_VERIFIED_BY = "TechCodex Sources";

const overview: SectionDoc = {
  id: "overview",
  slug: "overview",
  title: "Overview, methodology and audit findings",
  summary: `EU NANDO notified-body index for six Union legislations plus the predecessor Machinery Directive 2006/42/EC as reference. Published-list snapshot ${VERIFICATION_DATE}: ${C.notifications_total} notifications, ${C.distinct_organization_refe_cd} organisations, ${C.distinct_nb_numbers} NB numbers. Machinery Regulation (EU) 2023/1230: ${C.machinery_2023_1230} NB; PED 2014/68/EU: ${C.ped_2014_68_eu}; ATEX 2014/34/EU: ${C.atex_2014_34_eu}; Battery Regulation (EU) 2023/1542: ${C.batteries_2023_1542} NB; AI Act (EU) 2024/1689: ${C.ai_act_2024_1689}; CRA (EU) 2024/2847: ${C.cra_2024_2847}.`,
  citations: [
    "NANDO / SMCS published list",
    "Regulation (EU) 2023/1230",
    "Directive 2014/68/EU",
    "Directive 2014/34/EU",
    "Regulation (EU) 2023/1542",
    "Regulation (EU) 2024/1689",
    "Regulation (EU) 2024/2847",
    "Directive 2006/42/EC",
  ],
  source: NANDO_BASE_SOURCE,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Dataset", value: "EU NANDO notified bodies (Single Market Compliance Space)" },
        { label: "Verification date", value: `${VERIFICATION_DATE} (evening, Europe/Amsterdam)` },
        { label: "Verified by", value: String(META_VERIFIED_BY) },
        { label: "Published notifications (6 legislations)", value: String(C.notifications_total) },
        {
          label: "Distinct organisations (organizationRefeCd)",
          value: String(C.distinct_organization_refe_cd),
        },
        {
          label: "Distinct official names (casefold, trimmed)",
          value: String(C.distinct_official_names),
        },
        { label: "Distinct NB numbers", value: String(C.distinct_nb_numbers) },
        {
          label: "Organisations notified under more than one of the 6",
          value: String(C.organizations_notified_under_more_than_one_of_the_6),
        },
        {
          label: "Dutch organisations / notifications",
          value: `${C.nl_organizations} / ${C.nl_notifications}`,
        },
        { label: "SMCS public search", value: NANDO_SEARCH_API, href: NANDO_SEARCH_API },
        { label: "SMCS notified bodies", value: NANDO_SMCS_URL, href: NANDO_SMCS_URL },
      ],
    },
    { type: "h2", id: "counts", text: "Published counts (SMCS = PDF_LIST, 2026-12-27)" },
    {
      type: "p",
      text: "Every legislation was reconciled entry-by-entry against the official NANDO PDF_LIST. SMCS published-rule counts equal PDF_LIST numbered entries for all seven lists.",
    },
    {
      type: "table",
      caption: "Published notified-body notifications, 2026-12-27",
      columns: ["Legislation", "NANDO ID", "CELEX", "TechCodex", "Published", "PDF_LIST", "Body types"],
      rows: [
        [
          String(L_MACH.official_title_nando),
          "162400",
          "32023R1230",
          "Module 1",
          String(C.machinery_2023_1230),
          String(C.machinery_2023_1230),
          `NB ${C.machinery_2023_1230}`,
        ],
        [
          String(L_PED.official_title_nando),
          "153841",
          "32014L0068",
          "none",
          String(C.ped_2014_68_eu),
          String(C.ped_2014_68_eu),
          `NB ${C.ped_nb} (incl. 1 NBnull), RTPO ${C.ped_rtpo}, UI ${C.ped_ui}`,
        ],
        [
          String(L_ATEX.official_title_nando),
          "153101",
          "32014L0034",
          "none",
          String(C.atex_2014_34_eu),
          String(C.atex_2014_34_eu),
          `NB ${C.atex_2014_34_eu}`,
        ],
        [
          String(L_BAT.official_title_nando),
          "162960",
          "32023R1542",
          "Module 6",
          String(C.batteries_2023_1542),
          String(C.batteries_2023_1542),
          `NB ${C.batteries_2023_1542}`,
        ],
        [
          String(L_AI.official_title_nando),
          "168380",
          "32024R1689",
          "Module 4",
          String(C.ai_act_2024_1689),
          String(C.ai_act_2024_1689),
          "—",
        ],
        [
          String(L_CRA.official_title_nando),
          "167953",
          "32024R2847",
          "Module 5",
          String(C.cra_2024_2847),
          String(C.cra_2024_2847),
          "—",
        ],
        [
          `${String(L_MD.official_title_nando)} (reference)`,
          "131881",
          "32006L0042",
          "Module 1 predecessor",
          String(C.machinery_2006_42_ec),
          String(C.machinery_2006_42_ec),
          `NB ${C.machinery_2006_42_ec}`,
        ],
      ],
    },
    { type: "h2", id: "methodology", text: "Published-list methodology" },
    {
      type: "p",
      text: String(API_NOTES.active_body_rule),
    },
    {
      type: "ul",
      items: [
        `Sort must be ${String(API_NOTES.sort)} With this sort, fetched = unique csId = totalResults for every legislation.`,
        String(API_NOTES.pagination),
        String(API_NOTES.record_location),
        String(API_NOTES.auth),
        String(API_NOTES.dates),
        String(API_NOTES.rss_pdf_headers),
      ],
    },
    {
      type: "note",
      title: "PDF_LIST",
      text: "Use PDF_LIST only to recount numbered entries. Never hash the PDF: it is regenerated with the current Creation Date, so the byte hash changes daily without data changes.",
    },
    { type: "h2", id: "unique-bodies", text: "Unique bodies summary" },
    {
      type: "p",
      text: UNIQUE_BODIES_SUMMARY.dedupe_note,
    },
    {
      type: "table",
      caption: "Country totals across the 6 legislations (notifications / distinct organisationRefeCd)",
      columns: ["ISO2", "Country", "Notifications", "Distinct organisations"],
      rows: UNIQUE_BODIES_SUMMARY.by_country.map((r) => [
        r.country_iso2,
        r.country_name,
        String(r.notifications),
        String(r.distinct_organization_refe_cd),
      ]),
    },
    {
      type: "p",
      text: `Largest country counts per legislation: PED Italy 52, Türkiye 27, Germany 22; Machinery Regulation Germany 19, Italy 12. Six official names occur under two organizationRefeCd values (mostly the same organisation registered separately as NB and RTPO under PED; TÜV SÜD Landesgesellschaft Österreich GmbH has different addresses). They are not merged.`,
    },
    { type: "h2", id: "anomalies", text: "Audit findings (anomalies)" },
    { type: "h3", id: "nbnull", text: "NBnull (PED 2014/68/EU)" },
    {
      type: "p",
      text: `PDF_LIST 2014/68/EU entry ${String(nbnull.pdf_list_entry)} prints NBnull for "${String(nbnull.official_name)}" (Greece). SMCS notificationId ${String(nbnull.notification_id)} has no bodyNumber and displayTypeAndNumber = "${String(nbnull.smcs_displayTypeAndNumber)}"; its notification PDF prints "${String(nbnull.notification_pdf_prints)}". Stored as body_type NB, nb_number null. Counted in the ${C.ped_nb} NB.`,
    },
    { type: "h3", id: "status-1", text: "notificationStatusId == 1 pitfall" },
    {
      type: "p",
      text: String(pitfall.explanation),
    },
    {
      type: "table",
      caption: "Latest Y/X records with status 1 versus published count",
      columns: ["Legislation ID", "Latest Y/X status 1", "Published"],
      rows: [
        ["162400", String(asRecord(pitfallCounts["162400"]).latest_YX_status1), String(asRecord(pitfallCounts["162400"]).published)],
        ["153841", String(asRecord(pitfallCounts["153841"]).latest_YX_status1), String(asRecord(pitfallCounts["153841"]).published)],
        ["153101", String(asRecord(pitfallCounts["153101"]).latest_YX_status1), String(asRecord(pitfallCounts["153101"]).published)],
        ["162960", String(asRecord(pitfallCounts["162960"]).latest_YX_status1), String(asRecord(pitfallCounts["162960"]).published)],
        ["168380", String(asRecord(pitfallCounts["168380"]).latest_YX_status1), String(asRecord(pitfallCounts["168380"]).published)],
        ["167953", String(asRecord(pitfallCounts["167953"]).latest_YX_status1), String(asRecord(pitfallCounts["167953"]).published)],
        ["131881", String(asRecord(pitfallCounts["131881"]).latest_YX_status1), String(asRecord(pitfallCounts["131881"]).published)],
      ],
    },
    {
      type: "p",
      text: `${String(pitfall.status_labels)} ${String(pitfall.bodyEndDate_warning)}`,
    },
    { type: "h3", id: "nb-0121", text: "Machinery NB 0121 duplicate latest records" },
    {
      type: "p",
      text: `SMCS returns 61 current records for 162400 but ${C.machinery_2023_1230} bodies. NB 0121 (IFA, Germany, EPOS_43443) has two current records: notificationId ${String(nb0121Published.notification_id)} (Y, version ${String(nb0121Published.notificationVersion)}, approved ${String(nb0121Published.notificationLastApprovalDate)}) and ${String(nb0121Excluded.notification_id)} (X, version ${String(nb0121Excluded.notificationVersion)}, approved ${String(nb0121Excluded.notificationLastApprovalDate)}). ${String(nb0121.evidence)} ${String(nb0121.rule_applied)} The published record ${String(nb0121Published.notification_id)} is kept; ${String(nb0121Excluded.notification_id)} is stored under anomalies.pending_or_parallel_records.`,
    },
    { type: "h3", id: "zero-counts", text: "AI Act and CRA zero count" },
    {
      type: "p",
      text: ANOMALIES.zero_count_live_tracking,
    },
    { type: "h3", id: "rss-expired", text: 'RSS "(Expired)" label' },
    {
      type: "p",
      text: ANOMALIES.rss_expired_label,
    },
    { type: "h2", id: "cross-references", text: "Cross-references" },
    {
      type: "ul",
      items: [
        `Module 1 Machinery Regulation (EU) 2023/1230: ${C.machinery_2023_1230} NB; predecessor 2006/42/EC: ${C.machinery_2006_42_ec} NB. See ${MACHINERY_MODULE_PATH}.`,
        `Module 4 AI Act (EU) 2024/1689: ${C.ai_act_2024_1689} notified bodies. See ${AI_ACT_MODULE_PATH}.`,
        `Module 5 Cyber Resilience Act (EU) 2024/2847: ${C.cra_2024_2847} notified bodies. See ${CRA_MODULE_PATH}.`,
        `Module 6 Battery Regulation (EU) 2023/1542: ${C.batteries_2023_1542} NB — NB 0402 RISE (SE), NB 0413 INTERTEK SEMKO AB (SE), NB 0598 SGS FIMKO OY (FI), NB 1008 TÜV Rheinland InterCert (HU), NB 2443 TÜV SÜD Danmark (DK), NB 3028 BUREAU VERITAS MAGYARORSZÁG (HU). See ${BATTERY_MODULE_PATH}.`,
        `Module 13 (EA & RvA): unique_bodies_summary.nl_bodies lists ${C.nl_organizations} Dutch organisations / ${C.nl_notifications} notifications. Matching to RvA registrations is not done here.`,
        "PED 2014/68/EU and ATEX 2014/34/EU have no dedicated TechCodex module yet.",
      ],
    },
  ],
};

const machineryItems: CatalogItem[] = bodiesAsItems(162400);
const pedItems: CatalogItem[] = bodiesAsItems(153841);
const atexItems: CatalogItem[] = bodiesAsItems(153101);
const batteryItems: CatalogItem[] = bodiesAsItems(162960);
const nlItems: CatalogItem[] = nlBodyItems();

const machinery: SectionDoc = {
  id: "machinery-2023-1230",
  slug: "machinery-2023-1230",
  title: "Machinery Regulation (EU) 2023/1230",
  summary: `${C.machinery_2023_1230} notified bodies under Regulation (EU) 2023/1230 (NANDO 162400, CELEX 32023R1230), reconciled with the official PDF_LIST. Reference context: ${C.machinery_2006_42_ec} bodies remain published under predecessor Directive 2006/42/EC (NANDO 131881, legislationEndDate 2027-01-20). Of the ${C.machinery_2023_1230} NB numbers under 2023/1230, ${C.machinery_nb_in_both} are also on the 2006/42/EC list; NB 1339 is only under 2023/1230; ${C.machinery_nb_only_2006_42} NB numbers are only under 2006/42/EC.`,
  citations: [
    "Regulation (EU) 2023/1230 (CELEX 32023R1230)",
    "Directive 2006/42/EC (CELEX 32006L0042)",
    "NANDO 162400",
    "NANDO 131881",
  ],
  source: machinerySource,
  items: machineryItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Legislation", value: String(L_MACH.official_title_nando) },
        { label: "NANDO ID", value: "162400" },
        { label: "CELEX", value: "32023R1230", href: eurlexUrl("32023R1230") },
        { label: "TechCodex module", value: "Module 1", href: MACHINERY_MODULE_PATH },
        { label: "Status", value: String(L_MACH.legislation_status) },
        { label: "Published (SMCS = PDF_LIST)", value: String(C.machinery_2023_1230) },
        { label: "SMCS records (all versions)", value: String(L_MACH.smcs_total_notification_records_all_versions) },
        { label: "PDF_LIST creation date printed", value: String(L_MACH.pdf_list_creation_date_printed) },
        { label: "Fingerprint SHA-256", value: String(L_MACH.fingerprint_sha256) },
        { label: "RSS", value: String(L_MACH.rss_url), href: String(L_MACH.rss_url) },
        { label: "PDF_LIST", value: String(L_MACH.pdf_list_url), href: String(L_MACH.pdf_list_url) },
        { label: "SMCS list", value: String(L_MACH.smcs_list_url), href: String(L_MACH.smcs_list_url) },
      ],
    },
    {
      type: "table",
      caption: "Body types",
      columns: ["Type", "Count"],
      rows: typeRows(L_MACH.by_body_type as Record<string, number>),
    },
    {
      type: "table",
      caption: "By country (Machinery Regulation 2023/1230)",
      columns: ["ISO2", "Country", "Count"],
      rows: countryRows((L_MACH.by_country as Array<{ country_iso2: string; country_name: string; count: number }>) ?? []),
    },
    { type: "h2", id: "predecessor", text: "Reference: Machinery Directive 2006/42/EC" },
    {
      type: "p",
      text: `Predecessor Directive 2006/42/EC (NANDO 131881, CELEX 32006L0042) still has ${C.machinery_2006_42_ec} published NB. The NANDO legislation record carries legislationEndDate ${String(L_MD.legislation_end_date)}. Of the ${C.machinery_2023_1230} NB numbers under Regulation 2023/1230, ${C.machinery_nb_in_both} are also on the 2006/42/EC list; NB 1339 (Seilbahnbüro Schupfer GmbH § Co KG, Austria) is only under 2023/1230; ${C.machinery_nb_only_2006_42} NB numbers are only under 2006/42/EC.`,
    },
    {
      type: "meta",
      fields: [
        { label: "Reference CELEX", value: "32006L0042", href: eurlexUrl("32006L0042") },
        { label: "Published NB", value: String(C.machinery_2006_42_ec) },
        { label: "legislationEndDate", value: String(L_MD.legislation_end_date) },
        { label: "Fingerprint SHA-256", value: String(L_MD.fingerprint_sha256) },
      ],
    },
    {
      type: "note",
      title: "NB 0121",
      text: String(L_MACH.dedupe_note),
    },
  ],
};

const ped: SectionDoc = {
  id: "ped-2014-68-eu",
  slug: "ped-2014-68-eu",
  title: "Pressure Equipment Directive 2014/68/EU",
  summary: `${C.ped_2014_68_eu} notified bodies under PED 2014/68/EU (NANDO 153841, CELEX 32014L0068): NB ${C.ped_nb} (including 1 NBnull), RTPO ${C.ped_rtpo}, UI ${C.ped_ui}. No dedicated TechCodex module. Largest countries: Italy 52, Türkiye 27, Germany 22.`,
  citations: ["Directive 2014/68/EU (CELEX 32014L0068)", "NANDO 153841"],
  source: pedSource,
  items: pedItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Legislation", value: String(L_PED.official_title_nando) },
        { label: "NANDO ID", value: "153841" },
        { label: "CELEX", value: "32014L0068", href: eurlexUrl("32014L0068") },
        { label: "TechCodex module", value: "none" },
        { label: "Published (SMCS = PDF_LIST)", value: String(C.ped_2014_68_eu) },
        { label: "SMCS records (all versions)", value: String(L_PED.smcs_total_notification_records_all_versions) },
        { label: "PDF_LIST creation date printed", value: String(L_PED.pdf_list_creation_date_printed) },
        { label: "Fingerprint SHA-256", value: String(L_PED.fingerprint_sha256) },
        { label: "RSS", value: String(L_PED.rss_url), href: String(L_PED.rss_url) },
        { label: "PDF_LIST", value: String(L_PED.pdf_list_url), href: String(L_PED.pdf_list_url) },
        { label: "SMCS list", value: String(L_PED.smcs_list_url), href: String(L_PED.smcs_list_url) },
      ],
    },
    {
      type: "table",
      caption: "Body types (SMCS = PDF_LIST)",
      columns: ["Type", "Count"],
      rows: typeRows(L_PED.by_body_type as Record<string, number>),
    },
    {
      type: "p",
      text: String(L_PED.body_type_note),
    },
    {
      type: "table",
      caption: "By country (PED 2014/68/EU)",
      columns: ["ISO2", "Country", "Count"],
      rows: countryRows((L_PED.by_country as Array<{ country_iso2: string; country_name: string; count: number }>) ?? []),
    },
    {
      type: "note",
      title: "PDF_LIST disambiguation",
      text: 'Six PED RTPO entries needed manual disambiguation (short name "A.C.I." matched inside other words; two "PRVÁ ZVÁRAČSKÁ, a.s." RTPO records distinguished by city "Bratislava 5" vs "Bratislava"); all six were confirmed by e-mail or city in the PDF block.',
    },
  ],
};

const atex: SectionDoc = {
  id: "atex-2014-34-eu",
  slug: "atex-2014-34-eu",
  title: "ATEX Directive 2014/34/EU",
  summary: `${C.atex_2014_34_eu} notified bodies under ATEX 2014/34/EU (NANDO 153101, CELEX 32014L0034), all NB. No dedicated TechCodex module. Largest countries: Italy 13, Germany 9, Netherlands 7.`,
  citations: ["Directive 2014/34/EU (CELEX 32014L0034)", "NANDO 153101"],
  source: atexSource,
  items: atexItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Legislation", value: String(L_ATEX.official_title_nando) },
        { label: "NANDO ID", value: "153101" },
        { label: "CELEX", value: "32014L0034", href: eurlexUrl("32014L0034") },
        { label: "TechCodex module", value: "none" },
        { label: "Published (SMCS = PDF_LIST)", value: String(C.atex_2014_34_eu) },
        { label: "SMCS records (all versions)", value: String(L_ATEX.smcs_total_notification_records_all_versions) },
        { label: "PDF_LIST creation date printed", value: String(L_ATEX.pdf_list_creation_date_printed) },
        { label: "Fingerprint SHA-256", value: String(L_ATEX.fingerprint_sha256) },
        { label: "RSS", value: String(L_ATEX.rss_url), href: String(L_ATEX.rss_url) },
        { label: "PDF_LIST", value: String(L_ATEX.pdf_list_url), href: String(L_ATEX.pdf_list_url) },
        { label: "SMCS list", value: String(L_ATEX.smcs_list_url), href: String(L_ATEX.smcs_list_url) },
      ],
    },
    {
      type: "table",
      caption: "Body types",
      columns: ["Type", "Count"],
      rows: typeRows(L_ATEX.by_body_type as Record<string, number>),
    },
    {
      type: "table",
      caption: "By country (ATEX 2014/34/EU)",
      columns: ["ISO2", "Country", "Count"],
      rows: countryRows((L_ATEX.by_country as Array<{ country_iso2: string; country_name: string; count: number }>) ?? []),
    },
  ],
};

const batteries: SectionDoc = {
  id: "batteries-2023-1542",
  slug: "batteries-2023-1542",
  title: "Battery Regulation (EU) 2023/1542",
  summary: `${C.batteries_2023_1542} notified bodies under Battery Regulation (EU) 2023/1542 (NANDO 162960, CELEX 32023R1542): NB 0402 RISE (SE), NB 0413 INTERTEK SEMKO AB (SE), NB 0598 SGS FIMKO OY (FI), NB 1008 TÜV Rheinland InterCert (HU), NB 2443 TÜV SÜD Danmark (DK), NB 3028 BUREAU VERITAS MAGYARORSZÁG (HU). Scope rows carry requirements articles (e.g. "Article 06") and battery categories.`,
  citations: [
    "Regulation (EU) 2023/1542 (CELEX 32023R1542)",
    "NANDO 162960",
    "Module 6",
  ],
  source: batterySource,
  items: batteryItems,
  itemsLayout: "cards",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Legislation", value: String(L_BAT.official_title_nando) },
        { label: "NANDO ID", value: "162960" },
        { label: "CELEX", value: "32023R1542", href: eurlexUrl("32023R1542") },
        { label: "TechCodex module", value: "Module 6", href: BATTERY_MODULE_PATH },
        { label: "Published (SMCS = PDF_LIST)", value: String(C.batteries_2023_1542) },
        { label: "SMCS records (all versions)", value: String(L_BAT.smcs_total_notification_records_all_versions) },
        { label: "PDF_LIST creation date printed", value: String(L_BAT.pdf_list_creation_date_printed) },
        { label: "Fingerprint SHA-256", value: String(L_BAT.fingerprint_sha256) },
        { label: "RSS", value: String(L_BAT.rss_url), href: String(L_BAT.rss_url) },
        { label: "PDF_LIST", value: String(L_BAT.pdf_list_url), href: String(L_BAT.pdf_list_url) },
        { label: "SMCS list", value: String(L_BAT.smcs_list_url), href: String(L_BAT.smcs_list_url) },
      ],
    },
    {
      type: "table",
      caption: "By country (Battery Regulation 2023/1542)",
      columns: ["ISO2", "Country", "Count"],
      rows: countryRows((L_BAT.by_country as Array<{ country_iso2: string; country_name: string; count: number }>) ?? []),
    },
  ],
};

const aiAct: SectionDoc = {
  id: "ai-act-2024-1689",
  slug: "ai-act-2024-1689",
  title: "AI Act (EU) 2024/1689 — live notified-body status",
  summary: `Zero notified bodies under the AI Act (EU) 2024/1689 on ${VERIFICATION_DATE} (NANDO 168380, CELEX 32024R1689). SMCS nando_notification totalResults 0; PDF_LIST "No entries found."; RSS 0 items. Tracked explicitly so the first notification is detected as a change.`,
  citations: [
    "Regulation (EU) 2024/1689 (CELEX 32024R1689)",
    "NANDO 168380",
    "Module 4",
  ],
  source: aiActSource,
  items: [],
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Legislation", value: String(L_AI.official_title_nando) },
        { label: "NANDO ID", value: "168380" },
        { label: "CELEX", value: "32024R1689", href: eurlexUrl("32024R1689") },
        { label: "TechCodex module", value: "Module 4", href: AI_ACT_MODULE_PATH },
        { label: "Published (SMCS = PDF_LIST)", value: "0" },
        { label: "SMCS records (all versions)", value: String(L_AI.smcs_total_notification_records_all_versions) },
        { label: "PDF_LIST", value: '0 ("No entries found.")' },
        { label: "Fingerprint SHA-256 (empty set)", value: String(L_AI.fingerprint_sha256) },
        { label: "RSS", value: String(L_AI.rss_url), href: String(L_AI.rss_url) },
        { label: "PDF_LIST URL", value: String(L_AI.pdf_list_url), href: String(L_AI.pdf_list_url) },
        { label: "SMCS list", value: String(L_AI.smcs_list_url), href: String(L_AI.smcs_list_url) },
      ],
    },
    {
      type: "note",
      title: "Live tracking",
      text: String(L_AI.live_status_note),
    },
  ],
};

const cra: SectionDoc = {
  id: "cra-2024-2847",
  slug: "cra-2024-2847",
  title: "Cyber Resilience Act (EU) 2024/2847 — live notified-body status",
  summary: `Zero notified bodies under the Cyber Resilience Act (EU) 2024/2847 on ${VERIFICATION_DATE} (NANDO 167953, CELEX 32024R2847). SMCS nando_notification totalResults 0; PDF_LIST "No entries found."; RSS 0 items. Tracked explicitly so the first notification is detected as a change.`,
  citations: [
    "Regulation (EU) 2024/2847 (CELEX 32024R2847)",
    "NANDO 167953",
    "Module 5",
  ],
  source: craSource,
  items: [],
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Legislation", value: String(L_CRA.official_title_nando) },
        { label: "NANDO ID", value: "167953" },
        { label: "CELEX", value: "32024R2847", href: eurlexUrl("32024R2847") },
        { label: "TechCodex module", value: "Module 5", href: CRA_MODULE_PATH },
        { label: "Published (SMCS = PDF_LIST)", value: "0" },
        { label: "SMCS records (all versions)", value: String(L_CRA.smcs_total_notification_records_all_versions) },
        { label: "PDF_LIST", value: '0 ("No entries found.")' },
        { label: "Fingerprint SHA-256 (empty set)", value: String(L_CRA.fingerprint_sha256) },
        { label: "RSS", value: String(L_CRA.rss_url), href: String(L_CRA.rss_url) },
        { label: "PDF_LIST URL", value: String(L_CRA.pdf_list_url), href: String(L_CRA.pdf_list_url) },
        { label: "SMCS list", value: String(L_CRA.smcs_list_url), href: String(L_CRA.smcs_list_url) },
      ],
    },
    {
      type: "note",
      title: "Live tracking",
      text: String(L_CRA.live_status_note),
    },
  ],
};

const nl: SectionDoc = {
  id: "nl-notified-bodies",
  slug: "nl-notified-bodies",
  title: "Dutch notified bodies",
  summary: `${C.nl_organizations} Dutch organisations / ${C.nl_notifications} notifications in unique_bodies_summary.nl_bodies. LRQA Nederland B.V., NB 0343, is notified under both PED 2014/68/EU and ATEX 2014/34/EU. Listed for cross-reference with Module 13 (RvA); matching to RvA registrations is not done here.`,
  citations: ["unique_bodies_summary.nl_bodies", "NANDO Netherlands"],
  source: NANDO_SOURCE,
  items: nlItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Distinct Dutch organisations", value: String(C.nl_organizations) },
        { label: "Notifications", value: String(C.nl_notifications) },
        { label: "Note", value: UNIQUE_BODIES_SUMMARY.nl_bodies.note },
      ],
    },
    {
      type: "p",
      text: "LRQA Nederland B.V. (EPOS_43665), NB 0343, appears twice: PED 2014/68/EU and ATEX 2014/34/EU. All other Dutch organisations have one notification each in this snapshot.",
    },
  ],
};

export const nandoModule: ModuleDoc = {
  id: NANDO_ID,
  slug: NANDO_SLUG,
  title: "EU NANDO Notified Bodies Index",
  shortTitle: "NANDO notified bodies",
  status: "live",
  version: `${VERIFICATION_DATE} (NANDO published list)`,
  officialCitation:
    "EU NANDO (New Approach Notified and Designated Organisations) notified-body lists in the European Commission Single Market Compliance Space, published-list snapshot 2026-12-27",
  officialSource: NANDO_BASE_SOURCE,
  effectiveDate: null,
  lastVerified: VERIFICATION_DATE,
  publishedDate: VERIFICATION_DATE,
  summary: `Live NANDO index of notified bodies for six Union legislations plus the predecessor Machinery Directive 2006/42/EC as reference. Snapshot ${VERIFICATION_DATE}: ${C.notifications_total} published notifications (${C.machinery_2023_1230} Machinery Regulation 2023/1230, ${C.ped_2014_68_eu} PED 2014/68/EU, ${C.atex_2014_34_eu} ATEX 2014/34/EU, ${C.batteries_2023_1542} Battery Regulation 2023/1542, ${C.ai_act_2024_1689} AI Act 2024/1689, ${C.cra_2024_2847} CRA 2024/2847), ${C.distinct_organization_refe_cd} organisations, ${C.distinct_nb_numbers} NB numbers. Cross-links Modules 1, 4, 5 and 6.`,
  sections: [overview, machinery, ped, atex, batteries, aiAct, cra, nl],
};
