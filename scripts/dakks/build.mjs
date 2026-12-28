// Offline only. Each posting encodes an edition and a one-based PDF page.
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {bucket} from '../../src/lib/rva/terms.mjs';
const dir='data/dakks/', out='public/dakks-data/';
const read=name=>JSON.parse(gunzipSync(fs.readFileSync(dir+name+'.json.gz')));
const summary=JSON.parse(fs.readFileSync(dir+'summary.json'));
const changes=JSON.parse(fs.readFileSync(dir+'changes.json'));
const rows=read('registry');
fs.rmSync(out,{force:true,recursive:true});
fs.mkdirSync(out,{recursive:true});
function save(name,data){
  const json=JSON.stringify(data);
  if(Buffer.byteLength(json)>20000000)throw Error('Large asset '+name);
  fs.writeFileSync(out+name+'.json',json);
}
const ids=new Map(),catalog=[],index=Array.from({length:512},()=>Object.create(null));
for(const {reg,name,address,category,meta,status,files} of rows){
  if(!/^[A-Z0-9-]{8,40}$/.test(reg))throw Error(reg);
  for(const lang of Object.keys(files).length?Object.keys(files).sort():['']){
    ids.set(reg+'-'+lang,catalog.length);
    catalog.push({reg,name,address,category,meta,status,lang,url:files[lang],pages:0,primary:lang!=='EN'||!files.DE});
  }
}
let count=0,total=0;
for(let i=0;i<128;i++){
  const docs=read('part-'+String(i).padStart(3,'0'));
  const groups=Array.from({length:16},()=>({}));
  for(const [key,{url,pages}] of Object.entries(docs)){
    const id=ids.get(key), entry=catalog[id];
    if(!entry||entry.pages||entry.url!==url||!pages.length||pages.length>=5000)throw Error(key);
    entry.pages=pages.length;
    entry.sha256=docs[key].sha;
    entry.documentChecked=docs[key].checked;
    if(docs[key].ocr?.length)entry.ocr=docs[key].ocr;
    count++; total+=pages.length;
    entry.part=16*i+id%16;
    groups[id%16][key]=pages;
    pages.forEach((text,p)=>{
      if(text)for(const word of text.split(' '))(index[bucket(word)][word]??=[]).push(id*5000+p+1);
    });
  }
  groups.forEach((g,j)=>save('part-'+(16*i+j),g));
}
if(count!==summary.indexed||total!==summary.pages||rows.length!==summary.registrations||ids.size!==catalog.length)throw Error('Inconsistent DAkkS snapshot');
index.forEach((table,i)=>save('terms-'+i,table));
save('catalog',{checkedAt:summary.checkedAt,catalog});
save('changes',{...summary,changes});
console.log('DAkkS',count,total);
