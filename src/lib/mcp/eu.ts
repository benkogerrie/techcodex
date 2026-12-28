import { nationalResults } from "./national";
import { partFilter } from "../rva/parts.mjs";
import { words,bucket } from "../rva/terms.mjs";
import { rvaTools } from "./rva";
import { READ_ONLY_ANNOTATIONS } from "./protocol";
import type { McpTool,ToolContext,ToolOutcome } from "./tools";

type Country={code:string;name:string;agency:string;mode:string;supplemental?:{hasCategories:boolean};reason:string;reference:string;directory:string;authorityLink?:string|null;registers:string[][]};
const translations:Record<string,string[]>={
 water:["water","Wasser","water","vatten","voda","ūdens"],
 air:["lucht","Luft","air","luft","zrak","gaiss"],
 soil:["bodem","Boden","soil","jord","tlo","augsne"],
 concrete:["beton","Beton","concrete","betong","beton","betons"],
 food:["levensmiddelen","Lebensmittel","food","livsmedel","hrana","pārtika"],
 electricity:["elektriciteit","Elektrizität","electricity","elektricitet","električna","elektrība"],
 calibration:["kalibratie","Kalibrierung","calibration","kalibrering","umjeravanje","kalibrēšana"],
 metals:["metalen","Metalle","metals","metaller","metali","metāli"]
};
const string={type:"string",maxLength:100,minLength:1};
const properties={category:{...string,description:"Filter recorded directory categories in one supplemental source with hasCategories. Categories are not evidence of methods."},browse:{type:"boolean",description:"List the records available for one additional national source. Use one country with references or register mode."},concept:{type:"string",enum:Object.keys(translations),description:"Translate one listed concept into a local search term. Use instead of query."},query:string,company:string,location:string,standard:string,registration:string,
 countries:{type:"array",items:{type:"string",pattern:"^[A-Z]{2}$"},minItems:1,maxItems:27,uniqueItems:true},
 offset:{type:"integer",minimum:0},limit:{type:"integer",minimum:1,maximum:5}};
