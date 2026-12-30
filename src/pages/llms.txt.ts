import { TOOL_NAMES } from "../lib/mcp/tools";
import type { APIRoute } from "astro";
import { SITE } from "../data/site";
import { allModules, liveModules } from "../data/catalog";
import { textResponse } from "../lib/markdown";
import { STANDARDS_LAWS, standardsList } from "../lib/standards";
import { vehicleSafetyList } from "../lib/vehicles";
import { inspectionList } from "../lib/inspection-duties";
import { marineList } from "../lib/marine";
import { progressList } from "../lib/progress";

export const GET: APIRoute = () => {
  const vehicles = vehicleSafetyList();
  const marine = marineList();
  const duties = inspectionList();
  const progress = progressList();
  const lines: string[] = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.tagline}`,
    "",
    SITE.description,
    "",
    SITE.disclaimer,
    "",
    "## EU food labelling",
    "",
    "[Provisions and corrections](https://techcodex.org/food.md) · [JSON](https://techcodex.org/food.json) · [Stock check](https://techcodex.org/food). Use search_codex in English or Dutch, then lookup_food_law with the topic ID for language versions and primary sources. Supply claim.basis and the listed claim_fields for selected sugar, fibre, protein and salt conditions. Check [source status](https://techcodex.org/freshness#food) before use. Date checks cover Directive (EU) 2024/1438 only.",
    "",
    `Canonical: [${SITE.url}](${SITE.url})`,
    `Version: ${SITE.version}`,
    `Last verified: ${SITE.lastVerified}`,
    `Maintainer: [${SITE.maintainer.name}](${SITE.maintainer.url}) — ${SITE.maintainer.role}`,
    "",
    "## Is the data current",
    "",
    "Call get_data_freshness, optionally with country or module. It compares the last check with the current time per source. Other answers carry the same result in `freshness`. For any status other than current, open the official source first. Without MCP read [the facts per source](https://techcodex.org/freshness.json) and compare checkedAt with the current time and maxAgeHours.",
    "",
    "## Verification",
    "",
    "- [Coverage and reviewed annex entries](https://techcodex.org/verification.json). Use get_verification_coverage before verify_accreditation_scope. get_accreditation_status and get_accreditation_changes separate register snapshots from observations.",
    "- verify_claim evaluates Data Act switching charges with exceptions, Machinery application dates, or whether an edition of a harmonised standard is cited in the Official Journal on a date (rule harmonised-standard), or whether a safety requirement applies to new vehicles of a category on a date (rule vehicle-safety), or until when marine equipment of an older row may be placed on board (rule marine-equipment). verify_batch accepts up to 20 checks. Read the claim, missing facts, restrictions and sources together.",
    "",
    "## Harmonised standards by date",
    "",
    "Which editions the Official Journal cites for CE marking, from when, until when and with which official notice. Full lists, readable without MCP:",
    "",
    ...STANDARDS_LAWS.map(standardsList).map(d => `- [${d.title}](${d.md}) — ${d.law}, ${d.count} listing periods. [JSON](${d.json}) · [HTML](${d.html})`),
    "",
    "## Vehicle safety dates",
    "",
    `- [${vehicles.title}](${vehicles.md}) — ${vehicles.description} [JSON](${vehicles.json}) · [HTML](${vehicles.html})`,
    "",
    "## Marine equipment",
    "",
    `- [${marine.title}](${marine.md}) — ${marine.description} [JSON](${marine.json}) · [HTML](${marine.html})`,
    "",
    "## Country progress",
    "",
    `- [${progress.title}](${progress.md}) — ${progress.description} [JSON](${progress.json}) · [HTML](${progress.html}). Call get_country_progress for the state now, optionally with country.`,
    "",
    "## Statutory inspections",
    "",
    `- [${duties.title}](${duties.md}) — ${duties.description} [JSON](${duties.json}) · [HTML](${duties.html}). Call find_inspection_duties with country, asset or both. Not complete: read the level of each answer.`,
    "",
    "## Indexes",
    "",
    `- [Workplace inspections](${SITE.url}/modules/workplace-inspections) — NL and DE. Use lookup_inspection_requirements with country and equipment.`,
    "- [Accreditation link review](https://techcodex.org/eu-data/link-review.json) · Dated content checks, withheld editions and unresolved identifiers. Never infer current status from a matching URL.",
    "- [Registration source links](https://techcodex.org/eu-data/source-links.json) · [Find a document](https://techcodex.org/accreditations/links). Match country and registration. Links can be listed or individually opened. Verify the edition and status directly before relying on them.",
    `- [EU register coverage](${SITE.url}/accreditations/coverage.json) — national sources, dates, evidence depth and a dated service comparison. For search_eu_accreditations, references mode is a sample. Use browse=true with one references or register country. Check the original authority for omissions, restrictions and current status.`,
    `- [EU accreditation search](${SITE.url}/accreditations) — check country coverage first.`,
    `- [MCP](${SITE.url}/mcp): public read-only MCP server (Streamable HTTP / JSON-RPC 2.0, no auth)`,
    `- [MCP discovery](${SITE.url}/.well-known/mcp.json): \`/.well-known/mcp.json\``,
    `- [Catalog JSON](${SITE.url}/catalog.json): structured catalog metadata`,
    `- [Full index](${SITE.url}/llms-full.txt): expanded section summaries`,
    `- [OpenAPI 3.1](${SITE.url}/openapi.json): read-only JSON endpoints`,
    `- [Sitemap](${SITE.url}/sitemap.xml)`,
    `- [About](${SITE.url}/about)`,
    `- [Licences and reuse](${SITE.url}/license) · [Markdown](${SITE.url}/license.md) · [JSON](${SITE.url}/license.json)`,
    "",
    "## MCP",
    "",
    `POST [\`/mcp\`](${SITE.url}/mcp)`,
    `Discovery: [\`/.well-known/mcp.json\`](${SITE.url}/.well-known/mcp.json)`,
    "Content-Type: application/json",
    "",
    "No login. CORS `Access-Control-Allow-Origin: *`. Tools are read-only and return published TechCodex records only.",
    "",
    "Tools: " + TOOL_NAMES.map(name => "`" + name + "`").join(", ") + ".",
    "",
    "Published amendments that are not yet in the consolidated text are listed under `pendingAmendments` for the machinery, battery, ecodesign, RoHS and REACH modules.",
    "`get_article` returns one of **249** full articles: Module 1 EU Machinery Regulation (59), Module 4 EU AI Act (119, including `4a`, `60a`, `75a`–`75d`), Module 5 EU Cyber Resilience Act (71, with unconsolidated EHDS `32025R0327` Art. 104 on Articles 13, 31 and 32).",
    "",
    "```",
    `curl -s ${SITE.url}/mcp \\`,
    "  -H 'Content-Type: application/json' \\",
    `  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"example","version":"1.0"}}}'`,
    "```",
    "",
    "MCP client config:",
    "",
    "```json",
    `{ "mcpServers": { "techcodex": { "url": "${SITE.url}/mcp" } } }`,
    "```",
    "",
    "## Modules",
    "",
  ];

  for (const m of allModules) {
    const status = m.status === "live" ? "Live" : "Planned";
    const html = `${SITE.url}/modules/${m.slug}`;
    const md = `${html}.md`;
    const json = `${html}.json`;
    lines.push(
      `- [${m.title}](${html}): ${status}. ${m.summary}`,
    );
    lines.push(
      `  [HTML](${html}) · [Markdown](${md}) · [JSON](${json})`,
    );
    if (m.status === "live") {
      for (const s of m.sections) {
        const sHtml = `${SITE.url}/modules/${m.slug}/${s.slug}`;
        lines.push(
          `  - [${s.title}](${sHtml}) · [Markdown](${sHtml}.md) · [JSON](${sHtml}.json)`,
        );
        if (s.slug === "articles") {
          const count = s.items?.length ?? 0;
          lines.push(
            `    Per-article lookup: [\`/modules/${m.slug}/articles/article-{n}\`](${sHtml}/article-1) (HTML, [Markdown](${sHtml}/article-1.md), [JSON](${sHtml}/article-1.json)) for all ${count} articles.`,
          );
        }
      }
    }
    lines.push("");
  }

  lines.push("## Optional");
  lines.push("");
  for (const m of liveModules) {
    if (m.officialSource) {
      lines.push(
        `- Official source for ${m.shortTitle}: [${m.officialSource.name}](${m.officialSource.url})`,
      );
    }
  }
  lines.push("");

  return textResponse(lines.join("\n"), "text/plain");
};
