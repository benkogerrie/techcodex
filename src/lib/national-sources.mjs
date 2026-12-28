import { createHash } from "node:crypto";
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
  PL:"bip.pca.gov.pl", HU:"nah.gov.hu", LT:"db.nab.lt",
};
// These three editions are the reviewed method pins in scripts/eu/official/pl.py.
// The authority rotates the storage paths even when the document is unchanged.
const pcaMethods = {
  "AB 342": ["dc99d3f77ebb41e7e217fb0f0f50c0a2b09cc8ece5ed4582b8ff3f1eee5ebb1f", 2],
  "AB 792": ["ede86667be111cacd2348ea4cba22b688f472f0f45a317156e0692700fab6191", 5],
  "AB 1869": ["10b9752c2a8eef9296cddacfd6dfbf5c4f725b20e55036e5a6ff70ac469b688d", 2],
};
function pcaProfile(reg){
  if(!/^(AB|AP) [0-9]{3,4}$/.test(reg))throw Error("Invalid PCA number "+reg);
  const section=reg.startsWith("AB")?"badawcze":"wzorcujace";
  return "https://bip.pca.gov.pl/wykazy-i-archiwa/akredytacje-aktywne/laboratoria-"+section+"/"+encodeURIComponent(reg)+",podmiot.html";
}

