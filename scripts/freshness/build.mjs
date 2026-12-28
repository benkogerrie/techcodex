import { writeFileSync } from "node:fs";
import { STATUSES } from "../../src/lib/freshness.js";
import { collect } from "./registry.mjs";
const sources = collect();
writeFileSync("public/freshness.json", JSON.stringify({
  about: "Facts per source. Do not read a status from this file alone. Compare checkedAt with the current time and maxAgeHours, or call get_data_freshness, which does this for you.",
  statuses: STATUSES, sources }, null, 1) + "\n");
console.log("Freshness facts for", sources.length, "sources");
