import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {sync} from './sync.mjs';
const store=new Map();
const bucket={get:async k=>store.has(k)?new Response(store.get(k)):null,put:async(k,b)=>store.set(k,b)};
const get=url=>new Response(fs.readFileSync('public'+new URL(url).pathname));
assert.equal(await sync(bucket,get),'a');
assert.equal(await sync(bucket,get),'unchanged');
const m=JSON.parse(new TextDecoder().decode(store.get('a/manifest.json')));
for(const [path,[part,start,len]] of Object.entries(m.files)){
  const data=store.get('a/'+part+'.bin');
  assert.deepEqual(gunzipSync(Buffer.from(data,start,len)),fs.readFileSync('public/'+path));
}
const prior=store.get('current');
m.parts.at(-1).hash='bad';
await assert.rejects(sync(bucket,u=>u.endsWith('.json')?Response.json(m):get(u)),/Mixed release/);
assert.equal(store.get('current'),prior);
m.parts=Array(33).fill({});
await assert.rejects(sync(bucket,()=>Response.json(m)),/Incomplete release/);
console.log('Verified',Object.keys(m.files).length,'files, no-op, corrupt release rollback and limit');
