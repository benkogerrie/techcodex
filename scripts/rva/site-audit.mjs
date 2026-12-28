// Both language editions. A resolved code is evidence for discovery, not
// independent confirmation of the activity, date, restriction or status.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { resolveSites } from "./sites.mjs";

const read = path => JSON.parse(readFileSync(path, "utf8"));
const sha = value => createHash("sha256").update(value).digest("hex");
const { documents, parts } = read("data/rva/manifest.json");
const previous = process.argv[2] && read(process.argv[2]);
if (previous) {
  assert.deepEqual(previous.parts, parts, "Only compare evidence over the same extracted records");
  assert.equal(previous.documents.length, documents.length);
}
const counts = { columns: 0, atExtraction: 0, fromLegend: 0, unresolved: 0, empty: 0 };
const sample = [];
const affected = new Set();
let next = 0;
for (const [file, digest] of parts) {
  const raw = readFileSync("data/rva/" + file);
  assert.equal(sha(raw), digest);
  for (const line of gunzipSync(raw).toString().trimEnd().split("\n")) {
    const doc = documents[next];
    const prior = previous?.documents[next];
    next++;
    const rows = JSON.parse(line);
    const { byRow } = resolveSites(doc, rows);
    if (prior) {
      for (const field of ["reg","lang","sha256","pages"]) assert.equal(doc[field], prior[field]);
    }
    const before = prior && resolveSites(prior, rows).byRow;
    rows.forEach(([page, labels, fields, address], index) => {
      const column = labels.findIndex(s => /^(locati|site)/i.test(s));
      if (column < 0) return;
      counts.columns++;
      const sites = byRow.get(index);
      if (before?.has(index)) assert.deepEqual(sites, before.get(index));
      if (!fields[column]) {
        assert.ok(!sites && !address);
        counts.empty++;
      } else if (address) counts.atExtraction++;
      else if (!sites) counts.unresolved++;
      else {
        counts.fromLegend++;
        if (before && !before.has(index)) {
          const { reg, lang, url } = doc;
          affected.add(reg);
          const rank = sha(["de61ed5+sample45", reg, lang, index].join("|"));
          sample.push({ rank, reg, lang, index, page, url, codes: fields[column], sites });
        }
      }
    });
  }
}
assert.equal(next, documents.length);
const result = { ...counts, resolved: counts.atExtraction + counts.fromLegend };
if (previous) {
  result.additional = sample.length;
  result.registrationsWithAdditions = affected.size;
  result.sample = sample.sort((a,b) => a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0).slice(0,60);
}
console.log(JSON.stringify(result, null, 2));
