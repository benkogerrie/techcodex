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
      { name: "modules", description: "Live and planned modules" },
      { name: "sections", description: "Query sections of a live module" },
    ],
    paths: {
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
    },
    components: {
      schemas: {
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
      },
    },
  });
};
