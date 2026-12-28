import { READ_ONLY_ANNOTATIONS } from "./protocol";
import type { McpTool, ToolContext } from "./tools";
import { ruleSchema, verifyRule } from "../verification/rules.js";
import { scopeSchema, statusSchema, verifyScope, getStatus } from "../verification/scope.js";
import { changesSchema, getChanges } from "../verification/changes.js";

type Args = Record<string, unknown>;
type Loader = (path: string) => Promise<any>;

// Request-local promises are shared across the batch. No user-supplied URLs.
function loader(ctx: ToolContext): Loader {
  const cache = new Map<string,Promise<any>>();
  async function read(path: string) {
    const res = await ctx.env?.ASSETS?.fetch(new Request(new URL(path,ctx.request.url)));
    if (!res?.ok) return null;
    return res.json();
  }
  return path => {
    if (!cache.has(path)) cache.set(path,read(path).catch(()=>null));
    return cache.get(path)!;
  };
}

function tool(name:string, description:string, inputSchema:Args,
  fn:(args:Args,load:Loader)=>unknown):McpTool {
  return {
    name, description, inputSchema, annotations:READ_ONLY_ANNOTATIONS,
    async handler(args,ctx) {
      try {
        const data = await fn(args,loader(ctx));
        if (!data) return {ok:false,error:{code:"not_found",message:"Verification asset unavailable."}};
        return {ok:true,data};
      } catch (e) {
        return {ok:false,error:{code:"invalid_params",message:e instanceof Error ? e.message : "Invalid verification input."}};
      }
    }
  };
}

const coverageSchema = {type:"object",additionalProperties:false,properties:{
  country:statusSchema.properties.country,registration:statusSchema.properties.registration,standard:scopeSchema.properties.standard
}};
async function coverage(args:Args,load:Loader) {
  for (const [k,v] of Object.entries(args)) if (!Object.hasOwn(coverageSchema.properties,k) ||
    typeof v!=="string" || !v.trim() || v.length>96) throw Error("Invalid coverage filter");
  const index = await load("/verification.json");
  if (!index?.records) return null;
  const records = index.records.filter((row:Record<string,string>) =>
    Object.entries(args).every(([k,v])=>row[k].toUpperCase()===String(v).trim().toUpperCase()));
  return {...index,count:records.length,records};
}

const batchSchema = {
  type:"object",additionalProperties:false,required:["claims"],
  properties:{claims:{type:"array",minItems:1,maxItems:20,items:{oneOf:[scopeSchema,ruleSchema,statusSchema]},
    description:"One to twenty scope, rule or status argument objects. Results preserve input order."}}
};
async function batch(args:Args,load:Loader) {
  if (Object.keys(args).length!==1 || !Array.isArray(args.claims) || !args.claims.length || args.claims.length>20)
    throw Error("Supply 1–20 claims");
  const results=await Promise.all(args.claims.map(async (claim,index)=>{
    try {
      if (!claim || typeof claim!=="object" || Array.isArray(claim)) throw Error("Expected a claim object");
      const data=Object.hasOwn(claim,"rule") ? verifyRule(claim) :
        Object.hasOwn(claim,"standard") ? await verifyScope(claim,load) : await getStatus(claim,load);
      return {index,...data};
    } catch (e) {
      throw Error("claims["+index+"]: "+(e instanceof Error ? e.message : "Invalid arguments"));
    }
  }));
  return {count:results.length,results};
}
export const verificationTools = [
  tool("get_verification_coverage","List selected NL/DE reviewed annex rows and supported legal rules. Filter rows by exact country, registration or standard. Confirm currency separately.",coverageSchema,coverage),
  tool("get_accreditation_status","Check a published RvA notice or DAkkS status by exact registration. Only the indexed day. Never infer method scope from status.",statusSchema,getStatus),
  tool("verify_accreditation_scope","Check a selected NL/DE annex entry, activity city, edition, operation, clauses or frequency interval. Consult get_verification_coverage first. A finding only concerns this row. Missing evidence is inconclusive.",scopeSchema,verifyScope),
  tool("verify_claim","Test the EU Data Act Art. 29(1) switching charge prohibition with Art. 31 exceptions, the Machinery Regulation Art. 54 application date, whether an edition of a harmonised standard for machinery, personal protective equipment, explosive atmospheres (ATEX) or pressure equipment is cited in the Official Journal on a date, until when and with which restriction, or from which date an EU vehicle safety requirement (e.g. event data recorder, AEB, ISA) applies to new cars, vans, trucks, buses or trailers, or until when marine equipment certified to an older row of the EU list may be placed on board. Supply known facts only. For annexes use verify_accreditation_scope.",ruleSchema,verifyRule),
  tool("verify_batch","Evaluate 1–20 scope, rule or status claims with the same evidence checks as single calls. Unknown facts stay unresolved. Malformed input rejects the batch with an index.",batchSchema,batch),
  tool("get_accreditation_changes","Read retained NL or DE change observations and separate current notices. Observation dates do not establish historic legal status.",changesSchema,getChanges),
];
