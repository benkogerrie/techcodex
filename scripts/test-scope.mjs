import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getStatus, verifyScope } from '../src/lib/verification/scope.js';
import { records } from '../src/lib/verification/records.js';

const snapshot = '2026-12-28';
const checkedAt = snapshot + 'T02:00:00Z';
const now = Date.parse(checkedAt) + 3600000;
const unavailable = 'insufficient_evidence';
const planegg = {
  country: 'DE', registration: 'D-PL-14119-01-02', standard: 'EN 50413', site: 'Planegg',
  operation: 'measurement', quantity: 'field_strength', frequency: 40, unit: 'GHz',
};
const hamburg = {
  country: 'DE', registration: 'D-PL-12007-02-05', standard: 'EN 50413', site: 'Hamburg',
  operation: 'measurement', frequency: 400, unit: 'kHz',
};
const dortmund = {
  country: 'DE', registration: 'D-PL-12012-01-01', standard: 'EN 50665', site: 'Dortmund',
  operation: 'measurement', frequency: 6, unit: 'GHz',
};
const beverwijk = { country: 'NL', registration: 'I019', standard: 'EN 10307', site: 'Beverwijk' };
const selector = ({ country, registration }) => ({ country, registration });
const skip = (args, ...fields) => Object.fromEntries(Object.entries(args).filter(([k]) => !fields.includes(k)));

// Fresh synthetic register. Only the edition identity comes from the reviewed data.
function fixture({ country, registration }, { doc = {}, listing = {}, index = {} } = {}) {
  const r = records.find(x => x.registration === registration && x.country === country);
  const nl = country === 'NL';
  const edition = {
    sha256: r.sha256, url: r.url,
    ...(nl ? { restricted: false, review: false, start: r.validFrom, end: r.validUntil } : { documentChecked: snapshot }),
    ...doc,
  };
  const entry = {
    status: nl ? 'no_indexed_restriction_notice' : 'active',
    ...(nl ? { notices: [] } : {}),
    register: 'https://example.test/authority/' + registration,
    editions: { [r.language]: edition },
    ...listing,
  };
  return async path => {
    assert.equal(path, '/verification-data/' + country + '.json');
    return { country, snapshot, checkedAt, entries: { [registration]: entry }, ...index };
  };
}

async function check(args, expected, load = fixture(args), time = now) {
  const x = await verifyScope(args, load, time);
  assert.equal(x.result, expected, JSON.stringify({ args, expected, result: x.result, reason: x.reason }));
  assert.ok(x.reason && x.claim && x.scope && x.status.result);
  if (expected === 'verified') {
    assert.equal(x.status.result, 'verified');
    assert.ok(x.checks.length && x.checks.every(c => c.result === 'verified'));
    assert.equal(x.evidence[0].sha256, x.evidence[0].indexedSha256);
    assert.deepEqual(x.missing, []);
  }
  return x;
}

test('every reviewed row resolves to a precise source and fails closed on a changed document or unclear status', async () => {
  const keys = new Set();
  for (const r of records) {
    const key = [r.country, r.registration, r.language, r.row, r.standard, r.edition].join('/');
    assert.ok(!keys.has(key), key);
    keys.add(key);
    assert.match(r.sha256, /^[0-9a-f]{64}$/);
    const args = { ...selector(r), standard: r.standard, site: r.sites[0] };
    const x = await verifyScope(args, fixture(r), now);
    assert.ok(['verified', 'conditional'].includes(x.result), key);
    const [e] = x.evidence;
    assert.equal(e.url, r.url + '#page=' + r.page);
    assert.equal(e.legend, r.url + '#page=' + r.legendPage);
    assert.equal(e.row, r.row);
    assert.equal(e.finding, r.evidence);
    assert.equal(e.indexedSha256, r.sha256);
    assert.deepEqual(e.restrictions, r.restrictions);
    const changed = await check(args, unavailable, fixture(r, { doc: { sha256: '0'.repeat(64) } }));
    assert.ok(changed.missing.includes('matching document'));
    const blocked = await check(args, unavailable, fixture(r, { listing: { status: 'unknown' } }));
    assert.equal(blocked.status.result, unavailable);
  }
  assert.ok(keys.size >= 22);
});

test('40 GHz is inclusive in every unit. The title and interval start cannot override the upper endpoint', async () => {
  for (const [unit, frequency] of [['Hz', 4e10], ['kHz', 4e7], ['MHz', 40000], ['GHz', 40]]) {
    await check({ ...planegg, frequency, unit }, 'verified');
    await check({ ...planegg, frequency: frequency + 1, unit }, 'contradicted');
  }
  await check({ ...planegg, frequency: 30 }, 'verified');
  await check({ ...planegg, fromFrequency: 30 }, 'verified');
  for (const frequency of [60, 300]) {
    const x = await check({ ...planegg, fromFrequency: 30, frequency }, 'contradicted');
    assert.equal(x.evidence[0].page, 3);
    assert.equal(x.evidence[0].finding, 'max. 40 GHz');
    assert.equal(x.checks.find(c => c.field === 'frequency').result, 'contradicted');
  }
  await check({ ...planegg, quantity: 'flux_density', operation: 'calculation' }, 'verified');
});

