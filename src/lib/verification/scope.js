import { records } from './records.js';

// The snapshot date is the authority's observation day. A fresh PDF alone
// cannot establish status. Reviewed German editions enter the daily recheck.
const HOUR = 3600000;
const maxAgeHours = 72;
const maxDocumentDays = 2;
const string = {type:'string',minLength:1,maxLength:96};
const selector = {
  country:{type:'string',enum:['NL','DE']},
  registration:{...string,description:'Exact registration including any sub-certificate.'},
  asOf:{type:'string',format:'date',description:'Optional. Only the published snapshot day is supported.'}
};
const factors = {Hz:1,kHz:1e3,MHz:1e6,GHz:1e9};
const decimal = {type:'number',minimum:0,maximum:1e15};
export const statusSchema = {
  type:'object',properties:selector,required:['country','registration'],additionalProperties:false
};
export const scopeSchema = {
  type:'object', required:['country','registration','standard'],additionalProperties:false,
  properties:{
    ...selector,
    standard:{...string,description:'Exact reference from get_verification_coverage, e.g. EN 50413 or EN 10307.'},
    edition:{...string,description:'Explicit edition if required. Omit for the reviewed reference as printed.'},
    site:{...string,description:'Activity city, e.g. Beverwijk. Not a company address.'},
    frequency:{...decimal,description:'Frequency or upper endpoint of a requested interval.'},
    fromFrequency:{...decimal,description:'Lower endpoint, in the same unit.'},
    unit:{type:'string',enum:Object.keys(factors)},
    operation:{type:'string',enum:['measurement','calculation','simulation']},
    quantity:{...string,description:'Use field_strength or flux_density for Planegg. Other quantities need review.'},
    clause:{...string,description:'Numeric clause e.g. 5.4. Explicit exclusions only.'}
  }
};

const same = (s,t) => s.trim().toUpperCase().replace(/\s+/g,' ') === t.trim().toUpperCase().replace(/\s+/g,' ');
const day = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d;
function validate(input,schema) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      schema.required.some(k=>!Object.hasOwn(input,k))) throw Error('Missing required fields: '+schema.required.join(', '));
  for (const [k,v] of Object.entries(input)) {
    if (!Object.hasOwn(schema.properties,k)) throw Error('Unexpected argument: '+k);
    const def = schema.properties[k];
    if (typeof v !== def.type || (def.enum && k !== 'country' && !def.enum.includes(v)) ||
       (typeof v==='string' && (!v.trim() || v.length>96 || /[\u0000-\u001f]/.test(v))) ||
       (typeof v==='number' && (!Number.isFinite(v) || v<0 || v>1e15))) throw Error('Invalid '+k);
  }
  if (input.asOf !== undefined && !day(input.asOf)) throw Error('Invalid asOf');
  if (input.clause && !/^[1-9]\d*(?:\.\d+)*$/.test(input.clause)) throw Error('Invalid clause');
  if (input.fromFrequency>input.frequency) throw Error('Reversed frequency interval');
  const registration = input.registration.replace(/\s/g,'').toUpperCase();
  if (!/^[A-Z]{2}$/.test(input.country) || !/^[A-Z0-9-]{2,40}$/.test(registration)) throw Error('Invalid country or registration');
  return {...input,registration};
}

