/**
 * Full published datasets for Astro HTML / Markdown / JSON page generation.
 * ESPR verbatim payloads live here so the MCP Worker catalog can stay slim.
 */
import { liveModules as catalogLive, plannedModules } from "./catalog";
import { esprModule } from "./espr/module";
import { ESPR_SLUG } from "./espr/meta";
import type { ModuleDoc, PlannedModule } from "../lib/types";

export const contentLiveModules: ModuleDoc[] = catalogLive.map((m) =>
  m.slug === ESPR_SLUG ? esprModule : m,
);

export const contentAllModules: Array<ModuleDoc | PlannedModule> = [
  ...contentLiveModules,
  ...plannedModules,
];

export function findContentModule(slug: string): ModuleDoc | PlannedModule | undefined {
  return contentAllModules.find((m) => m.slug === slug);
}

export function findContentLiveModule(slug: string): ModuleDoc | undefined {
  return contentLiveModules.find((m) => m.slug === slug);
}
