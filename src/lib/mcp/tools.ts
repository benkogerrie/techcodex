import { compactArticle } from "./compact.js";
import { foodTool } from "./food";
import { verificationTools } from "./verification";
import { dataArticle } from "../verification/data-articles.js";
import { countries, equipment, inspectionSlug } from "../../data/inspections";
import { euTool } from "./eu";
import { freshnessTool } from "./freshness";
import { countryProgressTool } from "./country-progress";
import { inspectionDutiesTool } from "./inspection-duties";
import { rvaTools } from "./rva";
import { referenceModules } from "../../data/reference";
import { allModules, findLiveModule, findModule, liveModules } from "../../data/catalog";
import { cnCodesUnder, lookupClassification } from "../../data/nace/lookup";
import { NACE_SLUG } from "../../data/nace/meta";
import { lookupSubstance } from "../../data/reach/lookup";
import { REACH_SLUG } from "../../data/reach/meta";
import {
  CONSOLIDATION_ID,
  EURLEX_CONSOLIDATED_URL,
  findDefinition,
  definitionUrls,
  machinerySourceRef,
} from "../../data/machinery/deepdive";
import {
  ARTICLE_TOTAL,
  articleAssetPath,
  findArticleMeta,
  isArticleModuleSlug,
} from "../articles";
import { MACHINERY_SLUG } from "../../data/machinery/meta";
import {
  AI_ACT_CONSOLIDATION_ID,
  AI_ACT_EURLEX_CONSOLIDATED,
  AI_ACT_SLUG,
  aiActSourceRef,
} from "../../data/ai-act/meta";
import {
  findDefinition as findAiActDefinition,
  definitionUrls as aiActDefinitionUrls,
  originInsertedBy,
} from "../../data/ai-act/source";
import {
  CRA_CONSOLIDATION_ID,
  CRA_EURLEX_CONSOLIDATED,
  CRA_SLUG,
  craSourceRef,
} from "../../data/cra/meta";
import {
  findDefinition as findCraDefinition,
  definitionUrls as craDefinitionUrls,
} from "../../data/cra/source";
import {
  BATTERY_CONSOLIDATION_ID,
  BATTERY_EURLEX_CONSOLIDATED,
  BATTERY_SLUG,
  batterySourceRef,
} from "../../data/battery/meta";
import {
  findDefinition as findBatteryDefinition,
  definitionUrls as batteryDefinitionUrls,
} from "../../data/battery/source";
import {
  NIS2_CONSOLIDATION_ID,
  NIS2_EURLEX_CONSOLIDATED,
  NIS2_SLUG,
  nis2SourceRef,
} from "../../data/nis2/meta";
import {
  findDefinition as findNis2Definition,
  definitionUrls as nis2DefinitionUrls,
} from "../../data/nis2/source";
import {
  ESPR_CONSOLIDATION_ID,
  ESPR_EURLEX_CONSOLIDATED,
  ESPR_SLUG,
  esprSectionAssetPath,
  esprSourceRef,
} from "../../data/espr/meta";
import {
  findDefinitionMeta as findEsprDefinitionMeta,
  definitionUrls as esprDefinitionUrls,
} from "../../data/espr/lookup";
import {
  PPWR_CELEX_BASE,
  PPWR_EURLEX_BASE,
  ROHS_CONSOLIDATION_ID,
  ROHS_EURLEX_CONSOLIDATED,
  ROHS_PPWR_SLUG,
  ppwrSourceRef,
  rohsPpwrSectionAssetPath,
  rohsSourceRef,
} from "../../data/rohs-ppwr/meta";
import {
  findDefinitionMeta as findRohsPpwrDefinitionMeta,
  definitionUrls as rohsPpwrDefinitionUrls,
} from "../../data/rohs-ppwr/lookup";
import {
  DATA_ACT_CELEX_BASE,
  DATA_ACT_EURLEX_BASE,
  DATA_ACT_SLUG,
  dataActSectionAssetPath,
  dataActSourceRef,
} from "../../data/data-act/meta";
import {
  findDefinitionMeta as findDataActDefinitionMeta,
  definitionUrls as dataActDefinitionUrls,
} from "../../data/data-act/lookup";
import { SITE } from "../../data/site";
import { isLive, moduleToJson, plannedToJson, sectionToJson } from "../markdown";
import type { ModuleDoc, PlannedModule, SectionDoc } from "../types";
import { READ_ONLY_ANNOTATIONS } from "./protocol";
import { searchWithMatch } from "./search";

