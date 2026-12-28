import { words } from "../rva/terms.mjs";
import { partFilter, partKeys } from "../rva/parts.mjs";

// A record link is a route to evidence, never a successful live check.
type RecordRef = {officialLinks?:{url:string;kind:string;checkedAt:string;check:string;note?:string}[];revision?:string;documentHash?:string;siteCode?:string;checkedAt?:string;restricted?:boolean;status?:string;category?:string;reg:string; name:string; city:string; link:string; rows:string[]; evidence?:string};
type Source = {notices?:{reg:string;source:string;status:string;checkedAt:string}[];attribution?:string; dataset?:{url:string;checkedAt:string};code:string; checkedAt:string; scope:string; source:string; extent:string; records:RecordRef[]};
type Input = {category?:string;registration?:string; query?:string; standard?:string; company?:string; location?:string};
type Authority = {code:string; agency:string; directory:string; authorityLink?:string|null};
const topics = ["water","air","soil","concrete","food","electricity","calibration","metals"];
const vocabulary: Record<string,string[]> = {
  IT:["acqua","aria","suolo","calcestruzzo","alimenti","elettricità","taratura","metalli"],
  FR:["eau","air","sol","béton","aliments","électricité","étalonnage","métaux"],
  ES:["agua","aire","suelo","hormigón","alimentos","electricidad","calibración","metales"],
  CZ:["voda","ovzduší","zemina","beton","potraviny","elektřina","kalibrace","kovy"],
  DK:["vand","luft","jord","beton","fødevarer","elektricitet","kalibrering","metaller"],
  FI:["vesi","ilma","maaperä","betoni","elintarvikkeet","sähkö","kalibrointi","metallit"],
  HU:["víz","levegő","talaj","beton","élelmiszer","villamos","kalibrálás","fémek"],
  IE:topics,
  LT:["vanduo","oras","dirvožemis","betonas","maistas","elektra","kalibravimas","metalai"],
  PL:["woda","powietrze","gleba","beton","żywność","elektryczność","wzorcowanie","metale"],
  SK:["voda","ovzdušie","pôda","betón","potraviny","elektrina","kalibrácia","kovy"],
};
const normalize = (s:string) => words(s.toLowerCase().replaceAll("ł","l").replaceAll("ø","o").replaceAll("æ","ae")).join(" ");
const id = (s:string) => s.normalize("NFKC").replace(/\s/g,"").replace(/[‐‑‒–−]/g,"-").toUpperCase();

function lookup(c:Authority, filters:Input, term?:string, siteCode?:string) {
  const reg = id(filters.registration ?? "");
  const input = [filters.registration,filters.company,filters.standard,term,filters.location,filters.category].filter(Boolean).join(" · ");
  let url = c.authorityLink ?? c.directory;
  let kind = "register";
  const instructions:Record<string,string>={
    IT:"Choose Laboratori di prova and enter the accreditation number or test method. Confirm the site letter.",
    FR:"In Cofrac EasySearch use n° accréditation for a registration, par nom for a name, or dans les attestations/annexes techniques for a method.",
    ES:"Open ENAC’s search from its EA profile. Use the registration number and check the latest anexo técnico and site.",
    DK:"Use the DANAK case number or organisation name. Check the published method table separately.",
    SK:"Use Číslo osvedčenia in the SNAS valid report. Check restrictions, overlapping decisions and the applicable annex.",
    HU:"Use the NAH accreditation number and check the decision, any suspension and the current detailed scope.",
  };
  let note: string|undefined=instructions[c.code];
  if(c.code==="IT" && siteCode!=="" && /^\d{5}$/.test(reg)){
    const site=siteCode || "A";
    url="https://services.accredia.it/accredia_labsearch.jsp?ID_LINK=1734&area=310&classification="+site+"&dipartimento=L&isRestricted=false&numeroaccr="+reg;
    kind="lookup";
    note="Testing laboratory lookup for site "+site+". Check other sites separately.";
  } else if(c.code==="FR" && /^4-\d{4}$/.test(reg)){
    note="Try the numbered Cofrac annex. If unavailable, check the current registration in EasySearch.";
    url="https://tools.cofrac.fr/annexes/sect4/"+reg+".pdf";
    kind="lookup";
  } else if(c.code==="CZ" && input){
    const q=new URLSearchParams({page_id:"4499"});
    if(reg) q.set("cislo",reg);
    if(filters.company) q.set("title_search",filters.company);
    if(filters.location) q.set("fulltext",filters.location);
    if(filters.standard || term)q.set("accred_text",[filters.standard,term].filter(Boolean).join(" "));
    url="https://www.cai.cz/en/?"+q.toString();
    kind="lookup";
  } else if(c.code==="FR" && /^1-\d{3,5}$/.test(reg)){
    note="Try the numbered Cofrac annex. If unavailable, check the current registration in EasySearch.";
    url="https://tools.cofrac.fr/annexes/sect1/"+reg+".pdf";
    kind="lookup";
  } else if(c.code==="PL" && /^AB\d{3,5}$/.test(reg)){
    url="https://bip.pca.gov.pl/wykazy-i-archiwa/akredytacje-aktywne/laboratoria-badawcze/AB%20"+reg.slice(2)+",podmiot.html";
    kind="lookup";
  } else if(c.code==="IE" && input){
    url="https://www.inab.ie/Search/?q="+encodeURIComponent(reg||filters.company||filters.standard||term||filters.location||"");
    note="INAB site search. Check the current directory and scope document.";
    kind="lookup";
  } else if(c.code==="LT"){
    url="https://data.gov.lt/datasets/417/resource/7371";
    note="Use Atidaryti pateiktį to open the public register. The government catalogue redirects to HTTP.";
  } else if(c.code==="FI" && input){
    url="https://www.finas.fi/sites/en/operators/Pages/default.aspx?k="+encodeURIComponent(reg||filters.company||filters.standard||term||filters.location||"");
    kind="lookup";
  }
  return {kind, url, input, note, checkedLive:false, register:c.authorityLink ?? c.directory, directory:c.directory};
}

