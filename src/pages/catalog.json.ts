import { TOOL_NAMES } from "../lib/mcp/tools";
import type { APIRoute } from "astro";
import { CC_BY_40 } from "../data/license";
import { SITE } from "../data/site";
import { allModules } from "../data/catalog";
import { jsonResponse } from "../lib/markdown";
import { STANDARDS_LAWS, standardsList } from "../lib/standards";
import { vehicleSafetyList } from "../lib/vehicles";
import { marineList } from "../lib/marine";
import { inspectionList } from "../lib/inspection-duties";
import { progressList } from "../lib/progress";

// Lists that are published outside the modules.
const lists = [...STANDARDS_LAWS.map(standardsList), vehicleSafetyList(), marineList(), progressList(), inspectionList()]
  .map(({ title, description, html, md, json }) => ({ title, description, html, md, json }));

export const GET: APIRoute = () => {
  return jsonResponse({
    name: SITE.name,
    url: SITE.url,
    version: SITE.version,
    language: SITE.language,
    lastVerified: SITE.lastVerified,
    description: SITE.description,
    disclaimer: SITE.disclaimer,
    maintainer: SITE.maintainer,
    endpoints: {
      foodLabelling: SITE.url + "/food.json",
      freshness: `${SITE.url}/freshness.json`,
      accreditationCoverage: `${SITE.url}/accreditations/coverage.json`,
      mcp: `${SITE.url}/mcp`,
      mcpWellKnown: `${SITE.url}/.well-known/mcp.json`,
      llms: `${SITE.url}/llms.txt`,
      llmsFull: `${SITE.url}/llms-full.txt`,
      catalog: `${SITE.url}/catalog.json`,
      openapi: `${SITE.url}/openapi.json`,
      sitemap: `${SITE.url}/sitemap.xml`,
      robots: `${SITE.url}/robots.txt`,
    },
    mcp: {
      url: `${SITE.url}/mcp`,
      wellKnown: `${SITE.url}/.well-known/mcp.json`,
      transport: "streamable-http",
      protocol: "JSON-RPC 2.0",
      auth: false,
      tools: TOOL_NAMES,
      verification: {
        coverage: SITE.url + "/verification.json",
        examples: SITE.url + "/verification",
        maxBatch: 20,
        outcomes: ["verified","contradicted","conditional","insufficient_evidence","not_covered"],
      },
      get_article: {
        modules: [
          "eu-machinery-regulation-2023-1230",
          "eu-ai-act-2024-1689",
          "eu-cra-2024-2847",
        ],
        articles: 249,
        breakdown: { machinery: 59, aiAct: 119, cra: 71 },
      },
    },
    lists,
    modules: allModules.map((m) => ({
      id: m.id,
      slug: m.slug,
      title: m.title,
      status: m.status,
      version: m.version,
      officialCitation: m.officialCitation,
      officialSource: m.officialSource,
      effectiveDate: m.effectiveDate,
      lastVerified: m.lastVerified,
      publishedDate: m.publishedDate,
      summary: m.summary,
      license: CC_BY_40,
      html: `${SITE.url}/modules/${m.slug}`,
      md: `${SITE.url}/modules/${m.slug}.md`,
      json: `${SITE.url}/modules/${m.slug}.json`,
      sections:
        m.status === "live"
          ? m.sections.map((s) => ({
              id: s.id,
              slug: s.slug,
              title: s.title,
              html: `${SITE.url}/modules/${m.slug}/${s.slug}`,
              md: `${SITE.url}/modules/${m.slug}/${s.slug}.md`,
              json: `${SITE.url}/modules/${m.slug}/${s.slug}.json`,
            }))
          : [],
    })),
  });
};