export type ToolError = { code: "invalid_params" | "not_found"; message: string; data?: unknown };

export type ToolOk = { ok: true; data: unknown };
export type ToolFail = { ok: false; error: ToolError };
export type ToolOutcome = ToolOk | ToolFail;

export type ToolContext = {
  request: Request;
  env?: {
    ASSETS?: {
      fetch: (request: Request) => Promise<Response>;
    };
  };
};

type JsonSchema = Record<string, unknown>;

export type McpTool = {
  name: string;
  description: string;
  inputSchema: JsonSchema;
  annotations: typeof READ_ONLY_ANNOTATIONS;
  handler: (args: Record<string, unknown>, ctx: ToolContext) => ToolOutcome | Promise<ToolOutcome>;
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
  if (!isLive(mod) || mod.slug === "eu-food-law") {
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

async function fetchAssetJson(
  ctx: ToolContext,
  path: string,
  notFound: ToolError,
): Promise<{ ok: true; data: unknown } | ToolFail> {
  const assets = ctx.env?.ASSETS;
  if (!assets?.fetch) {
    return {
      ok: false,
      error: {
        ...notFound,
        message: `${notFound.message} (missing env.ASSETS.fetch)`,
      },
    };
  }
  const response = await assets.fetch(new Request(new URL(path, ctx.request.url)));
  if (!response.ok) {
    return {
      ok: false,
      error: {
        ...notFound,
        data: { ...(typeof notFound.data === "object" && notFound.data ? notFound.data : {}), status: response.status },
      },
    };
  }
  try {
    return { ok: true, data: await response.json() };
  } catch {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `Asset was not valid JSON: ${path}`,
        data: { path },
      },
    };
  }
}

async function getSection(args: Record<string, unknown>, ctx: ToolContext): Promise<ToolOutcome> {
  const resolved = resolveLiveSection(args);
  if (isFail(resolved)) return resolved;
  const { mod, section } = resolved;
  const ids = moduleIdentifiers(mod);
  const reference = referenceModules.includes(mod) || mod.slug === inspectionSlug;
  if (reference || mod.slug === ESPR_SLUG || mod.slug === ROHS_PPWR_SLUG || mod.slug === DATA_ACT_SLUG) {
    const assetPath =
      mod.slug === ESPR_SLUG
        ? esprSectionAssetPath(section.slug)
        : mod.slug === ROHS_PPWR_SLUG
          ? rohsPpwrSectionAssetPath(section.slug)
          : reference
            ? `/modules/${mod.slug}/${section.slug}.json`
            : dataActSectionAssetPath(section.slug);
    const loaded = await fetchAssetJson(ctx, assetPath, {
      code: "not_found",
      message: `Unknown section: ${section.slug}`,
      data: { module: mod.slug, section: section.slug },
    });
    if (!loaded.ok) return loaded;
    const payload = loaded.data as {
      section?: Record<string, unknown>;
    };
    return {
      ok: true,
      data: {
        ...payload,
        section: {
          ...(payload.section ?? {}),
          consolidationId: section.source.celex ?? ids.consolidationId,
          officialSource: section.source,
        },
      },
    };
  }
  const payload = sectionToJson(mod, section);
  if (mod.slug === "eu-food-law") {
    const details = section.dataset as { sources: { kind:string; celex?:string }[] };
    const reading = details.sources.filter(s => s.kind === "consolidated").at(-1);
    return { ok:true, data:{ ...payload, dataset:details,
      section:{...payload.section, consolidationId:reading?.celex ?? null, officialSource:section.source} } };
  }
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

function resolveArticleModule(raw: Record<string, unknown>): ModuleDoc | ToolFail {
  const resolved = resolveModule(raw);
  if (isFail(resolved)) return resolved;
  if (!isLive(resolved) || !isArticleModuleSlug(resolved.slug)) {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `No per-article dataset is published for module: ${resolved.slug}`,
        data: { module: resolved.slug },
      },
    };
  }
  return resolved;
}

