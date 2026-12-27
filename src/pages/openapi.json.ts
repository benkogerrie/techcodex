import type { APIRoute } from "astro";
import { SITE } from "../data/site";
import { jsonResponse } from "../lib/markdown";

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
          },
        },
      },
      "/mcp": {
        get: {
          tags: ["mcp"],
          summary: "MCP endpoint descriptor",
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
          operationId: "optionsMcp",
          responses: {
            "204": { description: "Access-Control-Allow-Origin: *" },
          },
        },
        post: {
          tags: ["mcp"],
          summary: "MCP Streamable HTTP (JSON-RPC 2.0)",
          description:
            "Public read-only MCP server. Methods: initialize, notifications/initialized, ping, tools/list, tools/call. Tools: list_modules, get_module, get_section, search_codex, get_article, get_definition. No authentication.",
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
          operationId: "getModule",
          parameters: [
            {
              name: "slug",
              in: "path",
              required: true,
              schema: { type: "string" },
              examples: {
                machinery: { value: "eu-machinery-regulation-2023-1230" },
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
          },
        },
      },
      "/modules/{slug}/{section}.json": {
        get: {
          tags: ["sections"],
          summary: "Section body, citations and structured items",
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
          },
        },
      },
      "/modules/{slug}/articles/{article}.json": {
        get: {
          tags: ["sections"],
          summary: "One Machinery Regulation article (verbatim consolidated text)",
          operationId: "getArticle",
          parameters: [
            {
              name: "slug",
              in: "path",
              required: true,
              schema: { type: "string" },
              examples: {
                machinery: { value: "eu-machinery-regulation-2023-1230" },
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
          },
        },
      },
    },
    components: {
      schemas: {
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
        JsonRpcResponse: { type: "object" },
        Catalog: {
          type: "object",
          required: ["name", "modules"],
          properties: {
            name: { type: "string" },
            url: { type: "string", format: "uri" },
            version: { type: "string" },
            lastVerified: { type: "string" },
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
            officialSource: { type: ["object", "null"] },
            effectiveDate: { type: ["string", "null"] },
            lastVerified: { type: ["string", "null"] },
            html: { type: "string", format: "uri" },
            md: { type: "string", format: "uri" },
            json: { type: "string", format: "uri" },
          },
        },
        Module: { type: "object" },
        Section: {
          type: "object",
          properties: {
            section: { type: "object" },
            blocks: { type: "array" },
            items: { type: "array" },
          },
        },
        Article: {
          type: "object",
          properties: {
            article: { type: "object" },
            consolidationId: { type: "string" },
            officialSource: { type: "object" },
          },
        },
      },
    },
  });
};
