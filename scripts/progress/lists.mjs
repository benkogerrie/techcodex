// Official EU lists that show how far each country is. Parsing and comparison
// only. No network access here, so every rule can be tested offline.
import { X509Certificate, createHash, verify } from "node:crypto";

export const sha256 = v => createHash("sha256").update(v).digest("hex");
const EFDA = "https://eidas.ec.europa.eu/efda/";
const NANDO = "https://webgate.ec.europa.eu/single-market-compliance-space/notified-bodies/";
const CRA = 167953, EUCC = 164702; // NANDO legislation numbers

// Certificates of the European Commission seen on the published lists on
// 28 December 2026. An unknown certificate stops the check until reviewed.
export const SIGNERS = new Set([
  "e0a620fbb6747362bb933ac44169d676a553444716cf5f31605f12a22b8396b1", // valid to 2027-11-17
  "236103f03a8031ae8f47f9059bf8de38564cdbfebedde4a597d50f8980aa653b", // valid to 2029-12-17
]);

export const LISTS = [
  { id: "eudi-certified-wallets", title: "Certified European Digital Identity Wallets", kind: "signed", official: EFDA + "wallet",
    url: EFDA + "api/v2/wallet/published-lists/CERTIFIED_WALLET", type: "http://data.europa.eu/c9v/EUListOfCertifiedWallets" },
  { id: "eudi-candidate-wallets", title: "Candidate European Digital Identity Wallets", kind: "signed", official: EFDA + "wallet-candidate",
    url: EFDA + "api/v2/wallet/published-lists/CANDIDATE_WALLET", type: "http://data.europa.eu/c9v/EUListOfCandidateWallets" },
  { id: "eudi-wallet-assessors", title: "Bodies designated to certify wallets", kind: "json",
    official: EFDA + "wallet/certification-supervision-lists/conformity-assessment-bodies", url: EFDA + "api/v2/wallet/sab/cab/published" },
  // NANDO's search needs a key that belongs to its website. We read the public page instead.
  { id: "cra-notified-bodies", title: "Notified bodies under the Cyber Resilience Act", kind: "page", columns: ["type", "name", "country"],
    url: NANDO + `notified-body-list?filter=legislationId:${CRA},notificationStatusId:1`,
    // The page looks the same while loading and when empty. Zero needs a second
    // source: the publisher's feed for this act must be empty as well.
    feed: "https://api.tech.ec.europa.eu/nando-prod/files?repo=nando&name=Regulation%20(EU)%202024%2F2847.xml&group=RSS",
    control: NANDO + `notified-body-list?filter=legislationId:${EUCC},notificationStatusId:1`, controlText: "2024/482" },
  { id: "cra-notifying-authorities", title: "Notifying authorities under the Cyber Resilience Act", kind: "page", columns: ["name", "country"],
    url: NANDO + `notifying-authorities?filter=legislationId:${CRA}` },
].map(l => ({ official: l.url, ...l }));

const NAMES = { AT: "Austria", BE: "Belgium", BG: "Bulgaria", HR: "Croatia", CY: "Cyprus", CZ: "Czechia", DK: "Denmark", EE: "Estonia",
  FI: "Finland", FR: "France", DE: "Germany", GR: "Greece", HU: "Hungary", IE: "Ireland", IT: "Italy", LV: "Latvia", LT: "Lithuania",
  LU: "Luxembourg", MT: "Malta", NL: "Netherlands", PL: "Poland", PT: "Portugal", RO: "Romania", SK: "Slovakia", SI: "Slovenia",
  ES: "Spain", SE: "Sweden", IS: "Iceland", LI: "Liechtenstein", NO: "Norway", CH: "Switzerland", TR: "Türkiye" };
export const EU27 = Object.keys(NAMES).slice(0, 27);
export const countryName = code => NAMES[code] ?? code;
const codes = { ...Object.fromEntries(Object.entries(NAMES).map(([c, n]) => [n.toLowerCase(), c])), "czech republic": "CZ", "the netherlands": "NL", turkey: "TR", "türkiye": "TR" };
export function countryCode(value) {
  const v = String(value ?? "").trim();
  const code = v.toUpperCase() === "EL" ? "GR" : NAMES[v.toUpperCase()] ? v.toUpperCase() : codes[v.toLowerCase()];
  if (!code) throw Error("Unknown country: " + v.slice(0, 60));
  return code;
}