async function getArticle(args: Record<string, unknown>, ctx: ToolContext): Promise<ToolOutcome> {
  if (args.compact !== undefined && typeof args.compact !== "boolean")
    return { ok:false, error:{code:"invalid_params", message:"compact must be a boolean."} };
  const mod = resolveModule(args);
  const number = (asString(args.article) ?? asString(args.number) ?? asString(args.id))?.replace(/^article[ -]+/i, "");
  if (!isFail(mod) && mod.slug === DATA_ACT_SLUG && (number === "29" || number === "31")) {
    const section = await getSection({module:mod.slug,section:"cloud-switching"},ctx);
    if (!section.ok) return section;
    const pair = dataArticle(section.data,number);
    return pair ? {ok:true,data:pair} : {ok:false,error:{code:"not_found",message:"Incomplete Data Act exception pair. Check EUR-Lex."}};
  }
  const resolved = resolveArticleModule(args);
  if (isFail(resolved)) return resolved;
  const articleKey =
    asString(args.article) ?? asString(args.number) ?? asString(args.id);
  if (!articleKey) {
    return {
      ok: false,
      error: {
        code: "invalid_params",
        message: 'Missing required parameter: article (e.g. "3", "4a", "Article 4a", "25a", "54").',
      },
    };
  }
  const meta = findArticleMeta(resolved.slug, articleKey);
  if (!meta) {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `Unknown article: ${articleKey}`,
        data: { module: resolved.slug, article: articleKey },
      },
    };
  }
  const assets = ctx.env?.ASSETS;
  if (!assets?.fetch) {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: "Article assets are not available in this runtime (missing env.ASSETS.fetch).",
        data: { module: resolved.slug, article: meta.article_number },
      },
    };
  }
  const assetPath = articleAssetPath(resolved.slug, meta.article_number);
  const response = await assets.fetch(new Request(new URL(assetPath, ctx.request.url)));
  if (!response.ok) {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `Unknown article: ${articleKey}`,
        data: { module: resolved.slug, article: articleKey, status: response.status },
      },
    };
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `Article asset was not valid JSON: ${assetPath}`,
        data: { module: resolved.slug, article: meta.article_number },
      },
    };
  }
  return { ok: true, data: args.compact ? compactArticle(payload) : payload };
}

