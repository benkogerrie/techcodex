/**
 * Module 11 dataset — EU NANDO notified bodies.
 * Imported by Astro page generation only. The /mcp Worker must not import this
 * file (it would inline the ~3.33 MB NANDO snapshot). MCP uses slim.ts and
 * env.ASSETS.fetch for section payloads.
 */
import type { CatalogItem } from "../../lib/types";
import { NANDO_SLUG } from "./meta";
import raw from "./source.json";

export type NandoAddress = {
  street_and_number?: string | null;
  zip_and_city?: string | null;
  phone?: string | null;
  fax?: string | null;
  email?: string | null;
  website?: string | null;
};

export type NandoScopeItem = {
  item_id: number;
  product_id?: number;
  product?: string[];
  parent_product?: string[];
  battery_categories?: string[];
  procedures?: string[];
  annexes?: string[];
  association_ids?: number[];
};

export type NandoBody = {
  nb_number: string | null;
  nb_number_numeric: number | null;
  display_type_and_number?: string | null;
  official_name: string;
  country_iso2: string;
  country_name: string;
  country_numeric_iso3166?: number;
  country_ext?: string | null;
  body_type: string;
  status: string;
  notification_status_id?: number;
  notification_if_latest_version?: string;
  notification_version?: number;
  notification_id: number;
  cs_id: string;
  organization_refe_cd: string;
  organization_version?: number;
  legislation_id: number;
  legislation_celex: string;
  techcodex_module_id: string | null;
  notification_date: string | null;
  valid_from: string | null;
  valid_to: string | null;
  notification_end_date: string | null;
  notification_last_approval_date?: string | null;
  notification_update_date?: string | null;
  notification_accreditation_flag?: string | null;
  notification_accreditation_expiry_date?: string | null;
  notification_monitoring_review_date?: string | null;
  body_end_date?: string | null;
  address?: NandoAddress;
  scope?: {
    items?: NandoScopeItem[];
    products_keywords_notification_record?: string[];
    procedures_keywords_notification_record?: string[];
    annexes_keywords_notification_record?: string[];
  };
  smcs_url: string;
  scope_pdf_url?: string;
  pdf_list_entry?: number;
};

type SourceFile = {
  metadata: {
    module_id: string;
    module: string;
    verified_at: string;
    verified_by: string;
    timezone_note: string;
    primary_sources: Array<Record<string, unknown>>;
    api_notes: Record<string, string>;
  };
  legislations: Array<Record<string, unknown>>;
  reference_legislations: Array<Record<string, unknown>>;
  notified_bodies: NandoBody[];
  unique_bodies_summary: {
    notifications_total: number;
    distinct_organization_refe_cd: number;
    distinct_official_names_casefold_trimmed: number;
    distinct_nb_numbers: number;
    organizations_notified_under_more_than_one_of_the_6: number;
    dedupe_note: string;
    name_collisions_across_organization_refe_cd: Array<Record<string, unknown>>;
    by_country: Array<{
      country_iso2: string;
      country_name: string;
      notifications: number;
      distinct_organization_refe_cd: number;
    }>;
    nl_bodies: {
      distinct_organization_refe_cd: number;
      notifications: number;
      note: string;
      bodies: Array<{
        organization_refe_cd: string;
        official_name: string;
        notifications: Array<{
          legislation_id: number;
          legislation_celex: string;
          body_type: string;
          nb_number: string | null;
          notification_id: number;
          smcs_url: string;
        }>;
      }>;
    };
  };
  anomalies: {
    nbnull: Record<string, unknown>;
    notificationStatusId_eq_1_pitfall: Record<string, unknown>;
    pending_or_parallel_records: Record<string, unknown>;
    rss_expired_label: string;
    zero_count_live_tracking: string;
  };
  cross_references: Array<Record<string, unknown>>;
};

const SOURCE = raw as SourceFile;

