import { test } from "node:test";
import assert from "node:assert/strict";
import { getChanges } from "../src/lib/verification/changes.js";

const de = "D-PL-14119-01-02";
const nl = { country: "NL" };
const event = (registration, observed) => ({ registration, observed, kind: "suspension", source: "https://example.test/" });
const notices = [{ registration: "L111", kind: "withdrawal" }];
const checkedAt = "2026-12-28T10:00:00+00:00";
const changes = [
  event("L111", "2026-12-27T00:01:00+01:00"),
  event("L112", "2026-12-27T12:00:00Z"),
  event("L111", "2026-12-28T00:01:00Z"),
];
const load = async path => {
  assert.equal(path, "/rva-data/changes.json");
  return { changes, checkedAt, notices };
};

test("filter UTC days, preserve evidence and keep notices separate", async () => {
  const x = await getChanges({ ...nl, registration: "l 111", from: "2026-12-26", to: "2026-12-26" }, load);
  assert.equal(x.result, "observed");
  assert.deepEqual(x.changes, [changes[0]]);
  assert.deepEqual(x.currentNotices.items, notices);
  assert.equal(x.retention.earliestObserved, "2026-12-26T23:01:00.000Z");
  const y = await getChanges({ ...nl, registration: "L111", from: "2026-12-27", to: "2026-12-27" }, load);
  assert.equal(y.result, "none_observed");
  assert.equal(y.currentNotices.total, 1);
  assert.deepEqual(y.changes, []);
});

test("pagination is newest first, past last page preserves hit count", async () => {
  const first = await getChanges({ ...nl, limit: 2 }, load);
  assert.deepEqual(first.changes, [changes[2], changes[1]]);
  assert.equal(first.nextOffset, 2);
  const last = await getChanges({ ...nl, offset: first.nextOffset }, load);
  assert.equal(last.total, 3);
  assert.equal(last.nextOffset, null);
  const end = await getChanges({ ...nl, offset: 3 }, load);
  assert.equal(end.result, "observed");
  assert.equal(end.changes.length, 0);
});

test("DAkkS country notice count cannot be read as a registration notice", async () => {
  const x = await getChanges({ country: "DE", registration: de }, async path => {
    assert.equal(path, "/dakks-data/changes.json");
    return { checkedAt, changes: [event(de, checkedAt)], notices: 182 };
  });
  assert.equal(x.total, 1);
  assert.equal(x.currentNotices.countryTotal, 182);
  assert.equal(x.currentNotices.items, null);
  assert.equal(x.retention.cap, null);
});

test("empty, malformed, unavailable, out of range and truncated history cannot prove no change", async () => {
  const empty = await getChanges(nl, async () => ({ checkedAt, changes: [], notices }));
  assert.equal(empty.result, "unknown");
  assert.equal(empty.currentNotices.total, 1);
  for (const feed of [null, {}, { checkedAt, changes: [{}] }, { checkedAt, changes: [event("L111", "2026-02-31T01:02:03Z")] }])
    assert.equal((await getChanges(nl, async () => feed)).total, null);
  assert.equal((await getChanges(nl, async () => { throw Error("offline"); })).result, "unknown");
  for (const query of [{ from: "2026-12-29" }, { to: "2026-12-25" }])
    assert.equal((await getChanges({ ...nl, ...query }, load)).result, "unknown");
  const x = await getChanges({ ...nl, registration: "K103" }, async () => ({
    checkedAt, changes: Array(2000).fill(changes[0]), notices,
  }));
  assert.equal(x.retention.atCap, true);
  assert.equal(x.result, "unknown");
  assert.equal(x.currentNotices.total, 0);
});

test("invalid filters are rejected before any load", async () => {
  let calls = 0;
  for (const bad of [null, {}, { country: "BE" }, ...[
    { from: "2026-02-29" }, { to: "2026-01-32" }, { from: "2025-01-01", to: "2024-12-31" },
    { limit: 31 }, { limit: 0 }, { limit: "1" }, { offset: -1 }, { offset: 2.5 },
    { registration: de }, { registration: null }, { random: 1 },
  ].map(x => ({ ...nl, ...x }))])
    await assert.rejects(getChanges(bad, async () => calls++));
  assert.equal(calls, 0);
});
