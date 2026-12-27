#!/usr/bin/env node
/**
 * Build the slim Worker search index for Module 11 from source.json.
 * Does not import source.json into the Worker — only NB number, official
 * name, country, body type, and legislation slug.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = JSON.parse(
  readFileSync(join(ROOT, "src/data/nando/source.json"), "utf8"),
);

export const LEGISLATION_SLUGS = {
  162400: "machinery-2023-1230",
  153841: "ped-2014-68-eu",
  153101: "atex-2014-34-eu",
  162960: "batteries-2023-1542",
  168380: "ai-act-2024-1689",
  167953: "cra-2024-2847",
  131881: "machinery-2006-42-ec",
};

const LIVE_LEGISLATION_IDS = new Set([162400, 153841, 153101, 162960, 168380, 167953]);

function compactBody(b) {
  return {
    notification_id: b.notification_id,
    nb_number: b.nb_number,
    nb_number_numeric: b.nb_number_numeric,
    official_name: b.official_name,
    country_iso2: b.country_iso2,
    country_name: b.country_name,
    body_type: b.body_type,
    legislation_celex: b.legislation_celex,
    legislation_slug: LEGISLATION_SLUGS[b.legislation_id],
  };
}

const bodies = SOURCE.notified_bodies
  .filter((b) => LIVE_LEGISLATION_IDS.has(b.legislation_id))
  .map(compactBody);

const nl = SOURCE.unique_bodies_summary.nl_bodies.bodies.map((org) => ({
  organization_refe_cd: org.organization_refe_cd,
  official_name: org.official_name,
  notifications: org.notifications.map((n) => ({
    legislation_id: n.legislation_id,
    legislation_celex: n.legislation_celex,
    legislation_slug: LEGISLATION_SLUGS[n.legislation_id],
    body_type: n.body_type,
    nb_number: n.nb_number,
    notification_id: n.notification_id,
  })),
}));

const slim = {
  verified_at: SOURCE.metadata.verified_at,
  bodies,
  nl,
};

const out = join(ROOT, "src/data/nando/slim-index.json");
writeFileSync(out, JSON.stringify(slim) + "\n");
console.log(
  `wrote ${out} (${bodies.length} bodies, ${nl.length} NL organisations)`,
);

const pins = {
  rss_checks: SOURCE.check_sources.rss_checks.map((c) => ({
    id: c.id,
    legislation_id: c.legislation_id,
    url: c.url,
    expected_http_status: c.expected_http_status,
    expected_content_type: c.expected_content_type,
    baseline_sha256: c.baseline_sha256,
    baseline_items: c.baseline_items,
    baseline_newest_pubDate: c.baseline_newest_pubDate,
    baseline_guids: c.baseline_guids,
  })),
  json_checks: SOURCE.check_sources.json_checks.map((c) => ({
    id: c.id,
    legislation_id: c.legislation_id,
    url: c.url,
    query: c.query,
    sort: c.sort,
    pageSize: c.pageSize,
    baseline_total_notification_records: c.baseline_total_notification_records,
    baseline_published_count: c.baseline_published_count,
    baseline_by_body_type: c.baseline_by_body_type,
    baseline_fingerprint_sha256: c.baseline_fingerprint_sha256,
  })),
  bundle: {
    url: SOURCE.metadata.primary_sources.find((s) =>
      /chunk-7UUYA4JV/.test(s.url || ""),
    )?.url,
    sha256: SOURCE.metadata.primary_sources.find((s) =>
      /chunk-7UUYA4JV/.test(s.url || ""),
    )?.sha256,
  },
  search_api: SOURCE.metadata.api_notes.endpoint,
};

writeFileSync(
  join(ROOT, "scripts/pins/m11-nando.json"),
  JSON.stringify(pins, null, 2) + "\n",
);
console.log("wrote scripts/pins/m11-nando.json");