test('missing information, method editions, and missing rows are different outcomes', async () => {
  for (const field of ['site', 'operation', 'quantity']) {
    const x = await check(skip(planegg, field), 'conditional');
    assert.ok(x.missing.includes(field));
  }
  await check(skip(planegg, 'frequency', 'unit'), 'conditional');
  await check(skip(planegg, 'unit'), unavailable);
  await check(skip(planegg, 'frequency'), unavailable);
  await check({ ...planegg, operation: 'simulation' }, unavailable);
  await check({ ...planegg, quantity: 'temperature' }, unavailable);
  await check({ ...planegg, site: 'Berlin' }, unavailable);
  await check({ ...planegg, edition: 'EN 50413:2019' }, 'verified');
  await check({ ...planegg, standard: 'DIN EN 50413:2020-10' }, 'verified');
  await check({ ...planegg, edition: 'DIN EN 50413:2009-08' }, unavailable);
  const x = await check({ ...planegg, standard: 'EN 50527-1' }, 'not_covered');
  assert.equal(x.next.tool, 'get_accreditation_scope');
  assert.equal(x.next.arguments.registration, planegg.registration);
});

test('Hamburg has a 400 kHz ceiling and explicit exclusions, including nested clauses', async () => {
  const limit = await check({ ...hamburg, frequency: 0.4, unit: 'MHz' }, 'conditional');
  assert.ok(limit.missing.includes('clause'));
  await check({ ...hamburg, frequency: 401 }, 'contradicted');
  await check({ ...hamburg, operation: 'calculation' }, 'contradicted');
  for (const clause of ['5.4', '5.4.2', '6', '6.10', '7']) {
    const x = await check({ ...hamburg, clause }, 'contradicted');
    assert.equal(x.checks.find(c => c.field === 'clause').result, 'contradicted');
  }
  for (const clause of ['5', '5.40', '60', '8']) await check({ ...hamburg, clause }, unavailable);
  await check({ ...hamburg, site: 'Essen' }, unavailable);
  for (const standard of ['EN 50527-1', 'EN 50499']) {
    const x = await check({ ...skip(hamburg, 'operation'), standard }, 'conditional');
    assert.ok(x.missing.includes('procedure'));
  }
});

test('Dortmund restrictions never transfer to a different standard on the same page', async () => {
  for (const standard of ['EN 50665', 'EN 62233']) {
    await check({ ...dortmund, standard }, 'verified');
    await check({ ...dortmund, standard, frequency: 6.001 }, 'contradicted');
    for (const operation of ['simulation', 'calculation'])
      await check({ ...dortmund, standard, operation }, 'contradicted');
  }
  for (const frequency of [5, 6, 9]) {
    const x = await check({ ...skip(dortmund, 'operation'), standard: 'EN 50413', frequency }, unavailable);
    assert.deepEqual(x.evidence[0].limits, []);
    assert.ok(x.missing.includes('frequency'));
  }
});

