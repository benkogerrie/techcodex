import type { APIRoute } from "astro";
import { SITE } from "../data/site";
import { jsonResponse } from "../lib/markdown";
import { JSON_NOT_FOUND } from "../lib/mcp/not-found";
import { STANDARDS_LAWS } from "../lib/standards";

const notFoundResponse = {
  description: 'JSON not-found payload `{"error":"Not found","status":404}`',
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/NotFound" },
      example: JSON_NOT_FOUND,
    },
  },
};

const listPath = (operationId: string, summary: string, description: string, rows: string, parameters?: object[]) => ({
  get: {
    tags: ["catalog"], operationId, summary, description, ...(parameters ? { parameters } : {}),
    responses: {
      "200": { description: summary, content: { "application/json": { schema: {
        type: "object", required: [rows], properties: { [rows]: { type: "array", items: { type: "object" } } },
      } } } },
      "404": notFoundResponse,
    },
  },
});

export const GET: APIRoute = () => {
  return jsonResponse({
    openapi: "3.1.0",
    info: {
      title: "TechCodex",
      version: SITE.version,
      summary: SITE.tagline,
      description: `${SITE.description}\n\n${SITE.disclaimer}`,
      contact: {
        name: `${SITE.maintainer.name} — ${SITE.maintainer.role}`,
        url: SITE.maintainer.url,
      },
      license: {
        name: "See repository and EUR-Lex reuse rules",
        url: SITE.github,
      },
    },
    servers: [{ url: SITE.url, description: "Canonical host" }],
    tags: [
      { name: "catalog", description: "Site-level indexes" },
      { name: "mcp", description: "Public read-only MCP (Streamable HTTP)" },
      { name: "modules", description: "Live and planned modules" },
      { name: "sections", description: "Query sections of a live module" },
    ],
    paths: {
      "/food.json": {
        get: {
          tags: ["catalog"], operationId: "getFoodLabelling",
          summary: "Food topics, provision links, corrections and language editions",
          description: "Selected EU food labelling provisions, publication roles, Dutch and English source links and checksums. Inspect the cited acts and national implementation for each decision.",
          responses: {
            "200": { description: "Selected EU and Dutch sources", content: { "application/json": { schema: {
              type: "object", required: ["reviewed", "topics", "limits", "editions"],
              properties: { reviewed: {type:"string",format:"date"}, topics: {type:"array",items:{type:"object"}},
                limits:{type:"string"}, editions:{type:"object"} },
            } } } },
          },
        },
      },
      "/standards/{law}.json": listPath("getHarmonisedStandards", "Harmonised standards by date",
        "References of harmonised standards cited in the Official Journal under one EU law, with listing dates, restrictions and sources. An edition that does not appear is not proof of absence.", "entries",
        [{ name: "law", in: "path", required: true, schema: { type: "string", enum: STANDARDS_LAWS } }]),
      "/vehicles/safety.json": listPath("getVehicleSafety", "Vehicle safety requirements by date",
        "Safety requirements for new vehicles under Regulation (EU) 2019/2144, Annex II, by category, with dates for new types and for all new vehicles.", "entries"),
      "/marine/equipment.json": listPath("getMarineEquipment", "Marine equipment testing standards and transition dates",
        "Testing standards per item and row under Implementing Regulation (EU) 2026/1434, with the last date for placing on board where one is printed.", "entries"),
      "/inspections.json": listPath("getInspectionDuties", "Statutory inspections per EU country",
        "Which periodic inspections the law requires for vehicles, buildings, installations and equipment, how often and by whom. Gaps are marked. A missing entry is not proof that there is no duty.", "countries"),
      "/progress.json": listPath("getCountryProgress", "Official EU lists per country",
        "Which EU countries appear on the official lists for digital identity wallets and Cyber Resilience Act bodies, with the source and date of each reading. An absent entry is not proof that nothing exists.", "countries"),
      "/freshness.json": listPath("getFreshness", "Source checks",
        "Last comparison with the official publisher per source. Compare checkedAt with the current time and maxAgeHours before relying on a dataset.", "sources"),
      "/accreditations/coverage.json": {
        get: {
          tags: ["catalog"],
          summary: "EU register coverage",
          description: "Authority links and national snapshot counts. Service listings are dated observations. A directory entry cannot establish accreditation.",
          operationId: "getAccreditationCoverage",
          responses: {
            "200": { description: "Register comparison", content: { "application/json": { schema: {
              type: "object", required: ["countries", "comparison", "totals", "readingGuide"],
              properties: {
                countries: { type: "array", items: { type: "object", required: ["code", "mode", "eaProfile", "snapshot", "listedBy"] } },
                comparison: { type: "object" }, totals: { type: "object" }, readingGuide: { type: "string" },
              },
            } } } },
            "404": notFoundResponse,
          },
        },
      },
      "/verification.json": {
        get: {
          tags: ["catalog"],
          summary: "Verification coverage",
          description: "Selected NL/DE evidence rows, revision matches, observation dates and rule IDs. Check the actual claim through MCP.",
          operationId: "getVerificationCoverage",
          responses: {
            "200": {description:"Public verification index",content:{"application/json":{schema:{
              type:"object",required:["version","snapshot","rules","records"],
              properties:{version:{type:"integer"},snapshot:{type:"object"},rules:{type:"array",items:{type:"string"}},
                records:{type:"array",items:{type:"object",required:["registration","standard","source","reviewedRevisionMatches"]}}}
            }}}},
            "404": notFoundResponse,
          },
        },
      },
      "/.well-known/mcp.json": {
        get: {
          tags: ["mcp"],
          summary: "MCP discovery document",
          description:
            "Standard well-known MCP server metadata. Points at https://techcodex.org/mcp (Streamable HTTP / JSON-RPC 2.0, no auth) and lists the read-only tools.",
          operationId: "getMcpWellKnown",
          responses: {
            "200": {
              description: "MCP discovery metadata",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/McpDescriptor" },
                },
              },
            },
            "404": notFoundResponse,
          },
        },
      },
      "/mcp": {
        get: {
          tags: ["mcp"],
          summary: "MCP endpoint descriptor",
          description:
            "JSON descriptor for the public MCP endpoint: Streamable HTTP URL, transport, auth=false, and the read-only tool names.",
          operationId: "getMcpDescriptor",
          responses: {
            "200": {
              description: "JSON descriptor (transport, tools, no auth)",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/McpDescriptor" },
                },
              },
            },
          },
        },
        options: {
          tags: ["mcp"],
          summary: "CORS preflight",
          description:
            "CORS preflight for POST /mcp. Allows any origin and the JSON-RPC methods used by Streamable HTTP clients.",
          operationId: "optionsMcp",
          responses: {
            "204": { description: "Access-Control-Allow-Origin: *" },
          },
        },
        post: {
          tags: ["mcp"],
          summary: "MCP Streamable HTTP (JSON-RPC 2.0)",
          description:
            "Public read-only MCP server. Methods: initialize, notifications/initialized, ping, tools/list, tools/call. Tools: list_modules, get_module, get_section, search_codex, get_article (249 full articles: Machinery 59, AI Act 119 including 4a/60a/75a–75d, CRA 71 with unconsolidated EHDS 32025R0327 Art. 104 on Arts. 13/31/32), get_definition (including RoHS 28 Art. 3 and PPWR 71 Art. 3 definitions), lookup_classification, lookup_inspection_requirements, lookup_substance, search_accredited_activities, find_accredited_companies, get_accreditation_scope, compare_accreditation_scopes, search_eu_accreditations. No authentication.",
          operationId: "postMcp",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/JsonRpcRequest" },
                examples: {
                  initialize: {
                    value: {
                      jsonrpc: "2.0",
                      id: 1,
                      method: "initialize",
                      params: {
                        protocolVersion: "2025-03-26",
                        capabilities: {},
                        clientInfo: { name: "example", version: "1.0" },
                      },
                    },
                  },
                  toolsList: {
                    value: { jsonrpc: "2.0", id: 2, method: "tools/list" },
                  },
                  search: {
                    value: {
                      jsonrpc: "2.0",
                      id: 3,
                      method: "tools/call",
                      params: {
                        name: "search_codex",
                        arguments: { query: "self-evolving", limit: 8 },
                      },
                    },
                  },
                  lookupSubstance: {
                    value: {
                      jsonrpc: "2.0",
                      id: 4,
                      method: "tools/call",
                      params: {
                        name: "lookup_substance",
                        arguments: { cas: "110-54-3" },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "JSON-RPC 2.0 response",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/JsonRpcResponse" },
                },
              },
            },
            "202": { description: "Notification acknowledged (no body)" },
          },
        },
      },
      "/catalog.json": {
        get: {
          tags: ["catalog"],
          summary: "Catalog metadata",
          description:
            "Site-level catalog: maintainer, lastVerified, machine endpoints, and every module (live and planned) with HTML / Markdown / JSON URLs.",
          operationId: "getCatalog",
          responses: {
            "200": {
              description: "Catalog object",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Catalog" },
                },
              },
            },
          },
        },
      },
      "/llms.txt": {
        get: {
          tags: ["catalog"],
          summary: "llms.txt index",
          description:
            "Concise plain-text index of TechCodex modules, MCP tools, and machine-readable formats for LLM crawlers.",
          operationId: "getLlmsTxt",
          responses: {
            "200": {
              description: "Plain-text llms.txt",
              content: { "text/plain": { schema: { type: "string" } } },
            },
          },
        },
      },
      "/llms-full.txt": {
        get: {
          tags: ["catalog"],
          summary: "Expanded llms.txt with section summaries",
          description:
            "Expanded plain-text index with live module summaries, section citations, and per-article URLs.",
          operationId: "getLlmsFullTxt",
          responses: {
            "200": {
              description: "Plain-text expanded index",
              content: { "text/plain": { schema: { type: "string" } } },
            },
          },
        },
      },
      "/modules/{slug}.json": {
        get: {
          tags: ["modules"],
          summary: "Module metadata (live or planned)",
          description:
            "Full module JSON: status, official source, lastVerified, section list, per-article indexes for Machinery (59), AI Act (119) and CRA (71) — 249 full articles total — plus AI Act / CRA / Battery / NIS2 / ESPR / RoHS+PPWR / Data Act count objects, and (for NACE Rev. 2.1) classification counts plus derivedCrosswalk: true. Planned modules have empty sections and no dataset records.",
          operationId: "getModule",
          parameters: [
            {
              name: "slug",
              in: "path",
              required: true,
              schema: { type: "string" },
              examples: {
                machinery: { value: "eu-machinery-regulation-2023-1230" },
                nace: { value: "eu-nace-rev-2-1-hs-cn" },
              },
            },
          ],
          responses: {
            "200": {
              description: "Module JSON",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Module" },
                },
              },
            },
            "404": notFoundResponse,
          },
        },
      },
      "/modules/{slug}/{section}.json": {
        get: {
          tags: ["sections"],
          summary: "Section body, citations and structured items",
          description:
            "One live section: summary, official source, citations, rendered blocks, and structured items (articles, definitions, annex rows, NACE codes, correspondence rows, derived CN/HS fallbacks).",
          operationId: "getSection",
          parameters: [
            {
              name: "slug",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
            {
              name: "section",
              in: "path",
              required: true,
              schema: {
                type: "string",
                enum: [
                  "overview",
                  "articles",
                  "scope",
                  "timeline",
                  "definitions",
                  "annex-i",
                  "economic-operators",
                  "conformity-assessment",
                  "annex-iii",
                  "annex-iv",
                  "nace-rev-2-1",
                  "nace-correspondence",
                  "cn-hs-crosswalk",
                  "svhc-candidate-list",
                  "occupational-exposure-limits",
                  "article-5",
                  "gpai",
                  "article-13",
                  "article-14",
                  "article-24",
                  "scope-categories",
                  "substances-recycled-content",
                  "collection-recycling",
                  "battery-passport",
                  "conformity-operators",
                  "scope-entities",
                  "annex-i-sectors",
                  "annex-ii-sectors",
                  "risk-management-reporting",
                  "enforcement-fines",
                  "ecodesign-parameters",
                  "digital-product-passport",
                  "unsold-goods-destruction",
                  "working-plan-enforcement",
                ],
              },
            },
          ],
          responses: {
            "200": {
              description: "Section JSON",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Section" },
                },
              },
            },
            "404": notFoundResponse,
          },
        },
      },
      "/modules/{slug}/articles/{article}.json": {
        get: {
          tags: ["sections"],
          summary: "One verified article (verbatim consolidated text)",
          description:
            "One verified article from a module that publishes a per-article dataset: EU Machinery Regulation 2023/1230 (59 articles), EU AI Act 2024/1689 (119 articles including 4a, 60a, 75a–75d), or EU Cyber Resilience Act 2024/2847 (71 articles; unconsolidated EHDS 32025R0327 Art. 104 on Articles 13, 31 and 32). 249 full articles total. Includes verbatim consolidated text, citations, consolidation ID, official EUR-Lex URL, and canonical TechCodex HTML / Markdown / JSON URLs.",
          operationId: "getArticle",
          parameters: [
            {
              name: "slug",
              in: "path",
              required: true,
              schema: { type: "string" },
              examples: {
                machinery: { value: "eu-machinery-regulation-2023-1230" },
                aiAct: { value: "eu-ai-act-2024-1689" },
                cra: { value: "eu-cra-2024-2847" },
              },
            },
            {
              name: "article",
              in: "path",
              required: true,
              schema: { type: "string" },
              examples: {
                art3: { value: "article-3" },
                art25a: { value: "article-25a" },
                art54: { value: "article-54" },
                art4a: { value: "article-4a" },
                art75a: { value: "article-75a" },
                art13: { value: "article-13" },
              },
            },
          ],
          responses: {
            "200": {
              description: "Article JSON with verbatim text, consolidation ID and EUR-Lex source",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Article" },
                },
              },
            },
            "404": notFoundResponse,
          },
        },
      },
    },
    components: {
      schemas: {
        NotFound: {
          type: "object",
          required: ["error", "status"],
          properties: {
            error: { type: "string", enum: ["Not found"] },
            status: { type: "integer", enum: [404] },
          },
          example: JSON_NOT_FOUND,
        },
        TechCodexMeta: {
          type: "object",
          required: ["version", "generated", "disclaimer"],
          properties: {
            version: { type: "string" },
            generated: { type: "string", format: "date" },
            disclaimer: { type: "string" },
          },
        },
        SourceRef: {
          type: "object",
          required: ["name", "url"],
          properties: {
            name: { type: "string" },
            url: { type: "string", format: "uri" },
            celex: { type: "string" },
          },
        },
        McpDescriptor: {
          type: "object",
          properties: {
            url: { type: "string", format: "uri" },
            transport: { type: "string", enum: ["streamable-http"] },
            auth: { type: "boolean" },
            tools: { type: "array", items: { type: "string" } },
          },
        },
        JsonRpcRequest: {
          type: "object",
          required: ["jsonrpc", "method"],
          properties: {
            jsonrpc: { type: "string", enum: ["2.0"] },
            id: { type: ["string", "number", "null"] },
            method: { type: "string" },
            params: { type: "object" },
          },
        },
        JsonRpcResponse: {
          type: "object",
          properties: {
            jsonrpc: { type: "string", enum: ["2.0"] },
            id: { type: ["string", "number", "null"] },
            result: {},
            error: { type: "object" },
          },
        },
        Catalog: {
          type: "object",
          required: ["name", "modules"],
          properties: {
            name: { type: "string" },
            url: { type: "string", format: "uri" },
            version: { type: "string" },
            lastVerified: { type: "string", format: "date" },
            disclaimer: { type: "string" },
            modules: {
              type: "array",
              items: { $ref: "#/components/schemas/ModuleListItem" },
            },
          },
        },
        ModuleListItem: {
          type: "object",
          required: ["id", "slug", "title", "status", "html", "md", "json"],
          properties: {
            id: { type: "string" },
            slug: { type: "string" },
            title: { type: "string" },
            status: { type: "string", enum: ["live", "planned"] },
            version: { type: ["string", "null"] },
            officialSource: {
              oneOf: [{ $ref: "#/components/schemas/SourceRef" }, { type: "null" }],
            },
            effectiveDate: { type: ["string", "null"], format: "date" },
            lastVerified: { type: ["string", "null"], format: "date" },
            html: { type: "string", format: "uri" },
            md: { type: "string", format: "uri" },
            json: { type: "string", format: "uri" },
            license: { type: "string", format: "uri" },
          },
        },
        SectionListItem: {
          type: "object",
          required: ["id", "slug", "title", "html", "md", "json"],
          properties: {
            id: { type: "string" },
            slug: { type: "string" },
            title: { type: "string" },
            summary: { type: "string" },
            citations: { type: "array", items: { type: "string" } },
            html: { type: "string", format: "uri" },
            md: { type: "string", format: "uri" },
            json: { type: "string", format: "uri" },
            itemCount: { type: "integer" },
          },
        },
        ModuleRecord: {
          type: "object",
          required: ["id", "slug", "title", "status", "html", "md", "json"],
          properties: {
            id: { type: "string" },
            slug: { type: "string" },
            title: { type: "string" },
            shortTitle: { type: "string" },
            status: { type: "string", enum: ["live", "planned"] },
            version: { type: ["string", "null"] },
            officialCitation: { type: ["string", "null"] },
            officialSource: {
              oneOf: [{ $ref: "#/components/schemas/SourceRef" }, { type: "null" }],
            },
            effectiveDate: { type: ["string", "null"], format: "date" },
            lastVerified: { type: ["string", "null"], format: "date" },
            publishedDate: { type: ["string", "null"], format: "date" },
            summary: { type: "string" },
            canonical: { type: "string", format: "uri" },
            html: { type: "string", format: "uri" },
            md: { type: "string", format: "uri" },
            json: { type: "string", format: "uri" },
            sections: {
              type: "array",
              items: { $ref: "#/components/schemas/SectionListItem" },
            },
            articles: {
              type: "array",
              items: { $ref: "#/components/schemas/ArticleListItem" },
            },
            classifications: { type: "object" },
            derivedCrosswalk: { type: "boolean" },
          },
        },
        Module: {
          type: "object",
          required: ["techcodex", "module"],
          properties: {
            techcodex: { $ref: "#/components/schemas/TechCodexMeta" },
            module: { $ref: "#/components/schemas/ModuleRecord" },
          },
        },
        CatalogItem: {
          type: "object",
          required: ["id", "citation", "title", "text"],
          properties: {
            id: { type: "string" },
            citation: { type: "string" },
            title: { type: "string" },
            text: { type: "string" },
            part: { type: "string" },
            href: { type: "string" },
            html: { type: "string", format: "uri" },
            md: { type: "string", format: "uri" },
            json: { type: "string", format: "uri" },
          },
        },
        SectionRecord: {
          type: "object",
          required: ["id", "slug", "title", "summary", "citations", "source"],
          properties: {
            id: { type: "string" },
            slug: { type: "string" },
            title: { type: "string" },
            summary: { type: "string" },
            citations: { type: "array", items: { type: "string" } },
            source: { $ref: "#/components/schemas/SourceRef" },
            canonical: { type: "string", format: "uri" },
            html: { type: "string", format: "uri" },
            md: { type: "string", format: "uri" },
            json: { type: "string", format: "uri" },
          },
        },
        Section: {
          type: "object",
          required: ["techcodex", "module", "section"],
          properties: {
            techcodex: { $ref: "#/components/schemas/TechCodexMeta" },
            module: {
              type: "object",
              properties: {
                id: { type: "string" },
                slug: { type: "string" },
                title: { type: "string" },
                status: { type: "string", enum: ["live", "planned"] },
                version: { type: ["string", "null"] },
              },
            },
            section: { $ref: "#/components/schemas/SectionRecord" },
            blocks: { type: "array", items: { type: "object" } },
            items: {
              type: "array",
              items: { $ref: "#/components/schemas/CatalogItem" },
            },
          },
        },
        ArticleListItem: {
          type: "object",
          properties: {
            number: { type: "string" },
            citation: { type: "string" },
            title: { type: "string" },
            chapter: { type: "string" },
            html: { type: "string", format: "uri" },
            md: { type: "string", format: "uri" },
            json: { type: "string", format: "uri" },
          },
        },
        ArticleCrossReferences: {
          type: "object",
          properties: {
            articles_of_this_regulation: { type: "array", items: { type: "string" } },
            annexes: { type: "array", items: { type: "string" } },
            chapters: { type: "array", items: { type: "string" } },
            external_provisions_and_eu_acts: { type: "array", items: { type: "string" } },
          },
        },
        ArticleRecord: {
          type: "object",
          required: ["article", "article_number", "title", "verbatim_text"],
          properties: {
            id: { type: "string" },
            article: { type: "string" },
            article_number: { type: "string" },
            title: { type: "string" },
            chapter: { type: "string" },
            chapter_title: { type: "string" },
            section: { type: ["string", "null"] },
            inserted_by: { type: ["string", "null"] },
            amended_by: { type: "array", items: { type: "object" } },
            amendment_markers_in_text: { type: "array", items: { type: "string" } },
            preceding_consolidation_marker: { type: ["string", "null"] },
            title_note: { type: ["string", "null"] },
            corrected_by: { type: "array", items: { type: "object" } },
            c1_corrected_dates_in_article: { type: "array", items: { type: "string" } },
            application_dates: { type: ["object", "null"] },
            key_points_note: { type: "string" },
            key_points: { type: "array", items: { type: "object", properties: { paragraph: { type: ["string", "null"] }, text: { type: "string" }, truncated: { type: "boolean" } } }, description: "Opening words per paragraph. truncated: true means that text is left out." },
            unconsolidated_amendment: { type: ["object", "null"] },
            core_obligation_or_scope: { type: "string" },
            exemptions_or_carve_outs: { type: "string", description: "Summary by TechCodex, possibly incomplete. Never states that there are no exceptions." },
            exception_passages_note: { type: "string" },
            exception_passages: { type: "array", description: "Sentences from verbatim_text with exception wording, found by a word search.", items: { type: "object", properties: { paragraph: { type: ["string", "null"] }, point: { type: ["string", "null"] }, text: { type: "string" }, list_follows: { type: "boolean" } } } },
            cross_references: { $ref: "#/components/schemas/ArticleCrossReferences" },
            dates_mentioned_in_article: { type: "array", items: { type: "string" } },
            transition_application_review_dates: { type: "string" },
            verbatim_text: { type: "string" },
            verbatim_text_with_consolidation_markers: { type: "string" },
            citation: { type: "string" },
            consolidationId: { type: "string" },
            officialSource: { $ref: "#/components/schemas/SourceRef" },
            canonical: { type: "string", format: "uri" },
            html: { type: "string", format: "uri" },
            md: { type: "string", format: "uri" },
            json: { type: "string", format: "uri" },
          },
        },
        Article: {
          type: "object",
          required: ["techcodex", "module", "article"],
          properties: {
            techcodex: { $ref: "#/components/schemas/TechCodexMeta" },
            module: {
              type: "object",
              properties: {
                id: { type: "string" },
                slug: { type: "string" },
                title: { type: "string" },
                status: { type: "string" },
                version: { type: ["string", "null"] },
              },
            },
            article: { $ref: "#/components/schemas/ArticleRecord" },
            consolidationId: { type: "string" },
            officialSource: { $ref: "#/components/schemas/SourceRef" },
            canonical: { type: "string", format: "uri" },
            html: { type: "string", format: "uri" },
            md: { type: "string", format: "uri" },
            json: { type: "string", format: "uri" },
          },
        },
        Definition: {
          type: "object",
          required: ["number", "term", "verbatim_text"],
          properties: {
            number: { type: "integer" },
            label: { type: "string" },
            term: { type: "string" },
            citation: { type: "string" },
            verbatim_text: { type: "string" },
            verbatim: { type: "string" },
            subpoints: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  label: { type: "string" },
                  text: { type: "string" },
                },
              },
            },
            inserted_by: { type: ["string", "null"] },
            slug: { type: "string" },
            html: { type: "string", format: "uri" },
            md: { type: "string", format: "uri" },
            json: { type: "string", format: "uri" },
          },
        },
      },
    },
  });
};
