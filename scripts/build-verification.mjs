// Build after both national snapshots. No network on build or on user queries.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { records } from '../src/lib/verification/records.js';
import { ruleSchema } from '../src/lib/verification/rules.js';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const nl = read('public/rva-data/catalog.json');
const de = read('public/dakks-data/catalog.json');
const nls = read('data/rva/summary.json');
const des = read('data/dakks/summary.json');
const german = JSON.parse(gunzipSync(readFileSync('data/dakks/registry.json.gz')));
const daily = new Set(read('scripts/dakks/daily-editions.json'));
for (const r of records.filter(r=>r.country==='DE'))
  assert.ok(daily.has(r.registration+'-'+r.language),'Reviewed edition must be monitored daily: '+r.registration);
const index = { NL: Object.create(null), DE: Object.create(null) };
const samples = { NL: nl.date, DE: de.checkedAt.slice(0,10) };
const checked = { NL: nls.checkedAt, DE: des.checkedAt };
assert.equal(nls.date, nl.date);
assert.equal(des.checkedAt, de.checkedAt);
for (const r of read('data/rva/register.json')) {
  const events = r.status_events.filter(e => ['Schorsingen','Intrekkingen'].includes(e.label));
  index.NL[r.registration_number] = {
    status: events.length ? 'notice' : 'no_indexed_restriction_notice',
    register: r.rva_detail_url, notices: events, editions: {}
  };
}
for (const d of nl.documents) {
  index.NL[d.reg].editions[d.lang] = {
    sha256:d.sha256, start:d.start, end:d.end, through:d.through, url:d.url,
    review:d.review, restricted:d.restricted
  };
}
const labels = { A:'active', T:'partially_suspended', R:'suspended', Z:'withdrawn' };
for (const r of german) {
  index.DE[r.reg] = {
    status:labels[r.status] ?? 'unknown',
    register:'https://www.dakks.de/de/akkreditierte-stelle.html?id='+r.reg,
    editions:{}
  };
}
for (const d of de.catalog) {
  if (d.pages) index.DE[d.reg].editions[d.lang] = {
    sha256:d.sha256, documentChecked:d.documentChecked, url:d.url
  };
}
mkdirSync('public/verification-data', {recursive:true});
for (const country of ['NL','DE']) {
  const entries = index[country];
  assert.equal(Object.keys(entries).length, country === 'NL' ? nls.registrations : des.registrations);
  for (const r of Object.values(entries)) for (const d of Object.values(r.editions))
    assert.match(d.sha256, /^[0-9a-f]{64}$/);
  // One bounded fetch per country, even for mixed batches.
  writeFileSync('public/verification-data/'+country+'.json',
    JSON.stringify({country, checkedAt:checked[country], snapshot:samples[country], entries}));
}
const coverage = records.map(r=>{
  const entry = index[r.country][r.registration];
  const d = entry?.editions[r.language];
  const {country,registration,standard,edition,sites,activity,page,row,language,reviewedAt} = r;
  return {country,registration,standard,edition,sites,activity,page,row,language,reviewedAt,
    reviewedRevisionMatches:!!d && r.sha256 === d.sha256 && r.url === d.url,
    source:r.url+'#page='+r.page};
});
const out = {
  version:1, checkedAt:checked, snapshot:samples,
  scope:'Selected references only. Matching revisions still require a status and restriction check. An absent row establishes no exclusion.',
  instructions:'Use verify_accreditation_scope for a specific annex claim, get_accreditation_status for snapshot notices, verify_claim for rule dates and exceptions and verify_batch for grouped claims.',
  rules:ruleSchema.properties.rule.enum, records:coverage,
  sources:'https://github.com/benkogerrie/techcodex/blob/main/docs/verification-sources.md',
  documentation:'https://github.com/benkogerrie/techcodex/blob/main/docs/verification.md',
};
writeFileSync('public/verification.json',JSON.stringify(out));
console.log('Verification records:',coverage.length,'requiring revision review:',coverage.filter(r=>!r.reviewedRevisionMatches).length);

// Isolated failure lab. Never run on main. Do not merge this QA branch.
if (process.env.CF_PAGES_BRANCH === 'qa/evidence-failure-ac99286') {
  const nlPath = 'public/verification-data/NL.json';
  const dePath = 'public/verification-data/DE.json';
  const a = read(nlPath), b = read(dePath);
  a.checkedAt = '2026-12-01T10:00:00Z';
  a.snapshot = '2026-12-01';
  b.entries['D-PL-14119-01-02'].editions.DE.sha256 = 'f'.repeat(64);
  delete b.entries['D-PL-12007-02-05'].status;
  writeFileSync(nlPath,JSON.stringify(a));
  writeFileSync(dePath,JSON.stringify(b));
  writeFileSync('public/robots.txt','User-agent: *\nDisallow: /\n');
}
