import {
  articleSitePath,
  type CodexArticle,
} from "./articles";
import { SITE } from "../data/site";
import type { ModuleDoc, SectionDoc, SourceRef } from "./types";

export type JsonLd = Record<string, unknown>;

function abs(path: string): string {
  return new URL(path, SITE.url).toString();
}

function person() {
  return {
    "@type": "Person",
    name: SITE.maintainer.name,
    url: SITE.maintainer.url,
  };
}

function basedOn(source: SourceRef | null | undefined): JsonLd | undefined {
  if (!source?.url) return undefined;
  const node: JsonLd = {
    "@type": source.celex ? "Legislation" : "CreativeWork",
    name: source.name,
    url: source.url,
  };
  if (source.celex) {
    node.identifier = `CELEX:${source.celex}`;
    node.legislationIdentifier = `CELEX:${source.celex}`;
  }
  return node;
}

export function webPageJsonLd(opts: {
  name: string;
  description: string;
  path: string;
  dateModified?: string | null;
}): JsonLd {
  const node: JsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: opts.name,
    description: opts.description,
    url: abs(opts.path),
    inLanguage: SITE.language,
    isPartOf: { "@type": "WebSite", name: SITE.name, url: SITE.url },
  };
  if (opts.dateModified && /^\d{4}-\d{2}-\d{2}$/.test(opts.dateModified)) {
    node.dateModified = opts.dateModified;
  }
  return node;
}

export function stringifyJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function websiteJsonLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: SITE.url,
    description: SITE.description,
    inLanguage: SITE.language,
    dateModified: SITE.lastVerified,
    publisher: person(),
  };
}

export function catalogDatasetJsonLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${SITE.name} catalog`,
    description: SITE.description,
    url: SITE.url,
    dateModified: SITE.lastVerified,
    inLanguage: SITE.language,
    creator: person(),
  };
}

export function homepageJsonLd(): JsonLd[] {
  return [websiteJsonLd(), catalogDatasetJsonLd()];
}

export function breadcrumbJsonLd(
  crumbs: { name: string; path: string }[],
): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: abs(crumb.path),
    })),
  };
}

export function moduleJsonLd(mod: ModuleDoc): JsonLd[] {
  const path = `/modules/${mod.slug}`;
  const dataset: JsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: mod.title,
    description: mod.summary,
    url: abs(path),
    inLanguage: SITE.language,
    creator: person(),
  };
  if (mod.lastVerified) dataset.dateModified = mod.lastVerified;
  if (mod.officialCitation) dataset.citation = mod.officialCitation;
  const source = basedOn(mod.officialSource);
  if (source) dataset.isBasedOn = source;
  if (mod.id) dataset.identifier = mod.id;
  if (mod.version) dataset.version = mod.version;
  return [dataset];
}

export function sectionJsonLd(mod: ModuleDoc, section: SectionDoc): JsonLd[] {
  const path = `/modules/${mod.slug}/${section.slug}`;
  const dataset: JsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${section.title} — ${mod.shortTitle}`,
    description: section.summary,
    url: abs(path),
    inLanguage: SITE.language,
    creator: person(),
    isPartOf: abs(`/modules/${mod.slug}`),
  };
  if (mod.lastVerified) dataset.dateModified = mod.lastVerified;
  if (section.citations.length) dataset.citation = [...section.citations];
  const source = basedOn(section.source);
  if (source) dataset.isBasedOn = source;
  return [dataset];
}

export function articleJsonLd(
  mod: ModuleDoc,
  article: CodexArticle,
  source: SourceRef,
): JsonLd[] {
  const path = articleSitePath(mod.slug, article.article_number);
  const techArticle: JsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: `${article.article} — ${article.title}`,
    name: `${article.article} — ${article.title}`,
    description: article.core_obligation_or_scope,
    url: abs(path),
    inLanguage: SITE.language,
    author: person(),
    citation: article.article,
  };
  if (mod.lastVerified) techArticle.dateModified = mod.lastVerified;
  const based = basedOn(source);
  if (based) techArticle.isBasedOn = based;
  return [techArticle];
}
