function latvia(active,inactive){
 const root='https://www.latak.gov.lv/lv/speka-';
 const clean=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
 const items=[...active.body.map(a=>({reg:clean(a[0]),name:clean(a[1]),status:clean(a[7])||"Active",city:"",rows:[clean(a[4])],link:root+"esosas-akreditacijas"})),...inactive.body.map(a=>({reg:clean(a[0]),name:clean(a[1]),status:"Inactive · "+clean(a[3]),city:"",rows:[],link:root+"neesosas-akreditacijas"}))];
 if(active.body.length<250||inactive.body.length<20||items.some(x=>!x.reg||!x.name)||new Set(items.map(x=>x.reg)).size!==items.length)throw Error('Coverage mismatch');
 return items.sort((a,b)=>a.reg<b.reg?-1:1);
}
export default {
 async fetch(req){
   if(req.method!=="GET"||new URL(req.url).pathname!=="/scopes")return new Response(null,{status:404});
   try{
    const cache=caches.default;
    const k=new Request(new URL('/scopes',req.url));
    const hit=await cache.match(k);
    if(hit)return hit;
    const tables=await Promise.all([2060,2084].map(async id=>{
       const r=await fetch('https://www.latak.gov.lv/lv/ajax/interactive-table/'+id,{signal:AbortSignal.timeout(24000)});
       if(!r.ok)throw Error('Source unavailable');
       return r.json();
    }));
    const response=Response.json({source:"LATAK CC0",checkedAt:new Date().toISOString(),items:latvia(...tables)},{headers:{"cache-control":"public,max-age=3600"}});
    await cache.put(k,response.clone());
    return response;
   }catch{return new Response('LATAK feed unavailable',{status:503})}
 }
};