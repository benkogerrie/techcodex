import { foodModule } from "./food";
import { inspections } from "./inspections";
import { referenceModules } from "./reference";
import type { ModuleDoc, PlannedModule } from "../lib/types";
import { overview } from "./machinery/overview";
import { articles } from "./machinery/articles";
import { scope } from "./machinery/scope";
import { timeline } from "./machinery/timeline";
import { definitions } from "./machinery/definitions";
import { annexI } from "./machinery/annex-i";
import { economicOperators } from "./machinery/economic-operators";
import { conformity } from "./machinery/conformity";
import { annexIII } from "./machinery/annex-iii";
import { MACHINERY_SLUG, MACHINERY_BASE_SOURCE } from "./machinery/meta";
import { naceModule } from "./nace/module";
import { reachModule } from "./reach/module";
import { aiActModule } from "./ai-act/module";
import { craModule } from "./cra/module";
import { batteryModule } from "./battery/module";
import { nis2Module } from "./nis2/module";
import { esprModuleSlim } from "./espr/slim";
import { rohsPpwrModuleSlim } from "./rohs-ppwr/slim";
import { dataActModuleSlim } from "./data-act/slim";
import { SOURCE_PIN } from "./site";

export const machineryModule: ModuleDoc = {
  id: "eu-machinery-2023-1230",
  slug: MACHINERY_SLUG,
  title:
    "EU Machinery Regulation (EU) 2023/1230",
  shortTitle: "Machinery Regulation 2023/1230",
  status: "live",
  version: "2026-07-27 (consolidated 002.001)",
  officialCitation:
    "Regulation (EU) 2023/1230 of the European Parliament and of the Council of 14 June 2023 on machinery and repealing Directive 2006/42/EC of the European Parliament and of the Council and Council Directive 73/361/EEC",
  officialSource: MACHINERY_BASE_SOURCE,
  effectiveDate: "2027-01-20",
  lastVerified: "2026-12-27",
  publishedDate: "2023-06-29",
  summary:
    "Health and safety requirements for the design and construction of machinery, related products and partly completed machinery. Repeals Directive 2006/42/EC with effect from 20 January 2027. Dataset follows the consolidated text 02023R1230-20260727 (C1, M1, M2).",
  sections: [
    overview,
    articles,
    scope,
    timeline,
    definitions,
    annexI,
    economicOperators,
    conformity,
    annexIII,
  ],
};

export const plannedModules: PlannedModule[] = [];

export const liveModules: ModuleDoc[] = [
  machineryModule,
  naceModule,
  reachModule,
  aiActModule,
  craModule,
  batteryModule,
  nis2Module,
  esprModuleSlim,
  rohsPpwrModuleSlim,
  dataActModuleSlim,
  ...referenceModules,
  inspections,
  foodModule,
];

export const allModules: Array<ModuleDoc | PlannedModule> = [
  ...liveModules,
  ...plannedModules,
];

export function findModule(slug: string): ModuleDoc | PlannedModule | undefined {
  return allModules.find((m) => m.slug === slug);
}

export function findLiveModule(slug: string): ModuleDoc | undefined {
  return liveModules.find((m) => m.slug === slug);
}

export const officialSources = {
  pin: SOURCE_PIN,
};