/** Check the Commission's signature and return the content of the list. */
export function openSigned(token, type, { signers = SIGNERS, now = Date.now() } = {}) {
  const parts = String(token).trim().split(".");
  if (parts.length !== 3) throw Error("Not a signed list");
  const [head, body, signature] = parts;
  const header = JSON.parse(Buffer.from(head, "base64url"));
  if (header.alg !== "RS512" || header.crit || header.b64 === false) throw Error("Unexpected signature format");
  const der = Buffer.from(header.x5c?.[0] ?? "", "base64");
  if (!signers.has(sha256(der))) throw Error("List signed with a certificate that has not been reviewed: " + sha256(der));
  const certificate = new X509Certificate(der);
  if (!(Date.parse(certificate.validFrom) <= now && now <= Date.parse(certificate.validTo))) throw Error("Signing certificate is not valid today");
  if (!verify("RSA-SHA512", Buffer.from(head + "." + body), certificate.publicKey, Buffer.from(signature, "base64url"))) throw Error("Invalid signature");
  const list = JSON.parse(Buffer.from(body, "base64url")).LoCW;
  const info = list?.ListAndSchemeInformation;
  if (info?.ListType !== type) throw Error("Unexpected list type");
  const issuedAt = Date.parse(info.ListIssueDateTime), next = Date.parse(info.NextUpdate);
  if (!Number.isInteger(info.ListSequenceNumber) || !(issuedAt <= now + 3600000)) throw Error("List without a valid number or date");
  if (!(next > now)) throw Error("The published list has expired");
  return { list, version: { sequence: info.ListSequenceNumber, issuedAt: new Date(issuedAt).toISOString(), nextUpdate: new Date(next).toISOString(),
    // The Commission can sign the same content again. The content decides whether a version is new.
    sha256: sha256(body), signature: "valid" } };
}
const english = v => (v?.find(x => x.lang === "en") ?? v?.[0])?.value ?? null;
const LIST_KEYS = new Set(["ListTag", "ListAndSchemeInformation", "CertifiedWalletList"]);
const filled = v => typeof v === "string" && v.trim() !== "";
export function wallets(list) {
  // The Commission leaves the key out when no wallet is listed. That only holds
  // while every other key is known. A renamed key must not read as "no wallets".
  const odd = Object.keys(list).filter(k => !LIST_KEYS.has(k));
  if (odd.length) throw Error("Unknown part in the wallet list: " + odd.join(", ").slice(0, 120));
  const rows = "CertifiedWalletList" in list ? list.CertifiedWalletList : [];
  if (!Array.isArray(rows)) throw Error("Unexpected wallet list");
  return unique(rows.map(w => {
    if (!filled(w.WalletIdentifier) || !w.VersionedWalletList?.length) throw Error("Wallet without an identifier or version");
    const country = countryCode(w.CountryCode);
    // One entry per wallet, so that an upgrade is a change and not a removal.
    return { key: country + " " + w.WalletIdentifier, country, name: english(w.WalletName) ?? w.WalletIdentifier,
      versions: w.VersionedWalletList.map(v => {
        const all = v.Capabilities;
        if (!filled(v.WalletVersion)) throw Error("Wallet without a version number");
        if (!filled(v.WalletStatus)) throw Error("Wallet without a status");
        if (w.VersionedWalletList.filter(x => x.WalletVersion === v.WalletVersion).length > 1) throw Error("Duplicate wallet version");
        if (!Array.isArray(all) || !all.length || all.some(c => !filled(c?.Function) || typeof c.IsSupported !== "boolean" || typeof c.IsCertified !== "boolean"))
          throw Error("Wallet functions in an unknown format");
        const on = key => all.filter(c => c[key]).map(c => c.Function).sort();
        return { version: v.WalletVersion, status: v.WalletStatus.split("/").at(-1), provider: english(v.WalletProvider?.TEName),
          // Claimed by the country. Only "certified" rests on an assessment.
          functions: all.length, claimed: on("IsSupported"), certified: on("IsCertified"), note: v.Notes?.slice(0, 600) ?? null };
      }).sort((x, y) => x.version < y.version ? -1 : 1) };
  }));
}
export function unique(rows) {
  if (new Set(rows.map(r => r.key)).size !== rows.length) throw Error("Duplicate entries");
  return rows;
}
export function assessors(value) {
  if (!Array.isArray(value)) throw Error("Unexpected list of assessors");
  // The list was empty when this was built, so the shape of an entry is unknown.
  // Stop at the first entry instead of guessing which field holds what.
  if (value.length) throw Error(value.length + " assessors published for the first time. Review the format: " + Object.keys(value[0] ?? {}).join(", ").slice(0, 120));
  return [];
}

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const text = html => html.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ")
  .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => e[0] !== "#" ? entities[e.toLowerCase()] ?? m : String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)))
  .replace(/\s+/g, " ").trim();
