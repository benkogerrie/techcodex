import { allModules, findLiveModule, findModule, liveModules } from "../../data/catalog";
import {
  CONSOLIDATION_ID,
  EURLEX_CONSOLIDATED_URL,
  findArticle,
  findDefinition,
  definitionUrls,
  machinerySourceRef,
} from "../../data/machinery/deepdive";
import { MACHINERY_SLUG } from "../../data/machinery/meta";
import { SITE } from "../../data/site";
import { articleToJson, isLive, moduleToJson, plannedToJson, sectionToJson } from "../markdown";
import type { ModuleDoc, PlannedModule, SectionDoc } from "../types";
import { READ_ONLY_ANNOTATIONS } from "./protocol";
import { searchCodex } from "./search";

export type ToolError = { code: "invalid_params" | "not_found"; message: string; data?: unknown };

export type ToolOk = { ok: true; data: unknown };
export type ToolFail = { ok: false; error: ToolError };
export type ToolOutcome = ToolOk | ToolFail;

type JsonSchema = Record<string, unknown>;

export type McpTool = {
  name: string;
  description: string;
  inputSchema: JsonSchema;
  annotations: typeof READ_ONLY_ANNOTATIONS;
  handler: (args: Record<string, unknown>) => ToolOutcome;
};

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asStatus(value: unknown): "live" | "planned" | "all" | undefined {
  if (value === undefined || value === null || value === "") return "all";
  if (value === "live" || value === "planned" || value === "all") return value;
  return undefined;
}

function formatUrls(slug: string, sectionSlug?: string) {
  const path = sectionSlug ? `/modules/${slug}/${sectionSlug}` : `/modules/${slug}`;
  return {
    html: `${SITE.url}${path}`,
    md: `${SITE.url}${path}.md`,
    json: `${SITE.url}${path}.json`,
  };
}

export function moduleIdentifiers(mod: ModuleDoc | PlannedModule): {
  celex: string | null;
  consolidationId: string | null;
} {
  const celex = mod.officialSource?.celex ?? null;
  if (!isLive(mod)) {
    return { celex, consolidationId: null };
  }
  for (const section of mod.sections) {
    const id = section.source.celex;
    if (id && id !== celex) return { celex, consolidationId: id };
  }
  const first = mod.sections[0]?.source.celex ?? null;
  return { celex, consolidationId: first };
}

function listItem(mod: ModuleDoc | PlannedModule) {
  const ids = moduleIdentifiers(mod);
  return {
    id: mod.id,
    slug: mod.slug,
    title: mod.title,
    status: mod.status,
    version: mod.version,
    celex: ids.celex,
    consolidationId: ids.consolidationId,
    effectiveDate: mod.effectiveDate,
    lastVerified: mod.lastVerified,
    officialCitation: mod.officialCitation,
    officialSource: mod.officialSource,
    summary: mod.summary,
    ...formatUrls(mod.slug),
  };
}

function isFail(value: ModuleDoc | PlannedModule | ToolFail | { mod: ModuleDoc; section: SectionDoc }): value is ToolFail {
  return "ok" in value && value.ok === false;
}

function resolveModule(raw: Record<string, unknown>): ModuleDoc | PlannedModule | ToolFail {
  const key = asString(raw.module) ?? asString(raw.slug) ?? asString(raw.id);
  if (!key) {
    return {
      ok: false,
      error: {
        code: "invalid_params",
        message: "Missing required parameter: module (slug or id).",
      },
    };
  }
  const found = findModule(key) ?? allModules.find((m) => m.id === key);
  if (!found) {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `Unknown module: ${key}`,
        data: { module: key },
      },
    };
  }
  return found;
}

function resolveLiveSection(
  raw: Record<string, unknown>,
): { mod: ModuleDoc; section: SectionDoc } | ToolFail {
  const moduleKey = asString(raw.module) ?? asString(raw.slug);
  const sectionKey = asString(raw.section) ?? asString(raw.sectionSlug);
  if (!moduleKey) {
    return {
      ok: false,
      error: {
        code: "invalid_params",
        message: "Missing required parameter: module.",
      },
    };
  }
  if (!sectionKey) {
    return {
      ok: false,
      error: {
        code: "invalid_params",
        message: "Missing required parameter: section.",
      },
    };
  }
  const mod =
    findLiveModule(moduleKey) ?? liveModules.find((m) => m.id === moduleKey);
  if (!mod) {
    const any = findModule(moduleKey) ?? allModules.find((m) => m.id === moduleKey);
    if (any && any.status === "planned") {
      return {
        ok: false,
        error: {
          code: "not_found",
          message: `Module ${moduleKey} is planned and has no published sections.`,
          data: { module: moduleKey, section: sectionKey },
        },
      };
    }
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `Unknown module: ${moduleKey}`,
        data: { module: moduleKey },
      },
    };
  }
  const section = mod.sections.find((s) => s.slug === sectionKey || s.id === sectionKey);
  if (!section) {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `Unknown section: ${sectionKey}`,
        data: { module: mod.slug, section: sectionKey },
      },
    };
  }
  return { mod, section };
}

