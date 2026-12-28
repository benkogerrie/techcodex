import { readFileSync } from "node:fs";

// These datasets are separate from the six scheduled national feeds.
// Their coverage is declared by each source, never inferred from row counts.
export const additional = ["IT","FR","ES","CZ","DK","FI","HU","IE","LT","PL","SK"];
const string = value => typeof value === "string" && value.trim().length > 0;
const secure = url => {
  const u = new URL(url);
  return u.protocol === "https:" && !u.username && !u.password;
};

const dated = value => string(value) && Number.isFinite(Date.parse(value)) && /(Z|[+-]\d\d:\d\d)$/.test(value);
const linkHosts={
  ES:"www.juntadeandalucia.es", FR:"tools.cofrac.fr", CZ:"www.cai.cz", DK:"registry.danak.dk",
  PL:"bip.pca.gov.pl", LT:"db.nab.lt",
};
function validateLinks(code,record){
  const links=record.officialLinks ?? [];
  if(!Array.isArray(links) || new Set(links.map(l=>l.url)).size!==links.length)throw Error("Duplicate source link "+code);
  for(const entry of links){
    const u=new URL(entry.url);
    // The Lithuanian open-data authority links to an HTTP register. Keep an
    // allowlist of these two exact destinations and a visible transport notice.
    const transport=code==="LT" ? /^http:\/\/db\.nab\.lt\/ais\/(document|accreditation)\/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(entry.url)
        && (entry.kind==="profile" ? u.pathname==="/ais/accreditation/"+record.authorityId : entry.kind==="document" && u.pathname.startsWith("/ais/document/")) : secure(entry.url);
    if (!transport || u.host!==linkHosts[code] || !dated(entry.checkedAt) ||
        !["profile","certificate","document","decision","annex"].includes(entry.kind) ||
        !["opened","listed"].includes(entry.check) ||
        (code==="FR" && entry.url!=="https://tools.cofrac.fr/annexes/sect4/"+record.reg+".pdf") ||
        (code==="ES" && !entry.url.startsWith("https://www.juntadeandalucia.es/sites/default/files/")))
        throw Error("Unexpected source link "+code+" "+record.reg);
  }
}
export function validateSource(code, source) {
  const { checkedAt, extent, records } = source;
  if (code !== source.code || !additional.includes(code) ||
    !["sample","directory","full"].includes(extent) || !string(source.scope) ||
    !string(source.basis) || !secure(source.terms) || !secure(source.source) ||
    !dated(checkedAt) ||
    (source.dataset && (!secure(source.dataset.url) || !dated(source.dataset.checkedAt))) ||
    !Array.isArray(records) || !records.length) throw Error("Invalid source " + code);
  const seen = new Set();
  for (const record of records) {
    const {reg,name,city,link,rows,evidence} = record;
    const key = reg?.toUpperCase().replace(/\s/g,"");
    if ((record.siteCode!=null && (code!=="IT" || !/^[A-Z]$/.test(record.siteCode))) ||
        (record.checkedAt && !dated(record.checkedAt)) || (record.category && !string(record.category)) ||
        (record.restricted && !string(record.status)) || !string(reg) || !string(name) || typeof city !== "string" || !secure(link) ||
        (evidence && !secure(evidence)) || !Array.isArray(rows) || !rows.every(string) ||
        seen.has(key)) throw Error("Check national reference " + code + " " + reg);
    validateLinks(code,record);
    seen.add(key);
  }
  return source;
}
export function readNational(code) {
  if (!additional.includes(code)) return null;
  const raw = readFileSync("data/eu/official/" + code.toLowerCase() + ".json", "utf8");
  return validateSource(code, JSON.parse(raw));
}
export function nationalSummary(data) {
  const { records, checkedAt, extent, source, terms, basis, scope } = data;
  return { extent, checkedAt, source, terms, basis, scope, attribution:data.attribution, dataset:data.dataset,
    hasCategories:records.some(r=>r.category), registrations: records.length, restrictedCount: records.filter(r=>r.restricted).length,
    linkedTargets: new Set(records.flatMap(r=>(r.officialLinks??[]).map(l=>l.url))).size,
    references: records.reduce((n,r) => n + r.rows.length,0),
    withDetails: records.filter(r=>r.rows.length).length,
    path: "/eu-data/official-" + data.code.toLowerCase() + ".json",
  };
}
