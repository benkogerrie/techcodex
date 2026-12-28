// Build an independent link directory from publisher references already in the
// reviewed country snapshots. No external calls, competitor files or search guesses.
import { readFileSync } from "node:fs";
import { additional } from "../../src/lib/national-sources.mjs";
const read = file => JSON.parse(readFileSync("public/"+file+".json","utf8"));

export function sourceLinks(countries) {
  const links=[], seen=new Map(), targets=new Set();
  function add(country,reg,url,kind,checkedAt,check="listed",siteCode){
    if (!url) return;
    const dest=new URL(url);
    if ((dest.protocol!=="https:" && !(country==="LT" && dest.origin==="http://db.nab.lt")) ||
      dest.password || dest.username || !reg || !checkedAt || !Number.isFinite(Date.parse(checkedAt))) throw Error("Invalid link "+country+" "+reg);
    // Page references do not make a new document. Keep the original fragment for readers.
    dest.hash="";
    const key=country+" "+reg+" "+dest.href;
    if (seen.has(key)){
      const previous=seen.get(key);
      if(siteCode && !previous.sites?.includes(siteCode))(previous.sites??=[]).push(siteCode);
      return;
    }
    targets.add(dest.href);
    const row={country,reg,url,kind,check,checkedAt};
    if(siteCode)row.sites=[siteCode];
    links.push(row);seen.set(key,row);
  }
  const stamp=key=>read(key+"-data/changes").checkedAt;
  const nl=read("rva-data/catalog"), nlDate=stamp("rva");
  for (const r of nl.documents){
    if (r.restricted || r.through<=nl.date || (r.start && r.start>nl.date)) continue;
    add("NL",r.reg,r.url,"annex",nlDate);
    add("NL",r.reg,r.detail,"profile",nlDate);
  }
  const de=read("dakks-data/catalog");
  for (const r of de.catalog) if(r.status==="A" && !r.withheld) add("DE",r.reg,r.url,"annex",de.checkedAt);
  for(const key of ["se","be"]){
    const data=read("eu-data/"+key);
    for(const r of data.list){
      if(!["Active","Listed"].includes(r.status))continue;
      if(key==="be") add("BE",r.reg,r.link,"profile",data.checkedAt);
      else {
        const base="https://api2.swedac.se/v2/accreditations/"+r.reg;
        add("SE",r.reg,base+"?lang=sv","profile",data.checkedAt);
        if(r.size) add("SE",r.reg,base+"/scope-rows?lang=sv","scope",data.checkedAt);
      }
    }
  }
  for(const code of additional){
    const data=read("eu-data/official-"+code.toLowerCase());
    for(const r of data.records){
      if(r.restricted)continue;
      const date=r.checkedAt || (data.dataset?.url===r.link ? data.dataset.checkedAt : data.checkedAt);
      for(const e of r.officialLinks??[]) add(code,r.reg,e.url,e.kind,e.checkedAt,e.check);
      if(r.link!==data.source && r.link!==data.dataset?.url && !(code==="CZ" && !r.rows.length)){
        const isPDF=/\.pdf(\?|#|$)/i.test(r.link);
        const decision=r.link.startsWith("https://sede.miteco.gob.es/encolabora/mostrarDocumento.action?") ||
          r.link.startsWith("https://www.regione.piemonte.it/web/media/");
        const kind=r.sourceKind || (decision?"decision":code==="SK" || (code==="ES" && r.rows.length) || (code==="LT" && r.rows.length)?"holder":
          code==="IE" && r.reg==="394T"?"certificate":code==="FI"?"decision":isPDF?"annex":"profile");
        add(code,r.reg,r.link,kind,date,r.rows.length?"opened":"listed",r.siteCode);
      }
      // Exact evidence only. Keep a general ministry list and site search
      // in the parent record instead of counting them for every organisation.
      if(r.evidence && r.evidence!==data.source && r.evidence!==data.dataset?.url &&
         !["FI","IT","CZ","LT"].includes(code) && !(code==="ES" && r.rows.length)){
        const kind=code==="ES" || code==="IE"?"annex":code==="DK"?"scope":"profile";
        add(code,r.reg,r.evidence,kind,date,"listed");
      }
    }
  }
  const authorities=countries.map(c=>{
    const rows=links.filter(x=>x.country===c.code);
    return {country:c.code,name:c.name,agency:c.agency,directory:c.authorityLink??c.directory,
      attribution:c.supplemental?.attribution??("Source: "+c.agency),
      registrations:new Set(rows.map(r=>r.reg)).size,links:rows.length};
  });
  const externalDirectories=[
    {country:"GB",agency:"UKAS",directory:"https://www.ukas.com/find-an-organisation/"},
    {country:"US",agency:"A2LA",directory:"https://customer.a2la.org/?event=directory.index"}
  ];
  return {
    description:"Independent source links. Listed means found in source metadata or the existing index. Opened means checked individually by machine or reviewer. The dated review field distinguishes content checks from listing checks. A link does not establish current status or scope. Holder links lead to copies of issuer documents. Verify the original and the applicable edition. Lithuanian register links use HTTP. Restricted registrations are excluded here. Check the national register if a link is missing.",
    coverage:"https://techcodex.org/accreditations/coverage.json",
    uniqueTargets:targets.size,registrations:authorities.reduce((n,a)=>n+a.registrations,0),
    authorities,externalDirectories,links,
  };
}
