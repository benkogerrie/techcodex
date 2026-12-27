/**
 * Full published datasets for Astro HTML / Markdown / JSON page generation.
 * ESPR, Module 9, Module 10 and Module 11 verbatim payloads live here so the MCP Worker catalog can stay slim.
 */
import { liveModules as catalogLive, plannedModules } from "./catalog";
import { esprModule } from "./espr/module";
import { ESPR_SLUG } from "./espr/meta";
import { rohsPpwrModule } from "./rohs-ppwr/module";
import { ROHS_PPWR_SLUG } from "./rohs-ppwr/meta";
import { dataActModule } from "./data-act/module";
import { DATA_ACT_SLUG } from "./data-act/meta";
import { nandoModule } from "./nando/module";
import { NANDO_SLUG } from "./nando/meta";
import type { ModuleDoc, PlannedModule } from "../lib/types";

export const contentLiveModules: ModuleDoc[] = catalogLive.map((m) => {
  if (m.slug === ESPR_SLUG) return esprModule;
  if (m.slug === ROHS_PPWR_SLUG) return rohsPpwrModule;
  if (m.slug === DATA_ACT_SLUG) return dataActModule;
  if (m.slug === NANDO_SLUG) return nandoModule;
  return m;
});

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
