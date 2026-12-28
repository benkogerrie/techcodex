import { readNational, nationalSummary } from "./national-sources.mjs";
import { readFileSync } from "node:fs";
const read = file => JSON.parse(readFileSync(file, "utf8"));

// Follow official links only. Some EA entries contain outdated or malformed URLs.
const sources = {
  CZ: "https://www.cai.cz/en/?page_id=4499",
  FI: "https://www.finas.fi/sites/en/operators/Pages/default.aspx",
  ES: "https://european-accreditation.org/annuaire/spain/",
  DK: "https://registry.danak.dk/",
  FR: "https://tools.cofrac.fr/fr/easysearch/",
  HU: "https://nah.gov.hu/hu/kategoriak/vizsgalolaboratorium--testing",
  IT: "https://www.accredia.it/banche-dati/accreditamenti/",
  LT: "https://data.gov.lt/datasets/417/resource/7371",
  LU: "https://portail-qualite.public.lu/fr/accreditation-notification/organismes-accredites.html",
  LV: "https://www.latak.gov.lv/lv/akreditetas-institucijas",
  PL: "https://www.pca.gov.pl/en/accredited-organizations/accredited-organizations/testing-laboratories",
  SK: "https://ais.snas.sk/web-report?lang=sk&type=valid",
};
const evidence = {
  NL: ["Annexes", "Table rows where extracted, otherwise page leads. Check the original annex for site codes and limits."],
  DE: ["Annexes", "Page keywords. Confirm the method, part and limits in the original document."],
  SE: ["Scope rows", "Scope rows published by Swedac. Check each site's current scope."],
  BE: ["Listed fields", "Fields and products listed in the directory. Read the annex for methods and limits."],
  HR: ["Summaries", "Scope summaries. Read the annex for individual methods and locations."],
  LV: ["Summaries", "Scope summaries. Read the annex for individual methods and locations."],
};

function snapshot(code) {
  const path = code === "NL" ? "rva/summary" : code === "DE" ? "dakks/summary"
    : "eu/" + (code === "SE" ? "" : code.toLowerCase() + "-") + "changes";
  const {registrations, withScope, withAnnex, checkedAt, attribution} = read("data/" + path + ".json");
  const [unit, detail] = evidence[code];
  const covered = withAnnex ?? withScope;
  if (!Number.isInteger(covered) || !Number.isInteger(registrations) || covered < 0 ||
      covered > registrations || !Number.isFinite(Date.parse(checkedAt))) throw Error("Invalid snapshot " + code);
  return {registrations, covered, unit, detail, checkedAt, attribution: attribution ?? ("Source: " + (code === "NL" ? "RvA" : "DAkkS"))};
}

export function officialLink(body) {
  const url = sources[body.country_iso2] ?? body.ea_mla_scopes.find(s => s.scope === "Testing")?.cab_database_url;
  return url?.startsWith("https://") ? url : null;
}

// Do not send agents back to the retired Luxembourg or Latvian subpages.
// Some older directory records have two protocols embedded in the same URL.
export function registerLinks(body) {
  return body.ea_mla_scopes.flatMap(({scope, cab_database_url: link}) => {
    if (body.country_iso2 === "ES") return [];
    if (!/^https?:\/\//.test(link) || /https?:\/\//.test(link.slice(8))) return [];
    const code = body.country_iso2;
    return [[scope, code === "LU" || code === "LV" || code === "SK" ? sources[code] : link]];
  });
}

export function registerCoverage() {
  const comparison = read("data/eu/register-comparison.json");
  const policies = read("data/eu/policies.json");
  const authorities = read("specs/v0.5/module-13-ea-rva.json").ea_directory.bodies;
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  const countries = authorities.filter(b => Object.hasOwn(policies, b.country_iso2)).map(body => {
    const code = body.country_iso2;
    const url = officialLink(body);
    const national = readNational(code);
    const extra = national ? nationalSummary(national) : null;
    const [mode, reason] = extra
      ? [extra.extent === "sample" ? "references" : "register", extra.scope] : policies[code];
    const services = comparison.services.filter(s => s.countries.includes(code)).map(s => s.name);
    return {
      code, name: names.of(code), agency: body.acronym, eaProfile: body.ea_annuaire_url,
      authorityLink: url,
      linkNote: code === "LT" ? "The Lithuanian open data portal redirects to an HTTP register." : code === "ES" ? "Follow the ENAC register from its EA profile." : null,
      mode, reason, supplemental: extra, snapshot: !extra && mode !== "directory" ? snapshot(code) : null,
      listedBy: services,
    };
  }).sort((a,b) => a.name.localeCompare(b.name, "en"));
  const codes = filter => countries.filter(filter).map(c => c.code).sort();
  const indexed = codes(c => c.snapshot || c.mode === "register");
  const selected = codes(c => c.mode === "references");
  const searchable = codes(c => c.mode !== "directory");
  const listed = codes(c => c.listedBy.length);
  const overlap = indexed.filter(c => listed.includes(c));
  const gaps = listed.filter(c => !indexed.includes(c));
  return {
    comparison, totals: { indexed, selected, searchable, listed, overlap, gaps },
    readingGuide: "Selected references are individual evidence checks. They count toward searchable countries, never toward register coverage. Index gaps can include these countries. Covered counts registrations with the indicated type of material in each national snapshot, including any restricted or historical entries in that snapshot. Check status and the original scope before use. Directory-only entries have no local search results. An empty result cannot establish lack of accreditation.",
    countries,
  };
}