/** Read a rendered NANDO results page. The number of rows must match the stated total. */
export function nandoPage(html, columns, legislation = "2024/2847") {
  const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? "";
  const stated = text(main).match(/Search results \((\d+)\)/);
  if (!stated) throw Error("NANDO page shows no result count");
  // Without the chosen filter the page lists every act.
  const chips = main.match(/<app-dynamic-chip-list>[\s\S]*?<\/app-dynamic-chip-list>/)?.[0];
  if (!chips || !text(chips).includes(legislation)) throw Error("NANDO page did not apply the filter");
  const total = +stated[1];
  const rows = [...(main.match(/<tbody[\s\S]*?<\/tbody>/)?.[0] ?? "").matchAll(/<tr[\s\S]*?<\/tr>/g)]
    .map(r => [...r[0].matchAll(/<td[\s\S]*?<\/td>/g)].map(c => ({ text: text(c[0]), href: c[0].match(/href="([^"]+)"/)?.[1].replaceAll("&amp;", "&") })));
  return { total, rows: rows.map(cells => {
    if (cells.length !== columns.length) throw Error("Unexpected NANDO table");
    const row = Object.fromEntries(columns.map((c, i) => [c, cells[i].text]));
    const link = cells[columns.indexOf("name")].href ?? "";
    const id = link.match(/organizationRefeCd=([^&]+)|notifying-authorities\/(\d+)/);
    if (!row.name || !id) throw Error("NANDO row without a name or link");
    return { key: (id[1] ?? id[2]) + (row.type ? " " + row.type : ""), ...row, country: countryCode(row.country) };
  }) };
}
export function complete({ total, rows }) {
  if (rows.length !== total) throw Error(`NANDO states ${total} results, ${rows.length} were read`);
  return unique(rows);
}
/** True only if the publisher's feed is the one for this act and holds no notification. */
export function feedIsEmpty(xml, legislation = "2024/2847") {
  const title = xml.match(/<rss[^>]*>\s*<channel>\s*<title>([^<]*)<\/title>/)?.[1];
  if (!title?.includes(legislation) || !/<\/channel>\s*<\/rss>\s*$/.test(xml)) throw Error("Unexpected NANDO feed");
  return !/<(\w+:)?item\b/i.test(xml);
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const sorted = rows => [...rows].sort((a, b) => a.country < b.country ? -1 : a.country > b.country ? 1 : a.key < b.key ? -1 : 1);
/** Refuse results that point at a fault at the source rather than at progress. */
export function plausible(before, entries, version = {}, reviewed = false) {
  if (!before?.checkedAt) return;
  const old = before.version ?? {};
  if (old.sequence !== undefined) {
    if (!(version.sequence >= old.sequence) || Date.parse(version.issuedAt) < Date.parse(old.issuedAt)) throw Error("The publisher returned an older list");
    if (version.sequence === old.sequence && version.sha256 !== old.sha256) throw Error("The list changed without a new sequence number");
  }
  const was = before.entries.length, gone = before.entries.filter(e => !entries.some(x => x.key === e.key)).length;
  // A reviewer can approve a loss, never an older or silently altered list.
  if (reviewed) return;
  if ((was && !entries.length) || (gone >= 2 && gone > was / 5)) throw Error(`${gone} of ${was} entries disappeared at once. Review before use`);
}
export function changes(before, after) {
  const old = new Map(before.map(e => [e.key, e])), fresh = new Map(after.map(e => [e.key, e]));
  return [...after.filter(e => !old.has(e.key)).map(e => ({ change: "added", country: e.country, name: e.name, after: e })),
    ...before.filter(e => !fresh.has(e.key)).map(e => ({ change: "removed", country: e.country, name: e.name, before: e })),
    ...after.filter(e => old.has(e.key) && !same(old.get(e.key), e)).map(e => {
      const b = old.get(e.key), fields = [...new Set([...Object.keys(b), ...Object.keys(e)])].filter(k => !same(b[k], e[k]));
      return { change: "changed", country: e.country, name: e.name, fields, before: Object.fromEntries(fields.map(k => [k, b[k]])), after: Object.fromEntries(fields.map(k => [k, e[k]])) };
    })];
}