function listModules(args: Record<string, unknown>): ToolOutcome {
  const status = asStatus(args.status);
  if (!status) {
    return {
      ok: false,
      error: {
        code: "invalid_params",
        message: 'Invalid status. Use "live", "planned", or "all".',
        data: { status: args.status },
      },
    };
  }
  const modules =
    status === "all"
      ? allModules
      : allModules.filter((m) => m.status === status);
  return {
    ok: true,
    data: {
      techcodex: { version: SITE.version, disclaimer: SITE.disclaimer },
      count: modules.length,
      status,
      modules: modules.map(listItem),
    },
  };
}

function getModule(args: Record<string, unknown>): ToolOutcome {
  const resolved = resolveModule(args);
  if (isFail(resolved)) return resolved;
  const mod = resolved;
  const ids = moduleIdentifiers(mod);
  const payload = isLive(mod) ? moduleToJson(mod) : plannedToJson(mod);
  return {
    ok: true,
    data: {
      ...payload,
      module: {
        ...payload.module,
        celex: ids.celex,
        consolidationId: ids.consolidationId,
      },
    },
  };
}

function getSection(args: Record<string, unknown>): ToolOutcome {
  const resolved = resolveLiveSection(args);
  if (isFail(resolved)) return resolved;
  const { mod, section } = resolved;
  const payload = sectionToJson(mod, section);
  const ids = moduleIdentifiers(mod);
  return {
    ok: true,
    data: {
      ...payload,
      section: {
        ...payload.section,
        consolidationId: section.source.celex ?? ids.consolidationId,
        officialSource: section.source,
      },
    },
  };
}

function resolveMachineryModule(raw: Record<string, unknown>): ModuleDoc | ToolFail {
  const resolved = resolveModule(raw);
  if (isFail(resolved)) return resolved;
  if (!isLive(resolved) || resolved.slug !== MACHINERY_SLUG) {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `No article/definition deep-dive is published for module: ${resolved.slug}`,
        data: { module: resolved.slug },
      },
    };
  }
  return resolved;
}

function getArticle(args: Record<string, unknown>): ToolOutcome {
  const resolved = resolveMachineryModule(args);
  if (isFail(resolved)) return resolved;
  const articleKey =
    asString(args.article) ?? asString(args.number) ?? asString(args.id);
  if (!articleKey) {
    return {
      ok: false,
      error: {
        code: "invalid_params",
        message: 'Missing required parameter: article (e.g. "3", "25a", "54").',
      },
    };
  }
  const article = findArticle(articleKey);
  if (!article) {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `Unknown article: ${articleKey}`,
        data: { module: resolved.slug, article: articleKey },
      },
    };
  }
  const payload = articleToJson(resolved, article);
  const source = machinerySourceRef();
  return {
    ok: true,
    data: {
      ...payload,
      consolidationId: CONSOLIDATION_ID,
      officialSource: source,
      eurlex: EURLEX_CONSOLIDATED_URL,
    },
  };
}

function getDefinition(args: Record<string, unknown>): ToolOutcome {
  const resolved = resolveMachineryModule(args);
  if (isFail(resolved)) return resolved;
  const defKey =
    asString(args.definition) ??
    asString(args.term) ??
    asString(args.number) ??
    asString(args.slug);
  if (!defKey) {
    return {
      ok: false,
      error: {
        code: "invalid_params",
        message: "Missing required parameter: definition (number, term, or slug).",
      },
    };
  }
  const def = findDefinition(defKey);
  if (!def) {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `Unknown Article 3 definition: ${defKey}`,
        data: { module: resolved.slug, definition: defKey },
      },
    };
  }
  const urls = definitionUrls(def);
  const source = machinerySourceRef();
  return {
    ok: true,
    data: {
      techcodex: { version: SITE.version, disclaimer: SITE.disclaimer },
      module: { id: resolved.id, slug: resolved.slug, title: resolved.title },
      definition: {
        number: def.number,
        label: def.label,
        term: def.term,
        citation: `Article 3, point ${def.label}`,
        verbatim: def.verbatim_text,
        subpoints: def.subpoints,
        inserted_by: def.inserted_by,
        slug: urls.fragment,
      },
      consolidationId: CONSOLIDATION_ID,
      officialSource: source,
      eurlex: EURLEX_CONSOLIDATED_URL,
      canonical: urls.canonical,
      html: urls.html,
      md: urls.md,
      json: urls.json,
    },
  };
}