async function observe(input,load,now) {
  const {country,registration,asOf} = input;
  const fail=(result,reason,missing,extra={})=>({country,registration,asOf:asOf??null,checkedAt:null,
    claim:'Published registration snapshot',evidence:[],result,reason,missing,...extra});
  if (!['DE','NL'].includes(country))
    return fail('not_covered','Use search_eu_accreditations for authority coverage.',['indexed authority']);
  let index;
  try { index = await load('/verification-data/'+country+'.json'); } catch { /* preserve uncertainty */ }
  if (!index?.entries || index.country!==country || !day(index.snapshot) || !Number.isFinite(Date.parse(index.checkedAt)))
    return fail('insufficient_evidence','Status snapshot unavailable. Retry or check the official register.',['register snapshot']);
  const observedDay = new Intl.DateTimeFormat('sv-SE',{
    timeZone:country==='NL'?'Europe/Amsterdam':'UTC',year:'numeric',month:'2-digit',day:'2-digit'
  }).format(new Date(index.checkedAt));
  if (observedDay!==index.snapshot)
    return fail('insufficient_evidence','Snapshot date is inconsistent with the register check.',['coherent snapshot']);
  const r = Object.hasOwn(index.entries,registration) && index.entries[registration];
  const age = now-Date.parse(index.checkedAt);
  const scope = 'Status in the published snapshot only. Check the authority before relying on it.';
  const base = {country,registration,observation:'Register status as observed on '+index.snapshot,asOf:asOf??index.snapshot,snapshot:index.snapshot,checkedAt:index.checkedAt,
    maxAgeHours,scope,claim:country==='DE'?'DAkkS listed this registration as active.':'The RvA snapshot lists this registration without an indexed suspension or withdrawal notice.',
    status:r?.status??'unknown',notices:r?.notices??[],evidence:r?.register?[{url:r.register,observed:index.checkedAt}]:[]};
  const decision = (result,reason,missing=[]) => ({...base,result,reason,missing});
  if (asOf && asOf!==index.snapshot) return decision('not_covered','No point-in-time status for this date. Changes are observations only.',['matching snapshot']);
  if (age<0 || age>maxAgeHours*HOUR) return decision('insufficient_evidence','Register snapshot is outside the freshness window.',['fresh register']);
  if (!r?.register || !r.status || r.status==='unknown') return decision('insufficient_evidence','No reliable listing. Absence does not prove withdrawal.',['official status']);
  if (country==='DE' && ['withdrawn','suspended'].includes(r.status))
    return decision('contradicted','Register reports '+r.status+'.');
  if (country==='NL' && r.status==='notice' && r.notices?.length)
    return decision('contradicted','A restriction notice is listed. Inspect its dates and the part of the scope affected.');
  if (country==='DE' ? r.status!=='active' : r.status!=='no_indexed_restriction_notice' || !Array.isArray(r.notices) || r.notices.length)
    return decision('conditional','Review the recorded restrictions for the exact activity.',['notice applicability']);
  return {...decision('verified',country==='DE'?'Active in the DAkkS snapshot.':'No suspension or withdrawal notice found in the indexed RvA listing. This does not certify active status.'),editions:r.editions};
}

export async function getStatus(input,load,now=Date.now()) {
  const {editions,...status} = await observe(validate(input,statusSchema),load,now);
  return {...status,annexLanguages:Object.keys(editions??{})};
}