export function nationalResults(c:Authority, data:Source, filters:Input, concept:string|undefined, offset:number, limit:number) {
  if(data.code!==c.code) throw Error("Source mismatch");
  const localTerm=concept ? vocabulary[c.code][topics.indexOf(concept)] : filters.query;
  const activity=partFilter(localTerm);
  const reference=partFilter(filters.standard);
  const terms=[...activity.terms,...reference.terms];
  const match=(row:string)=>{
    const available=new Set([...words(row),...partKeys([row])]);
    return terms.every(t=>available.has(t)) || Boolean(concept &&
      available.has(concept) && reference.terms.every((t:string)=>available.has(t)));
  };
  const sites=c.code==="IT" && filters.registration ? data.records.filter(r=>id(r.reg)===id(filters.registration!)) : [];
  // Avoid steering to a single laboratory site when a number has multiple sites.
  const site=sites.length>1 ? "" : sites[0]?.siteCode;
  const lookupRoute=lookup(c,filters,localTerm,site);
  if(filters.registration && (c.code==="DK" || c.code==="PL")){
    const found=data.records.find(r=>id(r.reg)===id(filters.registration!));
    if(found){
      lookupRoute.url=c.code==="PL" && found.rows.length && found.evidence ? found.evidence : found.link;
      lookupRoute.kind="lookup";
    }
  }
  let statusNotice=filters.registration ? data.notices?.find(n=>id(n.reg)===id(filters.registration!)) : undefined;
  if(filters.registration && !statusNotice){
    const held=data.records.find(r=>r.restricted && id(r.reg)===id(filters.registration!));
    if(held?.status)statusNotice={reg:held.reg,status:held.status,source:held.officialLinks?.[0]?.url??held.evidence??held.link,checkedAt:held.officialLinks?.[0]?.checkedAt??held.checkedAt??data.checkedAt};
  }
  if(statusNotice && !data.records.some(r=>r.reg===statusNotice!.reg)){
    lookupRoute.url=statusNotice.source;
    lookupRoute.note=statusNotice.status+" Notice checked "+statusNotice.checkedAt.slice(0,10)+". This is not a scope result.";
    lookupRoute.kind="notice";
  }
  const selected=data.extent==="sample";
  const results=[];
  let total=0;
  const restrictedCount=data.records.filter(r=>r.restricted).length;
  for(const record of data.records){
    if(record.restricted && !filters.registration) continue;
    if(filters.registration && id(record.reg)!==id(filters.registration)) continue;
    if(filters.category && !normalize(record.category??"").includes(normalize(filters.category))) continue;
    if(filters.company){
      const name=normalize(record.name), company=normalize(filters.company);
      // A spelling such as B.2.C can also appear on the certificate as B2C.
      const exact=company.replaceAll(" ","");
      if(!company || (!name.includes(company) && !(exact.length>=3 && name.replaceAll(" ","")===exact)))continue;
    }
    if(filters.location && !normalize(record.city).includes(normalize(filters.location))) continue;
    // Keep method, conditions and exceptions in the same factual reference.
    const rows = terms.length ? record.rows.filter(match) : record.rows;
    if(terms.length && rows.length===0) continue;
    if(total++<offset || results.length===limit) continue;
    const stamp=record.checkedAt ?? (data.dataset && data.dataset.url===record.link ? data.dataset.checkedAt : data.checkedAt);
    results.push({
      reg:record.reg,siteCode:record.siteCode,name:record.name,office:record.city,link:record.link,source:record.evidence,
      kind:rows.length?"source_reference":"register_entry",checkedAt:stamp,
      evidence:rows.join(" · "),status:record.status ?? "Check current status", checkStatus:true,
      restricted:record.restricted, category:record.category,
      revision:record.revision,documentHash:record.documentHash,officialLinks:record.officialLinks,
      referenceMatch:activity.hasPart||reference.hasPart?"exact":undefined,
      selected, authority:c.agency,
    });
  }
  return {
    country:c.code,localTerm,extent:data.extent,source:data.source,
    checkedAt:data.checkedAt,scope:data.scope,recordsSearched:data.records.length,restrictedCount,
    browseCount:data.records.length-restrictedCount,
    attribution:data.attribution ?? "Source: "+c.agency+" · "+(selected?"Selected references":"Register entries"),
    lookup:lookupRoute, statusNotice,total,nextOffset:offset+limit<total?offset+limit:null,results,
    warning:selected?"Selected references only. No match is inconclusive. Use the authority for other records and current status.":"Coverage is limited to the described population. Confirm methods and restrictions with the authority.",
  };
}