function search(args: Record<string, unknown>): ToolOutcome {
  const query = asString(args.query) ?? asString(args.q);
  if (!query) {
    return {
      ok: false,
      error: {
        code: "invalid_params",
        message: "Missing required parameter: query.",
      },
    };
  }
  let limit: number | undefined;
  if (args.limit !== undefined) {
    if (typeof args.limit !== "number" || !Number.isFinite(args.limit)) {
      return {
        ok: false,
        error: {
          code: "invalid_params",
          message: "limit must be a number.",
          data: { limit: args.limit },
        },
      };
    }
    limit = args.limit;
  }
  const moduleFilter = asString(args.module);
  const hits = searchCodex(query, { limit, module: moduleFilter });
  return {
    ok: true,
    data: {
      techcodex: { version: SITE.version, disclaimer: SITE.disclaimer },
      query,
      count: hits.length,
      hits,
    },
  };
}

export const TOOLS: McpTool[] = [
  {
    name: "list_modules",
    description:
      "List TechCodex modules with status, version, CELEX / consolidation ID, effective date, and HTML / Markdown / JSON URLs. Optional status filter: live, planned, or all (default).",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        status: {
          type: "string",
          enum: ["live", "planned", "all"],
          description: "Filter by publication status. Default: all.",
        },
      },
    },
    annotations: READ_ONLY_ANNOTATIONS,
    handler: listModules,
  },
  {
    name: "get_module",
    description:
      "Return full metadata and the section list for one module (live or planned), identified by slug or id.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["module"],
      properties: {
        module: {
          type: "string",
          description: "Module slug or id, e.g. eu-machinery-regulation-2023-1230.",
        },
        slug: { type: "string", description: "Alias of module." },
        id: { type: "string", description: "Alias of module." },
      },
    },
    annotations: READ_ONLY_ANNOTATIONS,
    handler: getModule,
  },
  {
    name: "get_section",
    description:
      "Return one live section’s body, citations, consolidation ID, official EUR-Lex source, and canonical TechCodex URLs.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["module", "section"],
      properties: {
        module: {
          type: "string",
          description: "Module slug or id.",
        },
        section: {
          type: "string",
          description: "Section slug or id, e.g. definitions, annex-i.",
        },
        slug: { type: "string", description: "Alias of module." },
        sectionSlug: { type: "string", description: "Alias of section." },
      },
    },
    annotations: READ_ONLY_ANNOTATIONS,
    handler: getSection,
  },
  {
    name: "search_codex",
    description:
      "Keyword search across live modules, all 59 Machinery Regulation articles (including 25a–25e), all 38 Article 3 definitions, Annex I Parts A and B, and other published sections. Returns ranked hits with snippets and exact source references from the published datasets only.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["query"],
      properties: {
        query: { type: "string", description: "Search string." },
        q: { type: "string", description: "Alias of query." },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 50,
          description: "Max hits to return (default 10).",
        },
        module: {
          type: "string",
          description: "Restrict search to one module slug or id.",
        },
      },
    },
    annotations: READ_ONLY_ANNOTATIONS,
    handler: search,
  },
  {
    name: "get_article",
    description:
      "Return one verified article of a live module (e.g. article \"3\", \"25a\", or \"54\"), including verbatim consolidated text, citations, consolidation ID 02023R1230-20260727, official EUR-Lex link, and canonical TechCodex HTML / Markdown / JSON URLs.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["module", "article"],
      properties: {
        module: {
          type: "string",
          description: "Module slug or id, e.g. eu-machinery-regulation-2023-1230.",
        },
        article: {
          type: "string",
          description: 'Article number, e.g. "3", "25a", "54", or "article-25a".',
        },
        number: { type: "string", description: "Alias of article." },
        slug: { type: "string", description: "Alias of module." },
      },
    },
    annotations: READ_ONLY_ANNOTATIONS,
    handler: getArticle,
  },
  {
    name: "get_definition",
    description:
      "Return one verified Article 3 definition by number, term, or slug, including exact definition text, citation, consolidation ID, official EUR-Lex link, and canonical TechCodex URLs.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["module", "definition"],
      properties: {
        module: {
          type: "string",
          description: "Module slug or id.",
        },
        definition: {
          type: "string",
          description: 'Definition number, term, or slug, e.g. "1", "machinery", "crisis-relevant-goods".',
        },
        term: { type: "string", description: "Alias of definition." },
        number: { type: "string", description: "Alias of definition." },
        slug: { type: "string", description: "Alias of module, or definition slug if definition is omitted." },
      },
    },
    annotations: READ_ONLY_ANNOTATIONS,
    handler: getDefinition,
  },
];

export const TOOL_NAMES = TOOLS.map((t) => t.name);

export function listToolDescriptors() {
  return TOOLS.map(({ name, description, inputSchema, annotations }) => ({
    name,
    description,
    inputSchema,
    annotations,
  }));
}

export function findTool(name: string): McpTool | undefined {
  return TOOLS.find((t) => t.name === name);
}
