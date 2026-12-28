import { words,bucket } from "../rva/terms.mjs";
import { rvaTools } from "./rva";
import { READ_ONLY_ANNOTATIONS } from "./protocol";
import type { McpTool,ToolContext,ToolOutcome } from "./tools";

type Country={code:string;name:string;agency:string;mode:string;reason:string;reference:string;directory:string;registers:string[][]};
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
const properties={concept:{type:"string",enum:Object.keys(translations),description:"Translate one listed concept into a local search term. Use instead of query."},query:string,company:string,location:string,standard:string,registration:string,
 countries:{type:"array",items:{type:"string",pattern:"^[A-Z]{2}$"},minItems:1,maxItems:27,uniqueItems:true},
 offset:{type:"integer",minimum:0},limit:{type:"integer",minimum:1,maximum:5}};
const invalid=(message:string):ToolOutcome=>({ok:false,error:{code:"invalid_params",message}});
const normalize=(s:string)=>words(s).join(" ");
async function search(args:Record<string,unknown>,ctx:ToolContext):Promise<ToolOutcome>{
 const {concept,countries,offset=0,limit=3,...filters}=args as {countries?:string[],offset?:number,limit?:number,[key:string]:any};
 if(!Number.isSafeInteger(limit)||!Number.isSafeInteger(offset)||limit<1||limit>5||offset<0||
  Object.entries(filters).some(([k,v])=>!Object.hasOwn(properties,k)||typeof v!=="string"||v.length>100||!normalize(v)))return invalid("Invalid filter or pagination");
 if(concept!==undefined&&(typeof concept!=="string"||!Object.hasOwn(translations,concept)||filters.query))return invalid("Invalid concept or simultaneous query");
 const terms=[...new Set<string>(words([concept,filters.query,filters.standard].filter(Boolean).join(" ")))];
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
 if(!concept&&!Object.keys(filters).length)return {ok:true,data:{countries:selected}};
 if(filters.registration&&selected.length!==1)return invalid("Select one country for a registration");
 const sources=selected.filter(c=>c.mode!=="directory");
 const results=await Promise.all(sources.map(async c=>{
  const country=c.code;
  const localTerm=concept?translations[concept][['NL','DE','BE','SE','HR','LV'].indexOf(country)]:filters.query;
  const localFilters=localTerm?{...filters,query:localTerm}:filters;
  const localTerms=[...new Set<string>(words([localTerm,filters.standard].filter(Boolean).join(' ')))];
  try{
   if(c.mode==="annex"){
     const outcome=await rvaTools[filters.registration?0:1].handler({...localFilters,country,offset,limit},ctx);
     if(!outcome.ok)return {country,error:outcome.error.message};
     const d=outcome.data as any;
     return {country,localTerm,checkedAt:d.checkedAt??d.snapshot,total:d.total,nextOffset:d.nextOffset,
       status:d.registration?.statusLabel,results:d.results.map((r:any)=>({name:r.registration.name,reg:r.registration.reg,
         office:r.registration.address||r.registration.city,link:r.link,page:r.page,
         evidence:(r.values?.length?r.values:r.keywords||r.pageTerms||[]).join(" · ").slice(0,480)}))};
   }
   const key=country.toLowerCase();
   const {list,attribution,checkedAt}=await load(key);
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
      return (!terms.length||first.has(id))&&(!filters.registration?["Active","Listed"].includes(r.status)&&r.size:r.reg===filters.registration)&&
        (!filters.company||normalize(r.name).includes(normalize(filters.company)))&&(!filters.location||normalize(r.city).includes(normalize(filters.location)));
   });
   const results=await Promise.all(ids.slice(offset,offset+limit).map(async (id:number)=>{
     const {name,city,reg,status,link}=list[id];
     const rows=await load(key+"-"+id);
     return {name,reg,office:city,status,evidence:rows[first.get(id)??0]?.slice(0,480),link:link||"https://api2.swedac.se/v2/accreditations/"+reg+"/scope-rows?lang=sv"};
   }));
   return {country,localTerm,attribution,checkedAt,total:ids.length,nextOffset:offset+limit<ids.length?offset+limit:null,results};
  }catch{return {country,error:"Index unavailable"}}
 }));
 return {ok:true,data:{results,notSearched:selected.filter(c=>c.mode==="directory").map(({code,agency,reason,directory})=>({code,agency,reason,directory})),
 warning:"Independent index. BELAC covers listed fields and products in nine categories. Croatia and Latvia provide summaries. In BE and LV the accreditation scheme is inferred from official code legends. Listed is not confirmation of current accreditation. Verify status, sites, method and exclusions with the authority. Terms match a row or PDF page, including possible exclusions. Only indexed countries were searched. Pagination applies per authority."}};
}
export const euTool:McpTool={name:"search_eu_accreditations",description:"Search indexed EU accreditation authorities by local scope words, standard, company, registered location or exact registration. Omit filters for all 27 authorities, register links and coverage. Limit and offset per country. Use concept for a limited local vocabulary or query for literal terms.",inputSchema:{type:"object",properties,additionalProperties:false},annotations:READ_ONLY_ANNOTATIONS,handler:search};
