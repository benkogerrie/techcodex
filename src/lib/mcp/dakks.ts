import { partFilter } from "../rva/parts.mjs";
import { words, bucket } from "../rva/terms.mjs";
import type { ToolContext, ToolOutcome } from "./tools";

const tokenize = (s:string):string[] => words(s.toLowerCase().replaceAll("ß","ss"));
const status = {A:"active",T:"partially suspended",R:"fully suspended",Z:"withdrawn"};
type Entry = {preferredEditionWithheld?:boolean;withheld?:string;ocr?:number[];reg:string;name:string;address:string;category:string;meta:string;status:keyof typeof status;
  lang:string;url?:string;part?:number;pages:number;primary:boolean};
const describe = (d:Entry)=>({...d,restricted:d.status!=="A",statusLabel:status[d.status]+(d.preferredEditionWithheld?" · German edition withheld. English edition shown.":"")+(d.withheld?" · "+d.withheld:""),
  detail:"https://www.dakks.de/de/akkreditierte-stelle.html?id="+d.reg});

export async function german(kind:number, args:Record<string,unknown>, regs:string[], ctx:ToolContext):Promise<ToolOutcome>{
  const {company="",location="",query="",standard="",language,limit=6,offset=0}=args as {
    company?:string;location?:string;query?:string;standard?:string;language?:string;limit?:number;offset?:number};
  const activity=partFilter(query.toLowerCase().replaceAll("ß","ss"));
  const reference=partFilter(standard.toLowerCase().replaceAll("ß","ss"));
  const hasPart=activity.hasPart || reference.hasPart;
  const terms=[...new Set<string>([...activity.pageTerms, ...reference.pageTerms])];
  if(language==="NL" || terms.some(w=>w.length<2)||terms.length>8||new Set(regs).size!==regs.length||
    regs.some(r=>!/^[A-Z0-9-]{8,40}$/.test(r))||!(regs.length||terms.length||location||company))
    return {ok:false,error:{code:"invalid_params",message:"Use distinct DAkkS IDs, company, location or up to eight words of at least two characters. Editions DE and EN."}};
  const assets=ctx.env?.ASSETS;
  async function load<T>(key:string):Promise<T>{
    const r=await assets?.fetch(new Request(new URL("/dakks-data/"+key+".json",ctx.request.url)));
    if(!r?.ok)throw Error(key);
    return r.json() as Promise<T>;
  }
  try{
    const {catalog,checkedAt}=await load<{catalog:Entry[];checkedAt:string}>("catalog");
    const ok=(data:object):ToolOutcome=>({ok:true,data:{country:"DE",checkedAt,
      unverifiedPart:hasPart || undefined,
      warning:(hasPart?"Only the base reference was searched. The requested part and edition require manual verification. ":"")+"DAkkS page keywords can come from different rows or exclusions. Numbers are candidates only. Check status, site, restrictions and exact methods in the official register and PDF.",...data}});
    const postings=new Map<string,number[]>();
    await Promise.all([...new Set(terms.map(bucket))].map(async b=>{
      const table=await load<Record<string,number[]>>("terms-"+b);
      for(const w of terms)if(bucket(w)===b)postings.set(w,Object.hasOwn(table,w)?table[w]:[]);
    }));
    const byId=new Map<number,number[]>();
    if(terms.length){
      const lists=[...postings.values()].sort((a,b)=>a.length-b.length);
      let hits=lists[0];
      for(const list of lists.slice(1)){
        const present=new Set(list);
        hits=hits.filter(n=>present.has(n));
      }
      for(const n of hits){
        const id=Math.floor(n/5000);
        if(!byId.has(id))byId.set(id,[]);
        byId.get(id)!.push(n%5000);
      }
    }
    const match=(s:string,q:string)=>tokenize(s).join(" ").includes(tokenize(q).join(" "));
    const entries:{d:Entry;pages:number[]}[]=[];
    catalog.forEach((d,id)=>{
      if((language?d.lang!==language:!d.primary)||(regs.length?!regs.includes(d.reg):d.status!=="A"||!d.pages)||
        (company&&!match(d.name,company))||(location&&!match(d.address,location)))return;
      entries.push({d,pages:terms.length?byId.get(id)??[]:Array.from({length:d.pages},(_,i)=>i+1)});
    });
    if(regs.length&&entries.length!==regs.length)return {ok:false,error:{code:"not_found",message:"Registration or edition unavailable"}};
    const cache=new Map<number,Promise<Record<string,string[]>>>();
    async function read(d:Entry){
      if(d.part===undefined)return [];
      if(!cache.has(d.part))cache.set(d.part,load("part-"+d.part));
      return (await cache.get(d.part)!)[d.reg+"-"+d.lang];
    }
    const evidence=(d:Entry,page:number,text:string)=>({page,kind:"page_keywords",referenceMatch:hasPart?"candidate":undefined,ocr:d.ocr?.includes(page)??false,link:d.url+"#page="+page,matched:terms,
      keywords:text.split(" ").filter(t=>t.length>=6&&!/^\d+$/.test(t)).slice(0,32),
      referenceNumbers:text.split(" ").filter(t=>/^\d{4,6}$/.test(t)&&!(+t>=1900&&+t<=2100)).slice(0,40)});
    if(kind===3){
      const scopes=await Promise.all(entries.map(async ({d,pages})=>{
        const doc=await read(d);
        const numbers=new Set(pages.flatMap(p=>doc[p-1].split(" ").filter(t=>/^\d{4,6}$/.test(t)&&!(+t>=1900&&+t<=2100))));
        return {registration:describe(d),numbers,matchingPages:pages.length,
          results:pages.slice(offset,offset+limit).map(p=>evidence(d,p,doc[p-1]))};
      }));
      const shared=[...scopes[0].numbers].filter(n=>scopes.every(s=>s.numbers.has(n)));
      return ok({sharedNumbers:shared.slice(0,100),sharedTotal:shared.length,scopes:scopes.map(({numbers,...s})=>({...s,
        otherNumbers:[...numbers].filter(n=>!shared.includes(n)).slice(0,100)}))});
    }
    let total=0;
    const results:Promise<object>[]=[];
    for(const {d,pages} of entries){
      const count=kind===1?Math.min(pages.length,1):pages.length;
      for(let j=Math.max(0,offset-total);j<Math.min(count,offset+limit-total);j++){
        const p=pages[j];
        results.push(read(d).then(doc=>({registration:describe(d),matchingPages:pages.length,...evidence(d,p,doc[p-1])})));
      }
      total+=count;
    }
    return ok({...(regs.length?{registration:describe(entries[0].d)}:{}),results:await Promise.all(results),total,
      nextOffset:offset+limit<total?offset+limit:null});
  }catch{return {ok:false,error:{code:"not_found",message:"DAkkS snapshot unavailable"}}}
}