async function getDefinition(args: Record<string, unknown>, ctx: ToolContext): Promise<ToolOutcome> {
  const resolved = resolveModule(args);
  if (isFail(resolved)) return resolved;
  if (!isLive(resolved)) {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `No Article 3 definitions are published for module: ${resolved.slug}`,
        data: { module: resolved.slug },
      },
    };
  }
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
  if (resolved.slug === MACHINERY_SLUG) {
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
  if (resolved.slug === AI_ACT_SLUG) {
    const def = findAiActDefinition(defKey);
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
    const urls = aiActDefinitionUrls(def);
    const source = aiActSourceRef();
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
          verbatim: def.text,
          subpoints: def.subpoints,
          origin: def.origin,
          inserted_by: originInsertedBy(def.origin),
          slug: urls.fragment,
        },
        consolidationId: AI_ACT_CONSOLIDATION_ID,
        officialSource: source,
        eurlex: AI_ACT_EURLEX_CONSOLIDATED,
        canonical: urls.canonical,
        html: urls.html,
        md: urls.md,
        json: urls.json,
      },
    };
  }
  if (resolved.slug === CRA_SLUG) {
    const def = findCraDefinition(defKey);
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
    const urls = craDefinitionUrls(def);
    const source = craSourceRef();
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
          verbatim: def.text,
          origin: def.origin,
          slug: urls.fragment,
        },
        consolidationId: CRA_CONSOLIDATION_ID,
        officialSource: source,
        eurlex: CRA_EURLEX_CONSOLIDATED,
        canonical: urls.canonical,
        html: urls.html,
        md: urls.md,
        json: urls.json,
      },
    };
  }
  if (resolved.slug === BATTERY_SLUG) {
    const def = findBatteryDefinition(defKey);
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
    const urls = batteryDefinitionUrls(def);
    const source = batterySourceRef();
    return {
      ok: true,
      data: {
        techcodex: { version: SITE.version, disclaimer: SITE.disclaimer },
        module: { id: resolved.id, slug: resolved.slug, title: resolved.title },
        definition: {
          number: def.number,
          label: def.label,
          term: def.term,
          citation: `Article 3(1), point ${def.label}`,
          verbatim: def.text,
          origin: def.origin,
          slug: urls.fragment,
        },
        consolidationId: BATTERY_CONSOLIDATION_ID,
        officialSource: source,
        eurlex: BATTERY_EURLEX_CONSOLIDATED,
        canonical: urls.canonical,
        html: urls.html,
        md: urls.md,
        json: urls.json,
      },
    };
  }
  if (resolved.slug === ESPR_SLUG) {
    const def = findEsprDefinitionMeta(defKey);
    if (!def) {
      return {
        ok: false,
        error: {
          code: "not_found",
          message: `Unknown Article 2 definition: ${defKey}`,
          data: { module: resolved.slug, definition: defKey },
        },
      };
    }
    const loaded = await fetchAssetJson(ctx, esprSectionAssetPath("definitions"), {
      code: "not_found",
      message: `Unknown Article 2 definition: ${defKey}`,
      data: { module: resolved.slug, definition: defKey },
    });
    if (!loaded.ok) return loaded;
    const payload = loaded.data as { items?: Array<{ id?: string; text?: string }> };
    const item = (payload.items ?? []).find((it) => it.id === `art-2-${def.number}`);
    const verbatim = typeof item?.text === "string" ? item.text : "";
    if (!verbatim) {
      return {
        ok: false,
        error: {
          code: "not_found",
          message: `Unknown Article 2 definition: ${defKey}`,
          data: { module: resolved.slug, definition: defKey },
        },
      };
    }
    const urls = esprDefinitionUrls(def);
    const source = esprSourceRef();
    return {
      ok: true,
      data: {
        techcodex: { version: SITE.version, disclaimer: SITE.disclaimer },
        module: { id: resolved.id, slug: resolved.slug, title: resolved.title },
        definition: {
          number: def.number,
          label: def.label,
          term: def.term,
          citation: `Article 2, point ${def.label}`,
          verbatim,
          slug: urls.fragment,
        },
        consolidationId: ESPR_CONSOLIDATION_ID,
        officialSource: source,
        eurlex: ESPR_EURLEX_CONSOLIDATED,
        canonical: urls.canonical,
        html: urls.html,
        md: urls.md,
        json: urls.json,
      },
    };
  }
  if (resolved.slug === DATA_ACT_SLUG) {
    const def = findDataActDefinitionMeta(defKey);
    if (!def) {
      return {
        ok: false,
        error: {
          code: "not_found",
          message: `Unknown Article 2 definition: ${defKey}`,
          data: { module: resolved.slug, definition: defKey },
        },
      };
    }
    const loaded = await fetchAssetJson(ctx, dataActSectionAssetPath("definitions"), {
      code: "not_found",
      message: `Unknown Article 2 definition: ${defKey}`,
      data: { module: resolved.slug, definition: defKey },
    });
    if (!loaded.ok) return loaded;
    const payload = loaded.data as { items?: Array<{ id?: string; text?: string }> };
    const item = (payload.items ?? []).find((it) => it.id === `art-2-${def.number}`);
    const verbatim = typeof item?.text === "string" ? item.text : "";
    if (!verbatim) {
      return {
        ok: false,
        error: {
          code: "not_found",
          message: `Unknown Article 2 definition: ${defKey}`,
          data: { module: resolved.slug, definition: defKey },
        },
      };
    }
    const urls = dataActDefinitionUrls(def);
    const source = dataActSourceRef();
    return {
      ok: true,
      data: {
        techcodex: { version: SITE.version, disclaimer: SITE.disclaimer },
        module: { id: resolved.id, slug: resolved.slug, title: resolved.title },
        definition: {
          number: def.number,
          label: def.label,
          term: def.term,
          citation: `Article 2, point ${def.label}`,
          verbatim,
          slug: urls.fragment,
        },
        consolidationId: DATA_ACT_CELEX_BASE,
        officialSource: source,
        eurlex: DATA_ACT_EURLEX_BASE,
        canonical: urls.canonical,
        html: urls.html,
        md: urls.md,
        json: urls.json,
      },
    };
  }
  if (resolved.slug === ROHS_PPWR_SLUG) {
    const def = findRohsPpwrDefinitionMeta(defKey);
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
    const loaded = await fetchAssetJson(ctx, rohsPpwrSectionAssetPath(def.section), {
      code: "not_found",
      message: `Unknown Article 3 definition: ${defKey}`,
      data: { module: resolved.slug, definition: defKey },
    });
    if (!loaded.ok) return loaded;
    const payload = loaded.data as { items?: Array<{ id?: string; text?: string }> };
    const item = (payload.items ?? []).find((it) => it.id === `${def.instrument}-art-3-${def.number}`);
    const verbatim = typeof item?.text === "string" ? item.text : "";
    if (!verbatim) {
      return {
        ok: false,
        error: {
          code: "not_found",
          message: `Unknown Article 3 definition: ${defKey}`,
          data: { module: resolved.slug, definition: defKey },
        },
      };
    }
    const urls = rohsPpwrDefinitionUrls(def);
    const isPpwr = def.instrument === "ppwr";
    const source = isPpwr ? ppwrSourceRef() : rohsSourceRef();
    return {
      ok: true,
      data: {
        techcodex: { version: SITE.version, disclaimer: SITE.disclaimer },
        module: { id: resolved.id, slug: resolved.slug, title: resolved.title },
        definition: {
          number: def.number,
          label: def.label,
          term: def.term,
          instrument: def.instrument,
          citation: isPpwr
            ? `Article 3(1), point ${def.label}`
            : `Article 3, point ${def.label}`,
          verbatim,
          slug: urls.fragment,
        },
        consolidationId: isPpwr ? PPWR_CELEX_BASE : ROHS_CONSOLIDATION_ID,
        officialSource: source,
        eurlex: isPpwr ? PPWR_EURLEX_BASE : ROHS_EURLEX_CONSOLIDATED,
        canonical: urls.canonical,
        html: urls.html,
        md: urls.md,
        json: urls.json,
      },
    };
  }
  if (resolved.slug === NIS2_SLUG) {
    const def = findNis2Definition(defKey);
    if (!def) {
      return {
        ok: false,
        error: {
          code: "not_found",
          message: `Unknown Article 6 definition: ${defKey}`,
          data: { module: resolved.slug, definition: defKey },
        },
      };
    }
    const urls = nis2DefinitionUrls(def);
    const source = nis2SourceRef();
    return {
      ok: true,
      data: {
        techcodex: { version: SITE.version, disclaimer: SITE.disclaimer },
        module: { id: resolved.id, slug: resolved.slug, title: resolved.title },
        definition: {
          number: def.number,
          label: def.label,
          term: def.term,
          citation: `Article 6, point ${def.label}`,
          verbatim: def.text,
          origin: def.origin,
          slug: urls.fragment,
        },
        consolidationId: NIS2_CONSOLIDATION_ID,
        officialSource: source,
        eurlex: NIS2_EURLEX_CONSOLIDATED,
        canonical: urls.canonical,
        html: urls.html,
        md: urls.md,
        json: urls.json,
      },
    };
  }
  return {
    ok: false,
    error: {
      code: "not_found",
      message: `No Article 2, Article 3 or Article 6 definitions are published for module: ${resolved.slug}`,
      data: { module: resolved.slug },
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
  // A filter that matches nothing is a different problem from a missing subject.
  const knownModule = !moduleFilter || ["food", "eu-food-law"].includes(moduleFilter) ||
    liveModules.some((m) => m.slug === moduleFilter || m.id === moduleFilter);
  const { hits, match } = searchWithMatch(query, { limit, module: moduleFilter });
  return {
    ok: true,
    data: {
      techcodex: { version: SITE.version, disclaimer: SITE.disclaimer },
      query,
      count: hits.length,
      match: knownModule ? match : { level: "none", note: `No module is called ${moduleFilter}. Use a slug from list_modules, or search without module.` },
      ...(!moduleFilter || moduleFilter === REACH_SLUG ? exposureCoverage(query) : {}),
      hits,
    },
  };
}

const CLASSIFICATION_SCHEMES = [
  "auto",
  "NACE21",
  "NACE2",
  "CPA22",
  "CN2026",
  "CN2027",
  "HS2022",
] as const;

function lookupClassificationTool(args: Record<string, unknown>): ToolOutcome {
  const code = asString(args.code);
  const query = asString(args.query) ?? asString(args.q);
  if (!code && !query) {
    return {
      ok: false,
      error: {
        code: "invalid_params",
        message: "Missing required parameter: code or query.",
      },
    };
  }
  let scheme: (typeof CLASSIFICATION_SCHEMES)[number] = "auto";
  if (args.scheme !== undefined && args.scheme !== null && args.scheme !== "") {
    if (
      typeof args.scheme !== "string" ||
      !CLASSIFICATION_SCHEMES.includes(args.scheme as (typeof CLASSIFICATION_SCHEMES)[number])
    ) {
      return {
        ok: false,
        error: {
          code: "invalid_params",
          message: 'Invalid scheme. Use auto, NACE21, NACE2, CPA22, CN2026, CN2027, or HS2022.',
          data: { scheme: args.scheme },
        },
      };
    }
    scheme = args.scheme as (typeof CLASSIFICATION_SCHEMES)[number];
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
  const { hits, note, cnNote } = lookupClassification({ code, query, scheme, limit });
  if (code && hits.length === 0) {
    const related = scheme === "auto" || scheme.startsWith("CN") ? cnCodesUnder(code) : [];
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `No classification record for ${scheme === "auto" ? "code" : scheme}: ${code}` +
          (related.length ? `. CN codes have eight digits. ${related.map((e) => `${e.scheme} (${e.appliesFrom} to ${e.appliesUntil}): ${e.codes.length > 15 ? `${e.codes.length} codes` : e.codes.join(", ")}`).join(". ")}. These codes share the first digits. This is not an official successor table.` : ""),
        data: { code, scheme, ...(related.length ? { cnCodesWithSameFirstDigits: related } : {}) },
      },
    };
  }
  return {
    ok: true,
    data: {
      techcodex: { version: SITE.version, disclaimer: SITE.disclaimer },
      module: { id: "eu-nace-hs-cn", slug: NACE_SLUG },
      scheme,
      code: code ?? null,
      query: query ?? null,
      count: hits.length,
      derivedNote: note,
      ...(cnNote ? { cnNote } : {}),
      hits,
    },
  };
}

