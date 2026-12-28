// Private Standard bucket binding INDEX. Scheduled once per day, no public handler.
// Two generations, each at most 32 x 4 MiB plus a 4 MiB manifest.
const cap=4194304;
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
export async function sync(bucket,fetcher=fetch){
  const read=async name=>{
    const response=await fetcher('https://techcodex.org/index-transfer/'+name,{cache:'no-store',redirect:'error'});
    if(!response.ok)throw Error(name);
    const bytes=await response.arrayBuffer();
    if(!bytes.byteLength||bytes.byteLength>cap)throw Error('Invalid size');
    return bytes;
  };
  const manifest=await read('manifest.json');
  const m=JSON.parse(new TextDecoder().decode(manifest));
  if(m.version!==1||!Array.isArray(m.parts)||!m.parts.length||m.parts.length>32||
    !['rva-data/catalog','dakks-data/catalog','eu-data/se','eu-data/hr','eu-data/be','eu-data/lv'].every(k=>Object.hasOwn(m.files,k+'.json')))throw Error('Incomplete release');
  const pointer=await bucket.get('current'); const current=await pointer?.json();
  const version=await hash(manifest);
  if(current?.version===version)return 'unchanged';
  const slot=current?.slot==='a'?'b':'a';
  async function write(key,bytes,digest){
    const path=slot+'/'+key;
    await bucket.put(path,bytes,{sha256:digest,storageClass:'Standard'});
    const saved=await bucket.get(path);
    if(!saved||await hash(await saved.arrayBuffer())!==digest)throw Error('Readback failed');
  }
  for(const [i,p] of m.parts.entries()){
    const data=await read(i+'.bin');
    if(data.byteLength!==p.size||await hash(data)!==p.hash)throw Error('Mixed release');
    await write(i+'.bin',data,p.hash);
  }
  await write('manifest.json',manifest,version);
  const updated=await bucket.put('current',JSON.stringify({slot,version}),{onlyIf:current?{etagMatches:pointer.etag}:{etagDoesNotMatch:'*'}});
  if(!updated)throw Error('Concurrent update');
  return slot;
}
export default {async scheduled(event,env){const result=await sync(env.INDEX);await env.INDEX.put('last-success',JSON.stringify({result,at:new Date(event.scheduledTime).toISOString()}))}};
