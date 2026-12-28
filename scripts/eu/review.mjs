// The dated review is immutable. A refreshed or reassigned link must earn
// its own result. Page fragments identify passages, not separate documents.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
export const reviewKey = ({country, reg, kind, url, checkedAt}) =>
  createHash("sha256").update(JSON.stringify([country,reg,kind,url.split("#")[0],checkedAt])).digest("base64url").slice(0,22);

export function attachReview(index, study) {
  const keys = new Map();
  for (const part of ["de","other"]) {
    const rows = JSON.parse(readFileSync("data/eu/review/"+part+".json","utf8"));
    for (const entry of rows) {
      const key=entry.slice(1);
      if(!/^[A-Za-z0-9_-]{22}$/.test(key) || keys.has(key) || !Object.hasOwn(study.legend,entry[0]))
        throw Error("Invalid link review key");
      keys.set(key,entry[0]);
    }
  }
  if(keys.size!==study.baseline.links) throw Error("Missing link decisions");
  let attached=0;
  for (const link of index.links) {
    const result=keys.get(reviewKey(link));
    if(!result)continue;
    if(study.legend[result].hidden) throw Error("Withheld link returned to the ordinary directory "+link.reg);
    link.review=result;
    attached++;
  }
  index.review={report:"https://techcodex.org/eu-data/link-review.json",asOf:study.asOf,legend:study.legend,attached};
  return index;
}
