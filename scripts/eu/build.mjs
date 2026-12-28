import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {words,bucket} from '../../src/lib/rva/terms.mjs';
const read=p=>JSON.parse(fs.readFileSync(p));
const out='public/eu-data/';
fs.mkdirSync(out,{recursive:true});
function save(key,d){
 const json=JSON.stringify(d);
 if(Buffer.byteLength(json)>20e6)throw Error(key);
 fs.writeFileSync(out+key+'.json',json);
}
const policies=read('data/eu/policies.json');
const bodies=read('specs/v0.5/module-13-ea-rva.json').ea_directory.bodies;
const countries=bodies.filter(x=>Object.hasOwn(policies,x.country_iso2)).map(b=>{
 const code=b.country_iso2;
 const [mode,reason,reference]=policies[code];
 const registers=b.ea_mla_scopes.filter(e=>/^https?:/.test(e.cab_database_url)).map(e=>[e.scope,e.cab_database_url]);
 return {code,name:b.country,agency:b.acronym,mode,reason,reference,directory:b.ea_annuaire_url,registers};
});
if(countries.length!==27||new Set(countries.map(c=>c.code)).size!==27)throw Error('EU coverage');
save('countries',countries);
for(const c of countries.filter(c=>c.mode==='rows')){
 const key=c.code.toLowerCase();
 const feed=read('data/eu/'+(key==='se'?'':key+'-')+'changes.json');
 const rows=JSON.parse(gunzipSync(fs.readFileSync('data/eu/'+key+'.json.gz')));
 const index=Array.from({length:512},()=>Object.create(null));
 if(rows.length!==feed.registrations||rows.reduce((n,r)=>n+r.rows.length,0)!==feed.scopes)throw Error('Coverage mismatch');
 const list=rows.map(({rows:items,...d},id)=>{
   if(items.length>=100000)throw Error(d.reg);
   items.forEach((s,i)=>{for(const t of new Set(words(s)))(index[bucket(t)][t]??=[]).push(id*100000+i)});
   save(key+'-'+id,items);
   return {...d,size:items.length};
 });
 index.forEach((x,i)=>save(key+'-terms-'+i,x));
 const {changes,...summary}=feed;
 save(key,{...summary,list});
 save(key+'-changes',feed);
}

for(const code of ["NL","DE","SE","HR","BE","LV"]){
 const key=code.toLowerCase(),dir=code==="NL"?"rva":code==="DE"?"dakks":"eu";
 const prefix='public/'+dir+'-data/';
 const feed=read(prefix+(dir==='eu'?key+'-':'')+'changes.json');
 const rows=code==="NL"?read('data/rva/register.json').map(r=>[r.registration_number,r.status_events.map(x=>x.label).join(',')||'listed']):
  code==="DE"?read(prefix+'catalog.json').catalog.filter(d=>d.primary).map(d=>[d.reg,d.status]):
  read(prefix+key+'.json').list.map(d=>[d.reg,d.status]);
 if(rows.length!==new Set(rows.map(r=>r[0])).size)throw Error('Duplicate authority registrations '+code);
 save('archive-'+code,{stamp:feed.checkedAt,entries:rows,changes:feed.changes.map(e=>[e.observed,e.registration,e.kind,e.language,e.status])});
}
