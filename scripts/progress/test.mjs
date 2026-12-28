import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { sign, X509Certificate } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LISTS, assessors, changes, complete, countryCode, EU27, nandoPage, openSigned, plausible, sha256, wallets } from "./lists.mjs";
import { message, summary, update } from "./monitor.mjs";

const now = Date.parse("2026-12-29T00:00:00Z"), type = "t";
const dir = mkdtempSync(join(tmpdir(), "progress-"));
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", dir + "/k", "-out", dir + "/c", "-days", "2", "-subj", "/CN=test"], { stdio: "ignore" });
const key = readFileSync(dir + "/k"), der = new X509Certificate(readFileSync(dir + "/c")).raw;
const signers = new Set([sha256(der)]);
const token = (info = {}, list = {}) => {
  const enc = v => Buffer.from(JSON.stringify(v)).toString("base64url");
  const data = enc({ alg: "RS512", x5c: [der.toString("base64")] }) + "." + enc({ LoCW: { ListAndSchemeInformation: { ListType: type, ListSequenceNumber: 4,
    ListIssueDateTime: "2026-12-24T15:13:46Z", NextUpdate: "2027-06-23T00:00:00Z", ...info }, ...list } });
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
  assert.throws(() => openSigned(token({ NextUpdate: "2026-12-28T00:00:00Z" }), type, { signers, now }), /expired/);
  assert.throws(() => openSigned("<html>", type, { signers, now }), /Not a signed list/);
});
test("claimed and certified functions stay apart", () => {
  const [w] = wallets({ CertifiedWalletList: [wallet()] });
  assert.deepEqual([w.country, w.claimed, w.certified, w.functions], ["HR", ["issuance"], [], 2]);
  assert.deepEqual(wallets({}), []);
  assert.throws(() => wallets({ CertifiedWalletList: [{ CountryCode: "HR" }] }), /identifier/);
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
  const e = k => ({ key: k, country: "FR", name: k }), before = { checkedAt: "x", version: { sequence: 4 }, entries: ["a", "b", "c", "d"].map(e) };
  assert.throws(() => plausible(before, before.entries, { sequence: 3 }), /older list/);
  assert.throws(() => plausible(before, [e("a")], { sequence: 5 }), /disappeared/);
  plausible(before, before.entries.slice(1), { sequence: 5 });
  assert.equal(EU27.length, 27);
  assert.equal(countryCode("EL"), "GR");
});
test("versions and changes are kept, and a failure never renews the date", async () => {
  const out = mkdtempSync(join(tmpdir(), "progress-out-")), l = LISTS[1];
  const entries = certified => wallets({ CertifiedWalletList: [wallet(certified)] });
  const at = (h, reader) => update(out, [l], reader, () => `2026-12-29T0${h}:00:00Z`);
  const read = () => JSON.parse(readFileSync(join(out, l.id + ".json")));
  let r = await at(1, async () => ({ entries: entries(false), version: { sequence: 4, sha256: "aaaaaaaa1" } }));
  assert.ok(r[0].first && message(r) === "");
  r = await at(2, async () => ({ entries: entries(false), version: { sequence: 4, sha256: "aaaaaaaa1" } }));
  assert.match(summary(r), /no change/);
  assert.equal(readdirSync(join(out, "versions")).length, 1);
  r = await at(3, async () => { throw Error("HTTP 503"); });
  assert.equal(read().checkedAt, "2026-12-29T02:00:00Z");
  assert.equal(read().lastError.message, "HTTP 503");
  assert.match(summary(r), /Not read: HTTP 503/);
  r = await at(4, async () => ({ entries: entries(true), version: { sequence: 5, sha256: "bbbbbbbb2" } }));
  assert.equal(read().lastError, undefined);
  assert.match(message(r), /Croatia: HR EUDI changed \(certified functions 0 → 1\)/);
  assert.equal(readdirSync(join(out, "versions")).length, 2);
  const history = JSON.parse(readFileSync(join(out, "history.json")));
  assert.deepEqual(history.map(h => [h.country, h.change, h.fields]), [["HR", "changed", ["certified"]]]);
  assert.deepEqual(changes(entries(true), []).map(c => c.change), ["removed"]);
});