// An external reference is not an indexed substance or a negative finding.
function exposureCoverage(query: string) {
  if (!/\b(asbestos|asbest)\b/i.test(query)) return {};
  return {
    coverageGap: {
      topic: "Asbestos exposure at work",
      message: "Occupational limits for asbestos are outside this dataset. See Article 8 of Directive 2009/148/EC as amended by Article 1(7) of Directive (EU) 2023/2668. Check the applicable date and national implementation.",
      sources: [
        { celex: "32009L0148", url: "https://eur-lex.europa.eu/eli/dir/2009/148/oj/eng" },
        { celex: "32023L2668", url: "https://eur-lex.europa.eu/eli/dir/2023/2668/oj/eng" },
      ],
    },
  };
}

function lookupSubstanceTool(args: Record<string, unknown>): ToolOutcome {
  const cas = asString(args.cas) ?? asString(args.casNumber);
  const ec = asString(args.ec) ?? asString(args.ecNumber);
  const name = asString(args.name) ?? asString(args.substance);
  const query = asString(args.query) ?? asString(args.q) ?? asString(args.code);
  if (!cas && !ec && !name && !query) {
    return {
      ok: false,
      error: {
        code: "invalid_params",
        message: "Missing required parameter: cas, ec, name, or query.",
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
  const { hits, note } = lookupSubstance({ cas, ec, name, query, limit });
  const exact = Boolean(cas || ec);
  if (exact && hits.length === 0) {
    return {
      ok: false,
      error: {
        code: "not_found",
        message: `No SVHC or EU OEL record for ${cas ? `CAS ${cas}` : `EC ${ec}`}.`,
        data: { cas: cas ?? null, ec: ec ?? null },
      },
    };
  }
  return {
    ok: true,
    data: {
      techcodex: { version: SITE.version, disclaimer: SITE.disclaimer },
      module: { id: "eu-reach-svhc-oel", slug: REACH_SLUG },
      cas: cas ?? null,
      ec: ec ?? null,
      name: name ?? null,
      query: query ?? null,
      count: hits.length,
      provenance: note,
      ...(exact || hits.length ? {} : exposureCoverage(name ?? query ?? "")),
      hits,
    },
  };
}

export const TOOLS: McpTool[] = [
  freshnessTool,
  countryProgressTool,
  inspectionDutiesTool,
  ...verificationTools,
  foodTool,
  ...rvaTools,
  euTool,
  {
    name: "lookup_inspection_requirements",
    description: "Screen workplace inspection duties in NL or DE for cranes, electrical installations, fire protection, mobile elevating work platforms (mewp), personal fall protection, passenger lifts, forklifts, compressor air receivers or general work equipment. Returns applicability, timing, inspector qualifications, verification steps and sources.",
    inputSchema: {
      type: "object", additionalProperties: false, required: ["country", "equipment"],
      properties: {
        country: { type: "string", enum: countries },
        equipment: { type: "string", enum: equipment },
      },
    },
    annotations: READ_ONLY_ANNOTATIONS,
    handler(args, ctx) {
      const country = args.country;
      const asset = args.equipment;
      if (Object.keys(args).length !== 2 || typeof country !== "string" ||
          !countries.includes(country) || typeof asset !== "string" || !equipment.includes(asset)) {
        return {ok:false, error:{code:"invalid_params", message:"Choose NL or DE and one supported equipment type. For other EU countries and assets use find_inspection_duties."}};
      }
      return getSection({module: inspectionSlug, section: country.toLowerCase() + "-" + asset}, ctx);
    },
  },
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
      "Return one live section’s body, citations, consolidation ID, official source, and canonical TechCodex URLs.",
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
      "Keyword search covers selected food labelling provisions (use lookup_food_law for details) and live modules including the Machinery Regulation (59 articles, 38 Article 3 definitions, Annex I), the EU AI Act (119 articles including 4a/60a/75a–75d, 70 Article 3 definitions, Art. 5, Annex I/III, GPAI Arts. 51–56, timeline), the EU Cyber Resilience Act (71 articles including unconsolidated EHDS 32025R0327 Art. 104 on Arts. 13/31/32, 51 Article 3 definitions, Annex I/III/IV, Arts. 13/14/24, timeline), the EU Battery Regulation (68 Article 3(1) definitions, Annex I including hexavalent chromium, Art. 8, Art. 59–60, Annex XII, Digital Battery Passport Annex XIII, timeline), the EU NIS2 Directive (41 Article 6 definitions, Annex I/II sectors, Art. 21/23/34, Implementing Regulation 32024R2690), the EU Ecodesign for Sustainable Products Regulation (58 Article 2 definitions, Digital Product Passport, 32026R1778, 32026D1736, Annex VII CN codes, Working Plan 52025DC0187), EU RoHS 2011/65/EU (28 Article 3 definitions, Annex I/II/III/IV, pin 02011L0065-20260701) and PPWR (EU) 2025/40 (71 Article 3 definitions, PFAS 25 ppb / 250 ppb / 50 ppm, 32026R2859), the EU Data Act 2023/2854 (43 Article 2 definitions, IoT data sharing, FRAND, Art. 13 blacklist/greylist, B2G exceptional need, cloud switching, 32026H2394), NACE Rev. 2.1 codes and correspondence, and REACH SVHC / EU OEL records (substance name, CAS, EC). Returns ranked hits with snippets and exact source references from the published datasets only. match compares the words of your question with the hits. With few_words or none the subject may be missing: use a hit only if its text is about your subject. A match on words is not proof of an answer. For CN/HS/CPA code lookup use lookup_classification. For exact CAS/EC substance lookup use lookup_substance. For RvA scope records use search_accredited_activities or find_accredited_companies. For full article verbatim text use get_article.",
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
      `Return one verified article of a live module that publishes a per-article dataset: EU Machinery Regulation 2023/1230 (59 articles), EU AI Act 2024/1689 (119 articles including 4a, 60a, 75a–75d), and EU Cyber Resilience Act 2024/2847 (71 articles, with unconsolidated EHDS 32025R0327 Art. 104 on Articles 13, 31 and 32). ${ARTICLE_TOTAL} full articles total. For eu-data-act-2023-2854 articles 29 and 31, returns linked section excerpts and a verify_claim hint. Accepts numbers such as "3", "4a", "Article 4a", "75a", "25a", or "article-54". Includes verbatim consolidated text, citations, consolidation ID, official EUR-Lex link, and canonical TechCodex HTML / Markdown / JSON URLs.`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["module", "article"],
      properties: {
        module: {
          type: "string",
          description:
            "Module slug or id, e.g. eu-machinery-regulation-2023-1230, eu-ai-act-2024-1689, or eu-cra-2024-2847.",
        },
        article: {
          type: "string",
          description: 'Article number, e.g. "3", "4a", "Article 4a", "75a", "25a", "54", or "article-25a".',
        },
        compact: { type: "boolean", description: "Omit the second marked text and identical aliases. Default false." },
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
      "Return one verified definition by number, term, or slug from a live module that publishes definitions (Machinery Regulation 2023/1230: 38 Article 3 definitions; EU AI Act 2024/1689: 70 Article 3 definitions including (14a) SME and (14b) SMC; EU Cyber Resilience Act 2024/2847: 51 Article 3 definitions; EU Battery Regulation 2023/1542: 68 Article 3(1) definitions; EU NIS2 Directive 2022/2555: 41 Article 6 definitions; EU ESPR 2024/1781: 58 Article 2 definitions including digital product passport and unsold consumer product; EU RoHS 2011/65/EU: 28 Article 3 definitions and PPWR (EU) 2025/40: 71 Article 3 definitions — disambiguate overlapping terms with prefix rohs- or ppwr-; EU Data Act 2023/2854: 43 Article 2 definitions including connected product, data holder and switching). Includes exact definition text, citation, consolidation ID, official EUR-Lex link, and canonical TechCodex URLs.",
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
  {
    name: "lookup_classification",
    description:
      "Look up NACE Rev. 2.1, NACE Rev. 2, CPA Ver. 2.2, CN 2026, CN 2027 or HS 2022 codes, or search headings. CN/HS → NACE Rev. 2.1 is derived (CN/HS → CPA 2.2 → structural NACE) and always flagged derived: true. A CN answer carries validity: whether the edition applies today and whether the Eurostat table for the next edition has the code. 28 CPA subcategories (03.00.xx / 72.30.00) resolve to NACE divisions 03 or 72.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        code: {
          type: "string",
          description:
            'Classification code, e.g. "01.11", "A", "01.43.01", "0101 21 00", "01012100", "0101.21".',
        },
        query: {
          type: "string",
          description: "Heading / text search across NACE and CPA labels when code is omitted.",
        },
        scheme: {
          type: "string",
          enum: ["auto", "NACE21", "NACE2", "CPA22", "CN2026", "CN2027", "HS2022"],
          description: "Restrict to one scheme. Default: auto (try all).",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 50,
          description: "Max hits (default 10).",
        },
      },
    },
    annotations: READ_ONLY_ANNOTATIONS,
    handler: lookupClassificationTool,
  },
  {
    name: "lookup_substance",
    description:
      "Look up a REACH SVHC Candidate List entry or EU occupational exposure limit by CAS number, EC number, or substance name. Returns published TechCodex records only (253 SVHC entries from the 2026-05-09 ECHA snapshot; CAD / CMRD / IOELV / Directive (EU) 2026/2450 annex rows).",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        cas: {
          type: "string",
          description: 'CAS number, e.g. "110-54-3".',
        },
        casNumber: { type: "string", description: "Alias of cas." },
        ec: {
          type: "string",
          description: 'EC number, e.g. "203-777-6".',
        },
        ecNumber: { type: "string", description: "Alias of ec." },
        name: {
          type: "string",
          description: "Substance name substring, e.g. n-hexane.",
        },
        substance: { type: "string", description: "Alias of name." },
        query: {
          type: "string",
          description: "CAS, EC, or name when the identifier type is not specified.",
        },
        q: { type: "string", description: "Alias of query." },
        code: { type: "string", description: "Alias of query." },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 50,
          description: "Max hits (default 10).",
        },
      },
    },
    annotations: READ_ONLY_ANNOTATIONS,
    handler: lookupSubstanceTool,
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
