import { liveModules } from "../data/catalog";
import { findArticleMeta, articleSitePath } from "./articles";
import type { ModuleDoc } from "./types";

export type Crumb = { name: string; path: string };

export function crumbs(...items: Crumb[]): Crumb[] {
  return [{ name: "TechCodex", path: "/" }, ...items];
}

/** Page title from published module fields: add the act only when the title has no number. */
export function moduleHtmlTitle(mod: {
  title: string;
  officialSource?: { name?: string; celex?: string } | null;
}): string {
  const sourceName = mod.officialSource?.name ?? "";
  const nums = sourceName.match(/\d{4}\/\d+/g) ?? [];
  if (nums.length && nums.every((n) => !mod.title.includes(n))) {
    return `${mod.title} — ${sourceName}`;
  }
  if (mod.officialSource?.celex && !/\d{4}/.test(mod.title)) {
    return `${mod.title} (CELEX ${mod.officialSource.celex})`;
  }
  return mod.title;
}

export function articleRefHref(moduleSlug: string, ref: string): string | null {
  const hit = findArticleMeta(moduleSlug, ref);
  return hit ? articleSitePath(moduleSlug, hit.article_number) : null;
}

export function actModuleHref(label: string): string | null {
  const nums = label.match(/\d{4}\/\d+/g) ?? [];
  if (!nums.length) return null;
  const hit = liveModules.find((m: ModuleDoc) =>
    nums.some(
      (n) =>
        m.title.includes(n) ||
        (m.officialCitation ?? "").includes(n) ||
        (m.shortTitle ?? "").includes(n),
    ),
  );
  return hit ? `/modules/${hit.slug}` : null;
}