function validateLinks(code,record){
  const links=record.officialLinks ?? [];
  if(!Array.isArray(links) || new Set(links.map(l=>l.url)).size!==links.length)throw Error("Duplicate source link "+code);
  for(const entry of links){
    const u=new URL(entry.url);
    // The Lithuanian open-data authority links to an HTTP register. Keep an
    // allowlist of these two exact destinations and a visible transport notice.
    const transport=code==="LT" ? /^http:\/\/db\.nab\.lt\/ais\/(document|accreditation)\/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(entry.url)
        && (entry.kind==="profile" ? u.pathname==="/ais/accreditation/"+record.authorityId : entry.kind==="document" && u.pathname.startsWith("/ais/document/")) : secure(entry.url);
    if (code==="PL" && entry.kind==="profile"){
      if(entry.url!==pcaProfile(record.reg) || entry.url!==record.link || (record.evidence && record.evidence!==entry.url) ||
         entry.check!=="listed" || !dated(entry.documentCheckedAt) || !/^[a-f0-9]{64}$/.test(entry.documentHash) ||
         (record.rows.length && (entry.documentPage!==pcaMethods[record.reg]?.[1] ||
           entry.documentHash!==pcaMethods[record.reg]?.[0] || record.documentHash!==entry.documentHash)))
        throw Error("Invalid PCA profile or document evidence "+record.reg);
    } else if (code==="PL" || code==="HU"){
      const validPath=code==="PL" ?
        /^\/storage\/file\/e-accreditations\/\d{4}\/\d{2}\/\d{2}\/[a-f0-9]{32}\/(AB|AP)%20\d{3,4}\.pdf$/.test(u.pathname) &&
          decodeURIComponent(u.pathname.split("/").at(-1))===record.reg+".pdf" :
        /^\/admin\/staticmedia\/Reszletezo_okiratok\/[A-Za-z0-9._%-]+\.pdf$/.test(u.pathname);
      if(!validPath || u.search || u.hash || entry.kind!=="annex" || !/^[a-f0-9]{64}$/.test(entry.documentHash))
        throw Error("Invalid reviewed annex "+record.reg);
    }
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
    const key = reg?.toUpperCase().replace(/\s/g,"") + (code==="IT" ? "|" + (record.siteCode ?? "A") : "");
    if ((record.sourceKind!=null && (!["IT","ES","FR"].includes(code) || !["annex","certificate","profile","decision","document"].includes(record.sourceKind))) ||
        (record.siteCode!=null && (code!=="IT" || !/^[A-Z]$/.test(record.siteCode))) ||
        (record.checkedAt && !dated(record.checkedAt)) || (record.category && !string(record.category)) ||
        (record.restricted && !string(record.status)) || !string(reg) || !string(name) || typeof city !== "string" || !secure(link) ||
        (evidence && !secure(evidence)) || !Array.isArray(rows) || !rows.every(string) ||
        seen.has(key)) throw Error("Check national reference " + code + " " + reg);
    validateLinks(code,record);
    seen.add(key);
  }
  return source;
}
// Do not carry reviewed documents across changes in identity or restrictions.
// A method remains searchable only when separately supported by a scoped row.
export function attachAnnexes(data, annexes){
  const code=data.code;
  const byId=new Map(data.records.map(r=>[r.reg,r]));
  const seen=new Set();
  for(const [reg,signature,url,checkedAt,documentHash] of annexes){
    if(seen.has(reg) || !/^[A-Za-z0-9_-]{22}$/.test(signature))throw Error("Check annex binding "+reg);
    seen.add(reg);
    const r=byId.get(reg);
    if(!r || r.restricted || r.rows.length || Date.parse(data.checkedAt)>Date.parse(checkedAt))continue;
    const hash=createHash("sha256").update(JSON.stringify([code,reg,r.name,r.link])).digest("base64url").slice(0,22);
    if(hash!==signature)continue;
    (r.officialLinks??=[]).push({kind:"annex",check:"opened",url,checkedAt,documentHash,
      note:"Registration and holder terms checked in the PDF. Verify status, methods and site with the authority."});
  }
  return data;
}
export function applyPolishNotices(data, notices){
  const found=new Map(data.records.map(r=>[r.reg,r]));
  const seen=new Set();
  for(const entry of notices){
    const {reg,url,checkedAt,sha256}=entry;
    const r=found.get(reg);
    if(!r)continue; // The active directory no longer contains this number.
    if(seen.has(reg)||!entry.notices.length)throw Error("Check partial suspension "+reg);
    seen.add(reg);
    const periods=entry.notices.map(({start,end,pages})=>{
      if(!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) ||
        start>checkedAt.slice(0,10) || end<checkedAt.slice(0,10) ||
        !pages.length || !pages.every(n=>Number.isSafeInteger(n)&&n>0))throw Error("Check PCA notice period");
      return start+" to "+end+" (p. "+pages.join(", ")+")";
    });
    // Preserve the official profile for exact-number checks, but never turn
    // a partially suspended row into affirmative method evidence.
    const profile=r.rows.length?r.evidence:r.link;
    const signature=createHash("sha256").update(JSON.stringify(["PL",reg,r.name,profile])).digest("base64url").slice(0,22);
    if(!profile || !secure(profile) || new URL(profile).host!=="bip.pca.gov.pl" ||
       !profile.endsWith("/"+encodeURIComponent(reg)+",podmiot.html") || signature!==entry.signature ||
       !dated(checkedAt) || !dated(data.checkedAt) || Date.parse(data.checkedAt)>Date.parse(checkedAt))
      throw Error("Confirm the PCA registration before applying the notice");
    r.link=profile;
    delete r.evidence;
    r.restricted=true;
    r.rows=[];
    r.status="PCA reports a partial suspension "+periods.join(" / ")+". The restriction applies to marked activities only. Check the current annex.";
    r.officialLinks=[{kind:"annex",url,checkedAt,check:"opened",documentHash:sha256,note:"See the marked activities and dates in the original document."}];
  }
  if(seen.size) data.scope+=" "+seen.size+" entries with a recorded partial suspension are available by exact number only.";
  return data;
}

