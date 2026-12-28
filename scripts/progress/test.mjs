import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { sign, X509Certificate } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LISTS, assessors, changes, complete, countryCode, EU27, feedIsEmpty, nandoPage, openSigned, plausible, sha256, wallets } from "./lists.mjs";
import { message, summary, update } from "./monitor.mjs";

const now = Date.now() + 60000, type = "t", day = 86400000, iso = t => new Date(t).toISOString();
const dir = mkdtempSync(join(tmpdir(), "progress-"));
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", dir + "/k", "-out", dir + "/c", "-days", "2", "-subj", "/CN=test"], { stdio: "ignore" });
const key = readFileSync(dir + "/k"), der = new X509Certificate(readFileSync(dir + "/c")).raw;
const signers = new Set([sha256(der)]);
const token = (info = {}, list = {}) => {
  const enc = v => Buffer.from(JSON.stringify(v)).toString("base64url");
  const data = enc({ alg: "RS512", x5c: [der.toString("base64")] }) + "." + enc({ LoCW: { ListAndSchemeInformation: { ListType: type, ListSequenceNumber: 4,
    ListIssueDateTime: iso(now - day), NextUpdate: iso(now + 90 * day), ...info }, ...list } });
  return data + "." + sign("RSA-SHA512", Buffer.from(data), key).toString("base64url");
};
const wallet = (certified = false) => ({ CountryCode: "HR", WalletIdentifier: "HR-1", WalletName: [{ lang: "en", value: "HR EUDI" }],
  VersionedWalletList: [{ WalletVersion: "v0.1", WalletStatus: "http://x/active", Capabilities: [{ Function: "issuance", IsSupported: true, IsCertified: certified }, { Function: "pseudonyms", IsSupported: false, IsCertified: false }] }] });

