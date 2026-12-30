// Joins the recorded duties with the existing NL and DE workplace module.
import { inspections } from "../data/inspections";
import { SITE } from "../data/site";
import { publicView } from "./inspection-duties/index.js";

export const workplace = inspections.sections.map(s => s.dataset) as any[];
export function inspectionList() {
  const url = SITE.url + "/inspections";
  return {
    title: "Statutory inspections per EU country",
    description: "Which periodic inspections the law requires for vehicles, buildings, installations and equipment in the 27 EU countries, how often and by whom. Shows for each country what is recorded and what is not.",
    check: { tool: "find_inspection_duties", mcp: SITE.url + "/mcp", arguments: { country: "CZ", asset: "lift" } },
    html: url, md: url + ".md", json: url + ".json", disclaimer: SITE.disclaimer, ...publicView(workplace),
  };
}
