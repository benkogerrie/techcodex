// The readings of the official EU lists, joined with the addresses of the site.
import certified from "../../data/progress/eudi-certified-wallets.json";
import candidates from "../../data/progress/eudi-candidate-wallets.json";
import assessors from "../../data/progress/eudi-wallet-assessors.json";
import bodies from "../../data/progress/cra-notified-bodies.json";
import authorities from "../../data/progress/cra-notifying-authorities.json";
import changes from "../../data/progress/history.json";
import { markdown, publicView } from "./country-progress.js";
import { SITE } from "../data/site";

export const readings = [certified, candidates, assessors, bodies, authorities] as any[];
export const history = changes as any[];
export function progressList() {
  const url = SITE.url + "/progress";
  return {
    title: "EU digital wallets and Cyber Resilience Act bodies per country",
    description: "Which of the 27 EU countries appear on five official lists: certified and candidate digital identity wallets, bodies that may certify them, and authorities and notified bodies under the Cyber Resilience Act.",
    check: { tool: "get_country_progress", mcp: SITE.url + "/mcp", arguments: { country: "CZ" } },
    html: url, md: url + ".md", json: url + ".json", disclaimer: SITE.disclaimer,
    ...publicView(readings, history),
  };
}
export const progressMarkdown = (d: ReturnType<typeof progressList>): string => markdown(d);