const invalid=(message:string):ToolOutcome=>({ok:false,error:{code:"invalid_params",message}});
const normalize=(s:string)=>words(s).join(" ");
function statusOf(registration?: {statusLabel?: string, restricted?: boolean, events?: {label:string,lines:string[]}[]}) {
 if (!registration) return undefined;
 if (registration.statusLabel) return registration.statusLabel;
 const alerts = registration.events?.filter(e => ["Schorsingen", "Intrekkingen"].includes(e.label)) ?? [];
 if (alerts.length) {
   const reason = alerts.map(e => (e.label === "Schorsingen" ? "Suspension" : "Withdrawal") + " recorded · " + e.lines.join(" ")).join(" / ");
   return (registration.restricted ? "Registration restricted · " : "") + reason;
 }
 return registration.restricted ? "Registration restricted" : "Listed";
}
async function search(args:Record<string,unknown>,ctx:ToolContext):Promise<ToolOutcome>{
 const {concept,countries,browse=false,offset=0,limit=3,...filters}=args as {browse?:boolean,countries?:string[],offset?:number,limit?:number,[key:string]:any};
 if(!Number.isSafeInteger(limit)||!Number.isSafeInteger(offset)||limit<1||limit>5||offset<0||
  Object.entries(filters).some(([k,v])=>!Object.hasOwn(properties,k)||typeof v!=="string"||v.length>100||!normalize(v)))return invalid("Invalid filter or pagination");
 if(concept!==undefined&&(typeof concept!=="string"||!Object.hasOwn(translations,concept)||filters.query))return invalid("Invalid concept or simultaneous query");
 const activity=partFilter(concept || filters.query);
 const reference=partFilter(filters.standard);
 const terms=[...new Set<string>([...activity.terms,...reference.terms])];
 if(terms.length>8||terms.some(w=>w.length<2))return invalid("Use up to eight words of two or more characters");
 async function load(key:string){
   const r=await ctx.env?.ASSETS?.fetch(new Request(new URL("/eu-data/"+key+".json",ctx.request.url)));
   if(!r?.ok)throw Error(key);
   return r.json() as Promise<any>;
 }
 const all:Country[]=await load("countries");
 if(countries&&(!Array.isArray(countries)||countries.length===0||countries.length>27||new Set(countries).size!==countries.length||
   countries.some(code=>!all.some(c=>c.code===code))))return invalid("Use distinct EU country codes");
 const selected=all.filter(c=>!countries||countries.includes(c.code));
 if(filters.category && (selected.length!==1 || !selected[0].supplemental?.hasCategories))return invalid("Select one national source with recorded categories");
 if(typeof browse!=="boolean" || (browse && (selected.length!==1 || !["register","references"].includes(selected[0].mode))))return invalid("Browse one country with references or register mode");
 if(!browse&&!concept&&!Object.keys(filters).length)return {ok:true,data:{countries:selected,coverage:"https://techcodex.org/accreditations/coverage.json"}};
 if(filters.registration&&selected.length!==1)return invalid("Select one country for a registration");
 const sources=selected.filter(c=>c.mode!=="directory");
 const results=await Promise.all(sources.map(async c=>{
  const country=c.code;
  if(c.mode==="references" || c.mode==="register"){
    try {
      const data=await load("official-"+country.toLowerCase());
      return nationalResults(c,data,filters,concept as string|undefined,offset,limit);
    } catch {return {country,error:"National source unavailable",authorityLink:c.authorityLink};}
  }
  const localTerm=concept?translations[concept][['NL','DE','BE','SE','HR','LV'].indexOf(country)]:filters.query;
  const localFilters=localTerm?{...filters,query:localTerm}:filters;
  const localTerms=[...new Set<string>([...partFilter(localTerm).terms,...reference.terms])];
  try{
   if(c.mode==="annex"){
     const outcome=await rvaTools[filters.registration?0:1].handler({...localFilters,country,offset,limit},ctx);
     if(!outcome.ok)return {country,error:outcome.error.message};
     const d=outcome.data as any;
     return {country,localTerm,checkedAt:d.checkedAt??d.snapshot,total:d.total,nextOffset:d.nextOffset,
       withheld:d.registration?.withheld,authorityLink:d.registration?.withheld?d.registration.detail:undefined,
       status:filters.registration ? statusOf(d.registration ?? d.results[0]?.registration) : undefined,warning:d.warning,unverifiedPart:d.unverifiedPart,
       results:d.results.map((r:any)=>({name:r.registration.name,reg:r.registration.reg,
         kind:r.kind,columns:r.columns,values:r.values,site:r.site,locationBasis:r.locationBasis,
         siteEvidence:r.siteEvidence,reviewPage:r.reviewPage,checkStatus:r.checkStatus,
         status:statusOf(r.registration),restricted:r.registration.restricted,checkedAt:d.checkedAt??d.snapshot,
         standard:r.registration.standard,referenceMatch:r.referenceMatch,ocr:r.ocr,
         source:r.registration.detail,documentChecked:r.registration.documentChecked,
         language:r.registration.lang,documentHash:r.registration.sha256,
         office:r.registration.address||r.registration.city,link:r.link,page:r.page,
         evidence:(r.values?.length?r.values:r.keywords||r.pageTerms||[]).join(" · ").slice(0,480)}))};
   }
   const key=country.toLowerCase();
   const {list,attribution,checkedAt}=await load(key);
   // An exact number may expose the publisher's status, never a method
   // inferred from a restricted or inactive row or its scheme prefix.
   const current=(status:string)=>status==="Active" || status==="Listed";
   const exact=filters.registration && list.find((r:{reg:string})=>r.reg===filters.registration);
   if(exact && !current(exact.status)){
     const {name,reg,city,status}=exact;
     const link=exact.link || c.authorityLink || c.directory;
     const show=!terms.length && !concept &&
       (!filters.company || normalize(name).includes(normalize(filters.company))) &&
       (!filters.location || normalize(city).includes(normalize(filters.location)));
     return {country,localTerm,attribution,checkedAt,total:show?1:0,nextOffset:null,
       statusNotice:{reg,status,source:link,checkedAt},
       results:show && offset===0?[{reg,name,office:city,kind:"register_entry",status,checkedAt,
         link,restricted:true,checkStatus:true}]:[]};
   }
   const sets=await Promise.all(localTerms.map(async w=>{
     const postings=await load(key+"-terms-"+bucket(w));
     return Object.hasOwn(postings,w)?postings[w]:[];
   }));
   sets.sort((a,b)=>a.length-b.length);
   let postings=sets[0]||[];
   for(const set of sets.slice(1)){const s=new Set(set);postings=postings.filter((v:number)=>s.has(v))}
   const first=new Map<number,number>();
   for(const n of postings){const id=Math.floor(n/100000);if(!first.has(id))first.set(id,n%100000)}
   const ids=list.map((_:unknown,id:number)=>id).filter((id:number)=>{
      const r=list[id];
      return (!terms.length||first.has(id))&&current(r.status)&&(!filters.registration?r.size:r.reg===filters.registration)&&
        (!filters.company||normalize(r.name).includes(normalize(filters.company)))&&(!filters.location||normalize(r.city).includes(normalize(filters.location)));
   });
   const results=await Promise.all(ids.slice(offset,offset+limit).map(async (id:number)=>{
     const {name,city,reg,status,link,scheme}=list[id];
     const rows=await load(key+"-"+id);
     return {name,reg,office:city,status,checkedAt,standard:scheme?"ISO "+(["15189","17029"].includes(scheme)?"":"IEC ")+scheme:undefined,schemeInferred:!!scheme,
       kind:country==="SE"?"scope_row":country==="BE"?"listed_fields":"summary",
       referenceMatch:activity.hasPart||reference.hasPart?"exact":undefined,
       evidence:rows[first.get(id)??0]?.slice(0,480),link:link||"https://api2.swedac.se/v2/accreditations/"+reg+"/scope-rows?lang=sv"};
   }));
   return {country,localTerm,attribution,checkedAt,total:ids.length,nextOffset:offset+limit<ids.length?offset+limit:null,results};
  }catch{return {country,error:"Index unavailable"}}
 }));
 return {ok:true,data:{results,notSearched:selected.filter(c=>c.mode==="directory").map(({code,agency,reason,directory,authorityLink})=>({code,agency,reason,directory,authorityLink})),
 warning:"Independent index. BELAC covers listed fields and products in nine categories. Croatia and Latvia provide summaries. In BE and LV the accreditation scheme is inferred from official code legends. Listed is not confirmation of current accreditation. Verify status, sites, method and exclusions with the authority. Terms match a row or PDF page, including possible exclusions. German page searches cannot confirm standard parts or editions. An exact designation match does not establish accreditation. Countries with extent sample include selected references only. A lookup URL is unverified until opened. Missing results do not prove absence. Pagination applies per authority."}};
}
export const euTool:McpTool={name:"search_eu_accreditations",description:"Search national indexes and selected certificate references by scope, standard, company, city or registration. For samples check the scope and follow the authority lookup for other records. Omit filters for all 27 authorities, register links and coverage. Limit and offset per country. Use concept for a limited local vocabulary or query for literal terms.",inputSchema:{type:"object",properties,additionalProperties:false},annotations:READ_ONLY_ANNOTATIONS,handler:search};
