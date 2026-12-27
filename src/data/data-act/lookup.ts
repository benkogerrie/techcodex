/**
 * Slim Article 2 definition index for the MCP Worker.
 * Full verbatim text is served from static assets via env.ASSETS.fetch.
 */
import { SITE } from "../site";
import { DATA_ACT_SLUG } from "./meta";
import index from "./definitions-index.json";

export type DataActDefinitionMeta = {
  number: string;
  label: string;
  term: string;
  aliases: string[];
};

export const DEFINITION_INDEX: DataActDefinitionMeta[] = index as DataActDefinitionMeta[];

export type CanonicalUrls = {
  html: string;
  md: string;
  json: string;
  canonical: string;
};

export function definitionAnchor(number: string): string {
  return `art-2-${number}`;
}

export function definitionSlug(term: string): string {
  return term
    .toLowerCase()
    .replace(/['’‘]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function definitionsSitePath(): string {
  return `/modules/${DATA_ACT_SLUG}/definitions`;
}

export function definitionUrls(def: { number: string }): CanonicalUrls & { fragment: string } {
  const path = definitionsSitePath();
  const fragment = definitionAnchor(def.number);
  return {
    html: `${SITE.url}${path}#${fragment}`,
    md: `${SITE.url}${path}.md`,
    json: `${SITE.url}${path}.json`,
    canonical: `${SITE.url}${path}#${fragment}`,
    fragment,
  };
}

function normalizeDefKey(query: string): string {
  return query
    .trim()
    .toLowerCase()
    .replace(/[‘'’]/g, "")
    .replace(/^article\s*/, "")
    .replace(/^art\.?\s*/, "")
    .replace(/^2[.\s-]*/, "")
    .replace(/^point\s*/, "")
    .replace(/[()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function findDefinitionMeta(query: string): DataActDefinitionMeta | undefined {
  const rawQuery = query.trim();
  if (!rawQuery) return undefined;
  const lower = rawQuery.toLowerCase();
  const compact = lower.replace(/\s+/g, "");
  const key = normalizeDefKey(rawQuery);

  const numbered = key.match(/^(?:art-?2-)?(\d{1,2})$/);
  if (numbered) {
    const byNumber = DEFINITION_INDEX.find((d) => d.number === numbered[1]);
    if (byNumber) return byNumber;
  }

  const slug = definitionSlug(rawQuery);
  return DEFINITION_INDEX.find((d) => {
    if (d.term.toLowerCase() === lower) return true;
    if (definitionSlug(d.term) === slug) return true;
    if (d.label.toLowerCase() === lower || d.label.toLowerCase() === `(${lower})`) return true;
    if (d.number === key) return true;
    return d.aliases.some((alias) => {
      const a = alias.toLowerCase();
      return a === lower || a === compact || definitionSlug(alias) === slug;
    });
  });
}