export const META = SOURCE.metadata;
export const LEGISLATIONS = SOURCE.legislations;
export const REFERENCE_LEGISLATIONS = SOURCE.reference_legislations;
export const NOTIFIED_BODIES = SOURCE.notified_bodies;
export const UNIQUE_BODIES_SUMMARY = SOURCE.unique_bodies_summary;
export const ANOMALIES = SOURCE.anomalies;
export const CROSS_REFERENCES = SOURCE.cross_references;
export const VERIFICATION_DATE = SOURCE.metadata.verified_at;
export const API_NOTES = SOURCE.metadata.api_notes;

export function legislationById(id: number) {
  return (
    LEGISLATIONS.find((L) => L.legislation_id === id) ??
    REFERENCE_LEGISLATIONS.find((L) => L.legislation_id === id)
  );
}

export function bodiesForLegislation(id: number): NandoBody[] {
  return NOTIFIED_BODIES.filter((b) => b.legislation_id === id);
}

function joinList(value: string[] | undefined): string {
  return (value ?? []).filter(Boolean).join("; ");
}

function formatAddress(addr: NandoAddress | undefined): string {
  if (!addr) return "";
  return [
    addr.street_and_number,
    addr.zip_and_city,
    addr.phone ? `tel ${addr.phone}` : "",
    addr.fax ? `fax ${addr.fax}` : "",
    addr.email,
    addr.website,
  ]
    .filter(Boolean)
    .join(", ");
}

function formatScope(body: NandoBody): string {
  const lines: string[] = [];
  for (const item of body.scope?.items ?? []) {
    const parts = [
      item.parent_product?.length ? `parent: ${joinList(item.parent_product)}` : "",
      item.product?.length ? joinList(item.product) : "",
      item.battery_categories?.length
        ? `battery categories: ${joinList(item.battery_categories)}`
        : "",
      item.procedures?.length ? `procedures: ${joinList(item.procedures)}` : "",
      item.annexes?.length ? `annexes: ${joinList(item.annexes)}` : "",
    ].filter(Boolean);
    if (parts.length) lines.push(parts.join(" — "));
  }
  return lines.join("\n");
}

export function bodyCatalogItem(body: NandoBody): CatalogItem {
  const display =
    body.nb_number ??
    (body.body_type === "NB" ? "NB (no number)" : body.body_type);
  const countryExt = body.country_ext ? ` (${body.country_ext})` : "";
  const text = [
    display,
    body.official_name,
    `${body.country_iso2} ${body.country_name}${countryExt}`,
    `body type ${body.body_type}`,
    formatAddress(body.address),
    body.smcs_url,
    body.scope_pdf_url ?? "",
    body.notification_end_date
      ? `notificationEndDate ${body.notification_end_date}`
      : "open-ended",
    body.pdf_list_entry != null ? `PDF_LIST entry ${body.pdf_list_entry}` : "",
    `notificationId ${body.notification_id}`,
    `csId ${body.cs_id}`,
    `organizationRefeCd ${body.organization_refe_cd}`,
    formatScope(body),
  ]
    .filter(Boolean)
    .join("\n");
  return {
    id: `notification-${body.notification_id}`,
    citation: `${display} · ${body.legislation_celex}`,
    title: body.official_name,
    text,
    part: String(body.legislation_id),
    href: body.smcs_url,
  };
}

export function bodiesAsItems(id: number): CatalogItem[] {
  return bodiesForLegislation(id).map(bodyCatalogItem);
}

export function nlBodyItems(): CatalogItem[] {
  return UNIQUE_BODIES_SUMMARY.nl_bodies.bodies.map((org) => {
    const notifs = org.notifications
      .map((n) => {
        const display = n.nb_number ?? n.body_type;
        return `${display} ${n.legislation_celex} notificationId ${n.notification_id}`;
      })
      .join("; ");
    return {
      id: org.organization_refe_cd,
      citation: org.notifications
        .map((n) => n.nb_number ?? n.body_type)
        .join(", "),
      title: org.official_name,
      text: `${org.official_name} ${org.organization_refe_cd} ${notifs}`,
      part: "nl",
      href: org.notifications[0]?.smcs_url,
    };
  });
}

export function sectionPath(slug: string): string {
  return `/modules/${NANDO_SLUG}/${slug}`;
}
