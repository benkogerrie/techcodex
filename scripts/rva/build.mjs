// Offline static export. The Worker never imports the snapshots.
import fs from "node:fs";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { words, bucket, stride, compactLabelKeys } from "../../src/lib/rva/terms.mjs";
import { partKeys } from "../../src/lib/rva/parts.mjs";
import { resolveSites } from "./sites.mjs";
const source = process.argv[2] || "data/rva";
const target = process.argv[3] || "public/rva-data";
const { documents, parts, date } = JSON.parse(
  fs.readFileSync(source + "/manifest.json"),
);
const read = name => JSON.parse(fs.readFileSync(source + "/" + name + ".json"));
const regs = read("register");
const summary = read("summary");
const changes = read("changes");
// L099 (Dutch), p. 6, row 122 breaks the last letter onto its own line.
// Keep the original extraction intact for the next refresh and comparison.
const qlipIssue="017a218355c4d6a0d10072c8769d53cb9630b07fb719f6e1de3cf24788bc58c8";
const joinProduct = text => text.replace(/\bzuigelingenvoedin g\b/g,"zuigelingenvoeding");
for(const e of changes) if(e.registration==="L099" && e.hash===qlipIssue){
  e.examplesAdded=e.examplesAdded.map(joinProduct);
}
if (date !== summary.date || documents.length !== summary.editions ||
    regs.length !== summary.registrations || summary.withAnnex !== regs.filter(r=>r.scope_pdf_urls.length).length)
  throw Error("Inconsistent RvA snapshot");
const directory = new Map(regs.map((r) => [r.registration_number, r]));
const lookup = Array.from({ length: 512 }, () => Object.create(null));
const catalog = [];
const siteGroups = {};
const seen = new Set();
fs.mkdirSync(target, { recursive: true });
function save(name, value) {
  const json = JSON.stringify(value);
  if (Buffer.byteLength(json) > 20000000)
    throw Error("Oversized asset " + name);
  fs.writeFileSync(target + "/" + name + ".json", json);
}
for (const [file, hash] of parts) {
  const bytes = fs.readFileSync(source + "/" + file);
  if (createHash("sha256").update(bytes).digest("hex") !== hash)
    throw Error(file);
  for (const line of gunzipSync(bytes).toString().trimEnd().split("\n")) {
    const rows = JSON.parse(line);
    const id = catalog.length;
    const d = documents[id];
    if(d.reg==="L099" && d.sha256===qlipIssue){
      for(const row of rows) if(row[0]===6 && row[2][0]==="122")row[2]=row[2].map(joinProduct);
    }
    const r = directory.get(d.reg);
    const tag = d.reg + "-" + d.lang;
    if (
      !r?.scope_pdf_urls.some(
        (p) => p.lang === d.lang && p.url_without_cache_buster === d.url,
      ) ||
      seen.has(tag) ||
      !rows.length ||
      rows.length >= stride ||
      rows.length !== d.entries ||
      new Set(rows.map((row) => row[0])).size !== d.pages
    )
      throw Error(tag);
    seen.add(tag);
    const standards = new Set();
    const { groups, byRow } = resolveSites(d, rows);
    if (groups.length) siteGroups[id] = groups;
    rows.forEach(([page, labels, cells, location, extra], i) => {
      const text = [...cells, ...extra].join(" ");
      const tokens = new Set(words(text));
      for (const key of compactLabelKeys(cells)) tokens.add(key);
      for (const key of partKeys(cells)) tokens.add(key);
      const places = byRow.get(i)?.map(s => s.place).join(" ");
      for (const w of words(places || location || r.postal_code_city || ""))
        tokens.add("site:" + w);
      for (const term of tokens) {
        (lookup[bucket(term)][term] ??= []).push(id * stride + i);
      }
      if (cells.length)
        for (const ref of cells
          .join(" ")
          .matchAll(
            /\b(?:(?:nen|EN|iso|iec|brl|astm|din|npr|nvl|as|cen|nvn)[\s\/-]*)+\d{3,6}(?:-\d+)?\b/gi,
          )) {
          standards.add(
            ref[0]
              .replace(/^en (?=NEN|ISO|EN|BRL)/, "")
              .toUpperCase()
              .replace(/[- /]+(?=[A-Z]|\d{3,})/g, " "),
          );
        }
    });
    save(tag, { ...d, rows, standards: [...standards].sort() });
    const { keywordPages, emptyPages, reviewPages, siteLegend, ...meta } = d;
    const extensions = r.status_events
      .flatMap((event) => event.lines)
      .map((s) => s.match(/verlengd tot (\d{2})-(\d{2})-(\d{4})/i))
      .filter(Boolean)
      .map((m) => m[3] + "-" + m[2] + "-" + m[1]);
    const through = [d.end, d.extendedUntil, ...extensions]
      .filter(Boolean)
      .sort()
      .at(-1);
    catalog.push({
      ...meta,
      through,
      name: r.organization_name,
      discipline: r.discipline,
      city: r.postal_code_city,
      detail: r.rva_detail_url,
      events: r.status_events,
      restricted: r.status_events.some(e=>["Schorsingen","Intrekkingen"].includes(e.label)
        && !/deel van de scope/i.test(e.lines.join(" "))),
      review: !!(
        reviewPages.length ||
        emptyPages.length ||
        !d.start ||
        through <= date ||
        d.start > date
      ),
      primary: r.scope_pdf_urls[0].lang === d.lang,
    });
  }
}
if (
  catalog.length !== documents.length ||
  (
    seen.size !== regs.reduce((n, r) => n + r.scope_pdf_urls.length, 0))
)
  throw Error("Incomplete scope snapshot");
save("catalog", { date, documents: catalog, siteGroups });
save("changes", { ...summary, changes });
lookup.forEach((v, i) => save("terms-" + i, v));
console.log(
  "RvA documents:",
  catalog.length,
  "indexed terms:",
  lookup.reduce((n, v) => n + Object.keys(v).length, 0),
);
