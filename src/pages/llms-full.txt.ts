import { TOOL_NAMES } from "../lib/mcp/tools";
import type { APIRoute } from "astro";
import { allModules, liveModules } from "../data/catalog";
import { ARTICLE_MODULES, ARTICLE_TOTAL, articleUrls } from "../lib/articles";
import { SITE } from "../data/site";
import { textResponse } from "../lib/markdown";
import { STANDARDS_LAWS, standardsList } from "../lib/standards";
import { vehicleSafetyList } from "../lib/vehicles";
import { marineList } from "../lib/marine";
import { progressList } from "../lib/progress";

export const GET: APIRoute = () => {
  const lines: string[] = [
    `# ${SITE.name} — full index`,
    "",
    `> ${SITE.tagline}`,
    "",
    SITE.disclaimer,
    "",
    "## EU food labelling",
    "",
    "[Provisions and corrections](https://techcodex.org/food.md) · [JSON](https://techcodex.org/food.json) · [Stock check](https://techcodex.org/food). Use search_codex in English or Dutch, then lookup_food_law with the topic ID for language versions and primary sources. Date checks cover Directive (EU) 2024/1438 only.",
    "",
    `Canonical: [${SITE.url}](${SITE.url})`,
    `TechCodex version: ${SITE.version}`,
    `Last verified: ${SITE.lastVerified}`,
    `Licences: [${SITE.url}/license](${SITE.url}/license)`,
    "",
    "## MCP",
    "",
    `Public read-only MCP at [${SITE.url}/mcp](${SITE.url}/mcp) (Streamable HTTP / JSON-RPC 2.0, no auth).`,
    `Discovery: [${SITE.url}/.well-known/mcp.json](${SITE.url}/.well-known/mcp.json)`,
    "- [Accreditation link review](https://techcodex.org/eu-data/link-review.json) · Dated content checks, withheld editions and unresolved identifiers. Never infer current status from a matching URL.",
    "- [Registration source links](https://techcodex.org/eu-data/source-links.json) · [Find a document](https://techcodex.org/accreditations/links). Match country and registration. Links can be listed or individually opened. Verify the edition and status directly before relying on them.",
    `- [EU register coverage](${SITE.url}/accreditations/coverage.json) — national sources, dates, evidence depth and a dated service comparison. For search_eu_accreditations, references mode is a sample. Use browse=true with one references or register country. Check the original authority for omissions, restrictions and current status.`,
    `[Verification coverage](${SITE.url}/verification.json) · [Examples](${SITE.url}/verification). Review exceptions, missing facts, document versions and registration dates. Data Act 29 and 31 return paired excerpts.`,
    `Tools: ${TOOL_NAMES.join(", ")}. get_article covers ${ARTICLE_TOTAL} full articles (Module 1: 59; Module 4: 119; Module 5: 71).`,
    `Example: \`curl -s ${SITE.url}/mcp -H 'Content-Type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'\``,
    "",
  ];

  for (const d of [...STANDARDS_LAWS.map(standardsList), vehicleSafetyList(), marineList(), progressList()]) {
    lines.push(`## ${d.title}`, "", d.description, "", ...d.howToRead.map(t => `- ${t}`), "",
      `Markdown: [${d.md}](${d.md})`, `JSON: [${d.json}](${d.json})`, `HTML: [${d.html}](${d.html})`, "");
  }

  for (const m of liveModules) {
    lines.push(`## ${m.title}`);
    lines.push("");
    lines.push(`Status: live`);
    lines.push(`Version: ${m.version}`);
    lines.push(`Effective: ${m.effectiveDate}`);
    if (m.officialSource) {
      lines.push(`Official: [${m.officialSource.name}](${m.officialSource.url})`);
    }
    lines.push("");
    lines.push(m.summary);
    lines.push("");
    for (const s of m.sections) {
      lines.push(`### ${s.title}`);
      lines.push("");
      lines.push(s.summary);
      lines.push("");
      lines.push(`Citations: ${s.citations.join("; ")}`);
      lines.push(`HTML: [${SITE.url}/modules/${m.slug}/${s.slug}](${SITE.url}/modules/${m.slug}/${s.slug})`);
      lines.push(`Markdown: [${SITE.url}/modules/${m.slug}/${s.slug}.md](${SITE.url}/modules/${m.slug}/${s.slug}.md)`);
      lines.push(`JSON: [${SITE.url}/modules/${m.slug}/${s.slug}.json](${SITE.url}/modules/${m.slug}/${s.slug}.json)`);
      if (s.items?.length) {
        lines.push(`Items: ${s.items.length} structured records in the JSON.`);
      }
      lines.push("");
      if (s.slug === "articles" && ARTICLE_MODULES[m.slug as keyof typeof ARTICLE_MODULES]) {
        const bundle = ARTICLE_MODULES[m.slug as keyof typeof ARTICLE_MODULES];
        lines.push("#### Per-article routes");
        lines.push("");
        for (const a of bundle.articles) {
          const urls = articleUrls(m.slug, a.article_number);
          lines.push(
            `- ${a.article} — ${a.title}: [HTML](${urls.canonical}) · [Markdown](${urls.md}) · [JSON](${urls.json})`,
          );
        }
        lines.push("");
      }
    }
  }

  lines.push("## Planned modules");
  lines.push("");
  const planned = allModules.filter((x) => x.status === "planned");
  if (!planned.length) {
    lines.push("None.");
    lines.push("");
  }
  for (const m of planned) {
    lines.push(`### ${m.title}`);
    lines.push("");
    lines.push("Status: planned. No dataset published.");
    lines.push(m.summary);
    lines.push(`Placeholder: [${SITE.url}/modules/${m.slug}](${SITE.url}/modules/${m.slug})`);
    lines.push("");
  }

  return textResponse(lines.join("\n"), "text/plain");
};
