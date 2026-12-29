// Fixed public release probes. Investigate revised evidence before changing any expectation.
import assert from 'node:assert/strict';
const site=(process.argv[2]||'http://127.0.0.1:4321').replace(/\/$/,'');
let calls=0;
async function json(path,options={}) {
  const r=await fetch(site+path,{...options,signal:AbortSignal.timeout(30000)});
  assert.equal(r.status,200,path);
  return r.json();
}
async function rpc(method,params) {
  const id=++calls;
  const reply=await json('/mcp',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',id,method,params})});
  assert.equal(reply.id,id);
  return reply;
}
async function call(name,args) {
  const r=await rpc('tools/call',{name,arguments:args});
  assert(!r.error && !r.result.isError,JSON.stringify(r).slice(0,400));
  assert.deepEqual(JSON.parse(r.result.content[0].text),r.result.structuredContent);
  return r.result.structuredContent;
}
const names=(await rpc('tools/list',{})).result.tools.map(t=>t.name);
const expected=['get_verification_coverage','get_accreditation_status','get_accreditation_changes','verify_accreditation_scope','verify_claim','verify_batch'];
for (const list of [names,(await json('/.well-known/mcp.json')).tools,(await json('/catalog.json')).mcp.tools])
  for (const name of expected) assert.ok(list.includes(name),name);
const index=await json('/verification.json');
const coverage=await call('get_verification_coverage',{});
assert.deepEqual(coverage.records,index.records);
assert.ok(index.records.length>=22);
assert.ok(index.records.every(r=>r.reviewedRevisionMatches),'Review changed annexes before sign-off');
const a={country:'DE',registration:'D-PL-14119-01-02',standard:'EN 50413',site:'Planegg',
  operation:'measurement',quantity:'field_strength',frequency:40,unit:'GHz'};
const nl={country:'NL',registration:'I019',standard:'EN 10307',site:'Beverwijk'};
const fees={rule:'data-act-switching',asOf:'2027-01-12',switchingCharge:true,limitedTest:false};
const machine={rule:'machinery-application',asOf:'2027-01-14'};
const omit=(obj,key)=>Object.fromEntries(Object.entries(obj).filter(([k])=>k!==key));
const cases=[
  [a,'verified'],[{...a,frequency:30},'verified'],[{...a,frequency:40000,unit:'MHz'},'verified'],
  [{...a,fromFrequency:30,frequency:60},'contradicted'],[{...a,frequency:300},'contradicted'],
  [omit(a,'unit'),'insufficient_evidence'],[omit(a,'quantity'),'conditional'],
  [{...a,quantity:'SAR'},'insufficient_evidence'],[{...a,edition:'EN 50413:2019'},'verified'],
  [{...a,edition:'EN 50413:2030'},'insufficient_evidence'],[nl,'verified'],
  [{...nl,edition:'EN 10307:2001'},'insufficient_evidence'],[{...nl,standard:'EN 13814'},'insufficient_evidence'],
  [{...fees,customBuilt:true},'conditional'],[{...fees,customBuilt:false},'verified'],
  [{...fees,customBuilt:true,broadCatalogue:false},'contradicted'],[{...fees,limitedTest:true},'contradicted'],
  [machine,'contradicted'],[{...machine,article:'6'},'conditional'],[{...machine,article:'50(1)'},'verified'],
  [{country:'DE',registration:'D-PL-12012-01-01',standard:'EN 50413',site:'Dortmund',frequency:6,unit:'GHz'},'insufficient_evidence'],
  [{country:'DE',registration:'D-PL-12007-02-05',standard:'EN 50413',site:'Hamburg',frequency:401,unit:'kHz'},'contradicted'],
  [{country:'DE',registration:'D-PL-12007-02-05',standard:'EN 50413',site:'Hamburg',frequency:400,unit:'kHz',clause:'5.4.1'},'contradicted'],
  [{...nl,standard:'EN 00000'},'not_covered'],[{...nl,asOf:'2000-01-01'},'not_covered'],
  [{...fees,asOf:'2027-01-11',customBuilt:false},'contradicted'],
  [{...machine,asOf:'2027-01-20'},'verified'],
  [{rule:'machinery-standard',standard:'EN ISO 13849-1:2015',asOf:'2027-01-19'},'verified'],
  [{rule:'machinery-standard',standard:'EN ISO 13849-1:2015',asOf:'2027-01-20'},'insufficient_evidence'],
  [{rule:'machinery-standard',standard:'EN 474-1:2022',asOf:'2026-12-28'},'verified'],
  [{rule:'machinery-standard',standard:'EN 16590-1:2014',asOf:'2025-11-15'},'contradicted'],
  [{rule:'harmonised-standard',standard:'EN ISO 20345:2011',asOf:'2024-11-10'},'verified'],
  [{rule:'harmonised-standard',standard:'EN ISO 20345:2011',asOf:'2024-11-11'},'conditional'],
  [{rule:'harmonised-standard',standard:'EN ISO 20345:2011',asOf:'2024-11-12'},'contradicted'],
  [{rule:'harmonised-standard',standard:'EN ISO 20345:2022',asOf:'2026-12-28'},'conditional'],
  [{rule:'harmonised-standard',standard:'EN 397:2025',asOf:'2026-12-28',law:'ppe'},'verified'],
  [{rule:'harmonised-standard',standard:'EN 60079-28:2015',asOf:'2028-03-03'},'verified'],
  [{rule:'harmonised-standard',standard:'EN 60079-28:2015',asOf:'2028-03-04'},'contradicted'],
  [{rule:'harmonised-standard',standard:'EN 13445-5:2021',asOf:'2027-07-13'},'contradicted'],
  [{rule:'harmonised-standard',standard:'EN 71-1:2014',asOf:'2026-12-28'},'not_covered'],
  [{rule:'vehicle-safety',requirement:'EDR',category:'N3',asOf:'2026-07-07',stage:'registration'},'contradicted'],
  [{rule:'vehicle-safety',requirement:'EDR',category:'M1',asOf:'2026-07-07',stage:'registration'},'verified'],
  [{rule:'vehicle-safety',requirement:'C8',category:'N3',asOf:'2026-07-07'},'conditional'],
  [{rule:'vehicle-safety',requirement:'eCall',category:'M1',asOf:'2026-07-07'},'not_covered'],
  [{rule:'marine-equipment',item:'MED/1.4',row:1,asOf:'2026-12-28'},'contradicted'],
  [{rule:'marine-equipment',item:'lifejackets',row:2,asOf:'2026-12-28'},'verified'],
  [{rule:'marine-equipment',item:'MED/1.4',asOf:'2026-12-28'},'conditional'],
];
for (let i=0;i<cases.length;i+=20) {
  const tests=cases.slice(i,i+20);
  const batch=await call('verify_batch',{claims:tests.map(([args])=>args)});
  assert.equal(batch.count,tests.length);
  for (const [j,[args,result]] of tests.entries()) {
    const actual=batch.results[j];
    assert.equal(actual.index,j);
    assert.equal(actual.result,result,JSON.stringify({args,result,actual}));
    if (result==='verified') assert.ok(actual.evidence[0].url.startsWith('https://'));
    console.log('OK',i+j+1,result,actual.reason);
  }
}
const single=await call('verify_accreditation_scope',a);
assert.equal(single.result,'verified');
assert.equal(single.evidence[0].sha256,single.evidence[0].indexedSha256);
assert.equal(single.evidence[0].limits[0].max,40);
const status=await call('get_accreditation_status',{country:'DE',registration:a.registration});
assert.equal(status.status,'active');
assert.equal(status.checkedAt,single.checkedAt);
assert.equal((await call('verify_claim',fees)).result,'conditional');
for (const country of ['NL','DE']) {
  const feed=await call('get_accreditation_changes',{country,limit:1});
  assert.ok(feed.retention && feed.checkedAt);
}
for (const article of ['29','31']) {
  const pair=await call('get_article',{module:'eu-data-act-2023-2854',article});
  assert.equal(pair.relatedArticle.article_number,article==='29'?'31':'29');
  assert.equal(pair.article.kind,'section_excerpt');
}
const hit=await call('search_accredited_activities',{country:'NL',registration:'I019',standard:'EN 10307',location:'Beverwijk'});
assert.equal(hit.results[0].siteEvidence[0].code,'Bev');
assert.equal(hit.results[0].values[0],'65');
const invalid=await rpc('tools/call',{name:'verify_batch',arguments:{claims:Array(21).fill(nl)}});
assert.equal(invalid.error.code,-32602);
console.log(site, cases.length,'decisions passed,',calls,'RPCs,',names.length,'tools,',index.records.length,'reviewed entries');