test('RvA links activity sites to the row legend. A listed site is specific to its method', async () => {
  const x = await check({ ...beverwijk, registration: 'i 019', standard: ' en  10307 ' }, 'verified', fixture(beverwijk));
  assert.equal(x.evidence[0].row, '65');
  assert.match(x.evidence[0].legend, /#page=1$/);
  assert.match(x.evidence[0].url, /#page=5$/);
  assert.ok(x.unchecked.includes('specific edition of undated reference'));
  await check({ ...beverwijk, standard: 'EN 13814' }, unavailable);
  await check({ ...beverwijk, standard: 'EN 13814', site: 'Heijningen' }, 'verified');
  await check({ ...beverwijk, edition: 'EN 10307:2001' }, unavailable);
  for (const doc of [{ review: true }, { restricted: true }, { restricted: null }, { start: null }, { end: '2027-01-01' }])
    await check(beverwijk, unavailable, fixture(beverwijk, { doc }));
  for (const listing of [{ notices: [{ label: 'Schorsingen' }] }, { notices: null }, { status: 'notice' }]) {
    const status = await getStatus(selector(beverwijk), fixture(beverwijk, { listing }), now);
    assert.notEqual(status.result, 'verified');
    await check(beverwijk, unavailable, fixture(beverwijk, { listing }));
  }
});

test('registration status is independent of scope and blocks a positive result on uncertainty', async () => {
  for (const [status, expected] of [['active', 'verified'], ['partially_suspended', 'conditional'],
    ['withdrawn', 'contradicted'], ['suspended', 'contradicted'], ['unknown', unavailable]]) {
    const load = fixture(planegg, { listing: { status } });
    const x = await getStatus(selector(planegg), load, now);
    assert.equal(x.result, expected);
    assert.equal(x.status, status);
    assert.equal(x.checkedAt, checkedAt);
    assert.equal(x.evidence[0].observed, checkedAt);
    await check(planegg, status === 'active' ? 'verified' : unavailable, load);
  }
  const load = fixture(beverwijk, { listing: { editions: {} } });
  const x = await getStatus(selector(beverwijk), load, now);
  assert.equal(x.result, 'verified');
  assert.equal(x.status, 'no_indexed_restriction_notice');
  assert.deepEqual(x.annexLanguages, []);
  await check(beverwijk, unavailable, load);
  await check(planegg, unavailable, fixture(planegg, { listing: { register: null } }));
  await check(planegg, unavailable, fixture(planegg, { index: { entries: {} } }));
});

test('snapshot day, 72-hour status window and two-day document window are checked separately', async () => {
  await check({ ...planegg, asOf: snapshot }, 'verified');
  for (const asOf of ['2026-12-27', '2026-12-29']) {
    const x = await check({ ...planegg, asOf }, 'not_covered');
    assert.equal(x.status.result, 'not_covered');
  }
  const cutoff = Date.parse(checkedAt) + 72 * 3600000;
  await check(planegg, 'verified', fixture(planegg), cutoff);
  await check(planegg, unavailable, fixture(planegg), cutoff + 1);
  await check(planegg, unavailable, fixture(planegg), Date.parse(checkedAt) - 1);
  await check(planegg, 'verified', fixture(planegg, { doc: { documentChecked: '2026-12-26' } }));
  for (const doc of [{ documentChecked: '2026-12-25' }, { documentChecked: '2026-12-29' },
    { documentChecked: null }, { url: 'https://example.test/replacement.pdf' }, { sha256: null }])
    await check(planegg, unavailable, fixture(planegg, { doc }));
});

test('DAkkS uses the UTC observation day and RvA uses Amsterdam local time including summer time', async () => {
  for (const [timestamp, utcDay, localDay] of [
    ['2026-12-27T23:30:00Z', '2026-12-27', '2026-12-28'],
    ['2026-07-14T22:30:00Z', '2026-07-14', '2026-07-15'],
  ]) {
    const time = Date.parse(timestamp) + 60_000;
    for (const [r, coherent, inconsistent] of [[planegg, utcDay, localDay], [beverwijk, localDay, utcDay]]) {
      const daily = day => fixture(r, {
        index: { checkedAt: timestamp, snapshot: day }, doc: { documentChecked: day },
      });
      await check(r, 'verified', daily(coherent), time);
      await check(r, unavailable, daily(inconsistent), time);
      assert.equal((await getStatus(selector(r), daily(inconsistent), time)).result, unavailable);
    }
  }
});

test('an annex must have been issued on or before the snapshot even if validFrom is earlier', async () => {
  for (const [day, expected] of [['2026-07-13', unavailable], ['2026-07-14', 'verified']]) {
    const timestamp = day + 'T10:00:00Z';
    const load = fixture(planegg, {
      index: { checkedAt: timestamp, snapshot: day }, doc: { documentChecked: day },
    });
    const x = await check(planegg, expected, load, Date.parse(timestamp));
    assert.equal(x.status.result, 'verified');
  }
});

test('unavailable, malformed and unsupported sources never masquerade as negative matches', async () => {
  for (const load of [async () => { throw Error('offline'); }, async () => null, async () => ({}),
    ...[{ country: 'NL' }, { snapshot: '2026-02-29' }, { checkedAt: 'bad' }].map(index => fixture(planegg, { index }))]) {
    await check(planegg, unavailable, load);
    assert.equal((await getStatus(selector(planegg), load, now)).result, unavailable);
  }
  const other = { country: 'AT', registration: 'AB1234' };
  let calls = 0;
  const never = async () => calls++;
  assert.equal((await getStatus(other, never, now)).result, 'not_covered');
  await check({ ...other, standard: 'EN 50413' }, 'not_covered', never);
  assert.equal(calls, 0);
});

test('invalid inputs are rejected before catalog access, including nulls and reversed ranges', async () => {
  let calls = 0;
  const never = async () => calls++;
  for (const bad of [null, [], {}, ...[ { registration: null }, { registration: '../' }, { country: '' },
    { asOf: '2026-02-29' }, { unexpected: true } ].map(fields => ({ ...selector(planegg), ...fields }))])
    await assert.rejects(getStatus(bad, never, now));
  for (const bad of [null, [], {}, selector(planegg), ...[
    { country: null }, { registration: null }, { standard: null }, { standard: ' ' }, { site: null },
    { frequency: null }, { unit: null }, { operation: null }, { quantity: null }, { clause: null },
    { edition: null }, { asOf: null }, { fromFrequency: null }, { fromFrequency: 41 },
    { unit: 'ghz' }, { frequency: '40' }, { frequency: -1 }, { frequency: Infinity }, { frequency: NaN },
    { frequency: 1e16 }, { operation: 'inspect' }, { clause: '5.' }, { site: 'X'.repeat(97) },
    { asOf: '2026-12-00' }, { unknown: 'value' },
  ].map(fields => ({ ...planegg, ...fields }))]) await assert.rejects(verifyScope(bad, never, now));
  assert.equal(calls, 0);
});