test("only an intact list signed with a reviewed certificate is accepted", () => {
  const good = token();
  assert.equal(openSigned(good, type, { signers, now }).version.sequence, 4);
  assert.throws(() => openSigned(good, type, { now }), /not been reviewed/);
  const [h, , s] = good.split("."), other = token({ ListSequenceNumber: 5 }).split(".")[1];
  assert.throws(() => openSigned([h, other, s].join("."), type, { signers, now }), /Invalid signature/);
  assert.throws(() => openSigned(good, "other", { signers, now }), /list type/);
  assert.throws(() => openSigned(token({ NextUpdate: iso(now - 1000) }), type, { signers, now }), /expired/);
  assert.throws(() => openSigned(good, type, { signers, now: now + 10 * day }), /not valid today/);
  assert.throws(() => openSigned("<html>", type, { signers, now }), /Not a signed list/);
});
test("claimed and certified functions stay apart", () => {
  const [w] = wallets({ CertifiedWalletList: [wallet()] });
  const [v] = w.versions;
  assert.deepEqual([w.key, w.country, v.claimed, v.certified, v.functions], ["HR HR-1", "HR", ["issuance"], [], 2]);
  assert.deepEqual(wallets({}), []);
  assert.throws(() => wallets({ CertifiedWalletList: [{ CountryCode: "HR" }] }), /identifier/);
});
test("a changed format never reads as no wallets or not certified", () => {
  const w = wallet(true), broken = fn => { const x = structuredClone(w); fn(x.VersionedWalletList[0]); return { CertifiedWalletList: [x] }; };
  for (const list of [{ CandidateWalletList: [w] }, { certifiedWalletList: [w] }]) assert.throws(() => wallets(list), /Unknown part/);
  assert.throws(() => wallets({ CertifiedWalletList: null }), /Unexpected/);
  assert.throws(() => wallets({ CertifiedWalletList: [w, w] }), /Duplicate/);
  for (const fn of [v => { v.Capabilities[0].IsCertified = "true"; }, v => { delete v.Capabilities[0].IsCertified; }, v => { delete v.Capabilities[0].Function; }, v => { v.Capabilities = []; }])
    assert.throws(() => wallets(broken(fn)), /unknown format/);
  assert.throws(() => wallets(broken(v => { delete v.WalletVersion; })), /version number/);
  assert.throws(() => wallets(broken(v => { delete v.WalletStatus; })), /status/);
  const twice = structuredClone(w); twice.VersionedWalletList.push(twice.VersionedWalletList[0]);
  assert.throws(() => wallets({ CertifiedWalletList: [twice] }), /Duplicate wallet version/);
});
test("zero needs an empty feed for the same act", () => {
  const feed = (title, items = "") => `<?xml version="1.0"?><rss version="2.0"><channel><title>${title}</title>${items}</channel></rss>`;
  assert.equal(feedIsEmpty(feed("Nando: Regulation (EU) 2024/2847")), true);
  assert.equal(feedIsEmpty(feed("Nando: Regulation (EU) 2024/2847", "<item><title>x</title></item>")), false);
  for (const item of ["<item/>", "<ITEM></ITEM>", "<r:item></r:item>"]) assert.equal(feedIsEmpty(feed("Nando: Regulation (EU) 2024/2847", item)), false);
  assert.throws(() => feedIsEmpty(feed("Nando: 2014/68/EU")), /Unexpected/);
  assert.throws(() => feedIsEmpty("<rss><channel><title>2024/2847</title>"), /Unexpected/);
});
const page = (total, rows, act = "Regulation (EU) 2024/2847") => `<main><h4>Search results  (${total}) <!----></h4><app-dynamic-chip-list><span>${act}</span></app-dynamic-chip-list><table><tbody>${rows}</tbody></table></main>`;
const row = (name, id, country) => `<tr><td><a href="/x/notifying-authorities/${id}"> ${name}\n</a></td><!----><td><div>${country} </div></td></tr>`;
test("a NANDO page counts only when it is complete and filtered", () => {
  const cols = ["name", "country"];
  const [a] = complete(nandoPage(page(1, row("R&amp;D l’info", 289477, "Czech Republic")), cols));
  assert.deepEqual(a, { key: "289477", name: "R&D l’info", country: "CZ" });
  assert.deepEqual(complete(nandoPage(page(0, ""), cols)), []);
  assert.throws(() => complete(nandoPage(page(2, row("A", 1, "France")), cols)), /states 2/);
  assert.throws(() => nandoPage(page(1, row("A", 1, "France"), "All"), cols), /filter/);
  assert.throws(() => nandoPage("<main>Loading</main>", cols), /no result count/);
  assert.throws(() => nandoPage(page(1, row("A", 1, "Atlantis")), cols), /Unknown country/);
});
test("unknown formats, older lists and sudden losses are refused", () => {
  assert.deepEqual(assessors([]), []);
  assert.throws(() => assessors([{ name: "x" }]), /Review the format: name/);
  const e = k => ({ key: k, country: "FR", name: k }), many = n => Array.from({ length: n }, (_, i) => e("k" + i));
  const before = n => ({ checkedAt: "x", version: { sequence: 4, sha256: "a", issuedAt: iso(now) }, entries: many(n) }), v = { sequence: 5, sha256: "b", issuedAt: iso(now) };
  assert.throws(() => plausible(before(4), many(4), { ...v, sequence: 3 }), /older list/);
  assert.throws(() => plausible(before(4), many(4), { ...v, issuedAt: iso(now - day) }), /older list/);
  assert.throws(() => plausible(before(4), many(4), { ...v, sequence: 4 }), /without a new sequence/);
  plausible(before(4), many(4), { ...v, sequence: 4, sha256: "a" });
  for (const [had, left] of [[1, 0], [2, 0], [4, 2], [15, 8]]) assert.throws(() => plausible(before(had), many(left), v), /disappeared/);
  for (const [had, left] of [[4, 3], [15, 14], [15, 13], [0, 0]]) plausible(before(had), many(left), v);
  assert.equal(EU27.length, 27);
  assert.equal(countryCode("EL"), "GR");
});
test("versions and changes are kept, and a failure never renews the date", async () => {
  const out = mkdtempSync(join(tmpdir(), "progress-out-")), l = LISTS[1];
  const entries = (certified, version = "v0.1") => { const w = wallet(certified); w.VersionedWalletList[0].WalletVersion = version; return wallets({ CertifiedWalletList: [w] }); };
  const at = (h, reader, accept) => update(out, [l], reader, () => `2026-12-29T0${h}:00:00Z`, accept);
  const as = (sequence, rows) => async () => ({ entries: rows, version: { sequence, sha256: String(sequence).repeat(9), issuedAt: iso(now) } });
  const read = () => JSON.parse(readFileSync(join(out, l.id + ".json"))), saved = () => readdirSync(join(out, "versions")).length;
  let r = await at(1, as(4, entries(false)));
  assert.ok(r[0].first && message(r) === "");
  r = await at(2, as(4, entries(false)));
  assert.match(summary(r), /no change/);
  assert.equal(saved(), 1);
  r = await at(3, async () => { throw Error("HTTP 503"); });
  assert.equal(read().checkedAt, "2026-12-29T02:00:00Z");
  assert.equal(read().lastError.message, "HTTP 503");
  assert.match(summary(r), /Not read: HTTP 503/);
  r = await at(4, as(5, entries(true, "v0.2")));
  assert.equal(read().lastError, undefined);
  assert.match(message(r), /Croatia: HR EUDI changed \(version v0\.1, 1 of 2 functions claimed, 0 certified → version v0\.2, 1 of 2 functions claimed, 1 certified\)/);
  assert.equal(saved(), 2);
  await at(5, as(6, []));
  await at(5, as(6, []), l.id);
  await at(5, as(6, []), l.id + ":other");
  assert.match(read().lastError.message, /1 of 1 entries disappeared/);
  assert.equal(read().entries.length, 1);
  const code = l.id + ":" + "6".repeat(9);
  assert.ok(read().lastError.message.endsWith("(" + code + ")"));
  await at(6, as(4, []), l.id + ":" + "4".repeat(9));
  assert.match(read().lastError.message, /older list/);
  r = await at(6, as(6, []), code);
  assert.match(message(r), /no longer listed/);
  const history = JSON.parse(readFileSync(join(out, "history.json")));
  assert.deepEqual(history.map(h => [h.country, h.change, h.fields]), [["HR", "changed", ["versions"]], ["HR", "removed", undefined]]);
  const hostile = [{ list: l, found: [{ change: "added", country: "FR", name: "![x](http://a) @bob #1", after: {} }] }];
  assert.doesNotMatch(message(hostile).split("\n")[1], /!\[|\]\(|@b|#1|http:\//);
  assert.deepEqual(changes(entries(true), []).map(c => c.change), ["removed"]);
});