export async function verifyScope(input,load,now=Date.now()) {
  const args=validate(input,scopeSchema);
  const {country,registration,standard,edition,site,frequency,fromFrequency,unit,operation,clause,quantity}=args;
  const {editions,...status}=await observe(args,load,now);
  const base = {
    claim:'The specified criteria match this reviewed annex entry under its published restrictions.',
    scope:'Single entry only. No conclusion on other entries, material suitability, current procurement eligibility or the entire laboratory.',
    requested:args, asOf:status.asOf, checkedAt:status.checkedAt, status,
    checks:[], evidence:[], missing:[], unchecked:['actual assignment','current authority status']
  };
  const out=(result,reason,missing=[])=>({...base,result,reason,missing});
  if (status.result!=='verified') return out(status.result==='not_covered'?'not_covered':'insufficient_evidence',status.reason,['clear snapshot status',...status.missing]);
  const possible=records.filter(r=>r.country===country && r.registration===registration &&
    (same(standard,r.standard) || (r.edition && same(standard,r.edition)) || r.aliases?.some(a=>same(a,standard))));
  if (!possible.length) {
    base.next={tool:'get_accreditation_scope',arguments:{country,registration,standard}};
    return out('not_covered','No reviewed method row for this combination. Use candidate search and inspect the annex.',['reviewed row']);
  }
  const exact=possible.filter(r=>!edition || (r.edition && same(edition,r.edition)) || r.aliases?.some(a=>same(a,edition)));
  if (exact.length!==1) {
    base.evidence=possible.map(r=>({url:r.url+'#page='+r.page,edition:r.edition,restrictions:r.restrictions}));
    return out('insufficient_evidence','No unique reviewed edition. Check the applicable edition and any flexible scope list.',['reviewed edition']);
  }
  const r=exact[0], d=editions?.[r.language];
  const {url,evidence,...facts}=r;
  base.evidence=[{...facts,url:url+'#page='+r.page,legend:url+'#page='+r.legendPage,finding:evidence,
    indexedSha256:d?.sha256??null,maxDocumentDays:country==='DE'?maxDocumentDays:undefined,documentChecked:country==="DE" ? d?.documentChecked??null : status.checkedAt}];
  if (!d || d.sha256!==r.sha256 || d.url!==r.url)
    return out('insufficient_evidence','Edition unavailable or revised. Review the current annex.',['matching document']);
  if (country==='DE' && (!day(d.documentChecked) || d.documentChecked>status.snapshot ||
      Date.parse(status.snapshot)-Date.parse(d.documentChecked)>maxDocumentDays*86400000))
    return out('insufficient_evidence','Document observation is missing or stale.',['recent document check']);
  if ((r.issued && status.snapshot<r.issued) || status.snapshot<r.validFrom || (r.validUntil && status.snapshot>=r.validUntil) ||
      (country==='NL' && (d.restricted!==false || d.review!==false || d.start!==r.validFrom || d.end!==r.validUntil)))
    return out('insufficient_evidence','Review annex dates, status or flags.',['usable edition']);

  const check=(field,result,reason)=>base.checks.push({field,result,reason});
  const unknown=(field,reason)=>check(field,'insufficient_evidence',reason);
  const need=(field,reason)=>check(field,'conditional',reason);
  const yes=(field,reason)=>check(field,'verified',reason);
  const no=(field,reason)=>check(field,'contradicted',reason);
  yes('standard',r.edition??r.standard);
  if (site) {
    if (r.sites.some(s=>same(s,site))) yes('site','Listed activity site.');
    else unknown('site','Site is not established by this entry. Check aliases and other entries.');
  } else need('site','Specify the activity city.');
  const limit=r.limits.find(x=>x.quantity==='frequency');
  if (frequency!==undefined || unit || fromFrequency!==undefined) {
    if (frequency===undefined) unknown('frequency','Supply a frequency or upper endpoint.');
    else if (!unit) unknown('unit','A numeric value needs a unit.');
    else if (!limit) unknown('frequency','This entry has no reviewed numeric bound.');
    else {
      const bound=limit.max*factors[limit.unit];
      const hz=frequency*factors[unit];
      const label='Inclusive upper limit '+limit.max+' '+limit.unit+'.';
      if (hz>bound) no('frequency',label);
      else yes('frequency',label);
    }
  } else if (limit) need('frequency','Specify the requested frequency and unit.');
  if (operation) {
    if (r.excludedOperations?.includes(operation)) no('operation','Explicitly excluded operation.');
    else if (r.allowedOperations?.includes(operation)) yes('operation','Operation supported on this row.');
    else unknown('operation','No reviewed evidence for this operation.');
  } else if (r.allowedOperations) need('operation','Specify the operation.');
  if (quantity) {
    if (r.quantities?.includes(quantity)) yes('quantity','Within the reviewed quantities.');
    else unknown('quantity','Quantity has no supporting evidence here.');
  } else if (r.quantities) need('quantity','Specify field_strength or flux_density.');
  if (clause) {
    if (r.excludedClauses?.some(c=>clause===c || clause.startsWith(c+'.'))) no('clause','Explicitly excluded section.');
    else unknown('clause','Absence from the exclusions is not proof of inclusion.');
  } else if (r.excludedClauses) need('clause','Check all clause exclusions.');
  if (r.unresolved?.length) for (const field of r.unresolved) need(field,'Review the procedure restrictions.');
  if (country==='DE') base.unchecked.push('current flexible method list');
  if (!r.edition) base.unchecked.push('specific edition of undated reference');
  const missing=base.checks.filter(x=>['conditional','insufficient_evidence'].includes(x.result)).map(x=>x.field);
  for (const result of ['contradicted','insufficient_evidence','conditional']) {
    const test=base.checks.find(c=>c.result===result);
    if (test) return out(result,test.reason,missing);
  }
  return out('verified','Stated criteria supported by the cited entry at this snapshot. Review restrictions and unchecked dimensions separately.');
}