// Validate the historical PDF references before switching the public route.
// Keep each digest and original review date separate from the profile listing.
function routePcaProfiles(data){
  for(const r of data.records){
    const profile=r.rows.length?r.evidence:r.link;
    if(profile!==pcaProfile(r.reg))throw Error("Check PCA profile "+r.reg);
    const annex=r.officialLinks?.[0];
    if(annex && (r.officialLinks.length!==1 || annex.kind!=="annex" || r.rows.length))
      throw Error("Review overlapping PCA document evidence "+r.reg);
    let documentHash=annex?.documentHash, documentPage;
    if(r.rows.length){
      const pin=pcaMethods[r.reg], doc=new URL(r.link);
      if(!pin || doc.hash!=="#page="+pin[1] || (r.documentHash && r.documentHash!==pin[0]))throw Error("Review PCA method edition "+r.reg);
      [documentHash,documentPage]=pin;
      doc.hash="";
      validateLinks("PL",{...r,officialLinks:[{kind:"annex",url:doc.href,documentHash,checkedAt:data.checkedAt,check:"opened"}]});
      r.link=profile;
      r.documentHash=documentHash;
    }
    if(!documentHash)continue;
    const documentCheckedAt=annex?.checkedAt ?? data.checkedAt;
    const page=documentPage ? " See page "+documentPage+" of that edition." : "";
    r.officialLinks=[{kind:"profile",url:profile,check:"listed",checkedAt:r.restricted?documentCheckedAt:data.checkedAt,
      documentHash,documentCheckedAt,documentPage,
      note:"Open the numbered annex on the PCA profile. The digest identifies the reviewed PDF."+page+" Check the edition and any restrictions before use."}];
  }
  data.scope+=" PCA links lead to registration profiles. Document hashes refer to the dated annex checks.";
}

export function readNational(code) {
  if (!additional.includes(code)) return null;
  const raw = readFileSync("data/eu/official/" + code.toLowerCase() + ".json", "utf8");
  const data=JSON.parse(raw);
  if(code==="PL")applyPolishNotices(data,JSON.parse(readFileSync("data/eu/review/pl-limits.json","utf8")));
  if(["PL","HU"].includes(code))attachAnnexes(data,JSON.parse(readFileSync("data/eu/review/"+code.toLowerCase()+"-annexes.json","utf8")));
  if(["PL","CZ","LT","SK"].includes(code)){
    const notices=JSON.parse(readFileSync("data/eu/review/notices.json","utf8"));
    const allowed={PL:"bip.pca.gov.pl",CZ:"www.cai.cz",LT:"data.gov.lt",SK:"ais.snas.sk"};
    if(!dated(notices.checkedAt))throw Error("Undated status review");
    const rows=notices.authorities[code];
    const current=new Set(data.records.map(r=>r.reg));
    if(new Set(rows.map(n=>n.reg)).size!==rows.length)throw Error("Repeated notice");
    for(const n of rows)if(!string(n.status)||!string(n.reg)||!secure(n.source)||new URL(n.source).host!==allowed[code])
      throw Error("Invalid status notice "+code);
    // These are dated notices, never new registration or method results.
    data.notices=rows.filter(n=>!current.has(n.reg)).map(n=>({...n,checkedAt:notices.checkedAt}));
  }
  if(code==="PL"){
    validateSource(code,data);
    routePcaProfiles(data);
  }
  return validateSource(code, data);
}
export function nationalSummary(data) {
  const { records, checkedAt, extent, source, terms, basis, scope } = data;
  return { extent, checkedAt, source, terms, basis, scope, attribution:data.attribution, dataset:data.dataset,
    noticeCount:data.notices?.length??0, hasCategories:records.some(r=>r.category), registrations: records.length, distinctNumbers: new Set(records.map(r=>r.reg)).size, restrictedCount: records.filter(r=>r.restricted).length,
    linkedTargets: new Set(records.flatMap(r=>(r.officialLinks??[]).map(l=>l.url))).size,
    references: records.reduce((n,r) => n + r.rows.length,0),
    withDetails: records.filter(r=>r.rows.length).length,
    path: "/eu-data/official-" + data.code.toLowerCase() + ".json",
  };
}
