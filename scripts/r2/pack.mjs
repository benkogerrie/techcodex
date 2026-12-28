// Run after the three national builds. The original assets remain live during cutover.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const target='public/index-transfer';
const max=4*1024*1024;
const hash=b=>createHash('sha256').update(b).digest('hex');
const manifest={version:1,parts:[],files:{}};
let buffers=[],size=0;
fs.rmSync(target,{recursive:true,force:true});
fs.mkdirSync(target);
function flush(){
  if(!size)return;
  if(manifest.parts.length>=32)throw Error('Storage cap');
  const bytes=Buffer.concat(buffers);
  fs.writeFileSync(target+'/'+manifest.parts.length+'.bin',bytes);
  manifest.parts.push({size,hash:hash(bytes)});
  size=0;buffers=[];
}
for(const dir of ['rva-data','dakks-data','eu-data']){
  for(const name of fs.readdirSync('public/'+dir).sort()){
    if(!/^[a-zA-Z0-9._-]+\.json$/.test(name))throw Error(name);
    const path=dir+'/'+name;
    const raw=fs.readFileSync('public/'+path);
    JSON.parse(raw);
    const b=gzipSync(raw,{level:6});
    if(b.length>max)throw Error(path);
    if(size+b.length>max)flush();
    manifest.files[path]=[manifest.parts.length,size,b.length,hash(raw)];
    buffers.push(b);size+=b.length;
  }
}
flush();
const bytes=Buffer.from(JSON.stringify(manifest));
if(bytes.length>max)throw Error('Manifest too large');
fs.writeFileSync(target+'/manifest.json',bytes);
console.log(Object.keys(manifest.files).length,manifest.parts.length,bytes.length+manifest.parts.reduce((n,x)=>n+x.size,0));
