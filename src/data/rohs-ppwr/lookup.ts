/**
 * Slim RoHS + PPWR Article 3 definition index for the MCP Worker.
 * Full verbatim text is served from static assets via env.ASSETS.fetch.
 */
import { SITE } from "../site";
import { ROHS_PPWR_SLUG } from "./meta";
import index from "./definitions-index.json";

export type RohsPpwrInstrument = "rohs" | "ppwr";

export type RohsPpwrDefinitionMeta = {
  instrument: RohsPpwrInstrument;
  number: string;
  label: string;
  term: string;
  aliases: string[];
  section: string;
};

export const DEFINITION_INDEX: RohsPpwrDefinitionMeta[] = index as RohsPpwrDefinitionMeta[];

export type CanonicalUrls = {
  html: string;
  md: string;
  json: string;
  canonical: string;
};

export function definitionAnchor(instrument: RohsPpwrInstrument, number: string): string {
  return `${instrument}-art-3-${number}`;
}

export function definitionSlug(term: string): string {
  return term
    .toLowerCase()
    .replace(/['’‘]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function definitionsSitePath(section: string): string {
  return `/modules/${ROHS_PPWR_SLUG}/${section}`;
}

export function definitionUrls(def: {
  instrument: RohsPpwrInstrument;
  number: string;
  section: string;
}): CanonicalUrls & { fragment: string } {
  const path = definitionsSitePath(def.section);
  const fragment = definitionAnchor(def.instrument, def.number);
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
    .replace(/^3[.\s-]*/, "")
    .replace(/^point\s*/, "")
    .replace(/[()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function instrumentFromQuery(query: string): RohsPpwrInstrument | undefined {
  const lower = query.trim().toLowerCase();
  if (/^(rohs|directive|2011\/65|eee)\b/.test(lower) || /[-:]rohs\b|\brohs[-:]/.test(lower)) {
    return "rohs";
  }
  if (/^(ppwr|packaging|2025\/40)\b/.test(lower) || /[-:]ppwr\b|\bppwr[-:]/.test(lower)) {
    return "ppwr";
  }
  return undefined;
}

export function findDefinitionMeta(query: string): RohsPpwrDefinitionMeta | undefined {
  const rawQuery = query.trim();
  if (!rawQuery) return undefined;
  const lower = rawQuery.toLowerCase();
  const compact = lower.replace(/\s+/g, "");
  const instrumentHint = instrumentFromQuery(rawQuery);
  const key = normalizeDefKey(
    rawQuery.replace(/^(rohs|ppwr|directive|packaging)\s*[:\-]?\s*/i, ""),
  );
  const slug = definitionSlug(rawQuery);
  const pool = instrumentHint
    ? DEFINITION_INDEX.filter((d) => d.instrument === instrumentHint)
    : DEFINITION_INDEX;

  const numbered = key.match(/^(?:art-?3-)?(\d{1,2})$/);
  if (numbered) {
    const matches = pool.filter((d) => d.number === numbered[1]);
    if (matches.length === 1) return matches[0];
    if (instrumentHint) {
      return matches.find((d) => d.instrument === instrumentHint);
    }
  }

  const exactTerm = pool.find((d) => {
    if (d.term.toLowerCase() === lower) return true;
    if (definitionSlug(d.term) === slug) return true;
    if (d.label.toLowerCase() === lower || d.label.toLowerCase() === `(${lower})`) return true;
    return d.aliases.some((alias) => {
      const a = alias.toLowerCase();
      return a === lower || a === compact || definitionSlug(alias) === slug;
    });
  });
  if (exactTerm) return exactTerm;

  if (numbered && !instrumentHint) {
    const rohs = DEFINITION_INDEX.find(
      (d) => d.instrument === "rohs" && d.number === numbered[1],
    );
    if (rohs) return rohs;
    return DEFINITION_INDEX.find(
      (d) => d.instrument === "ppwr" && d.number === numbered[1],
    );
  }

  return pool.find((d) => {
    if (d.number === key) return true;
    return d.aliases.some((alias) => {
      const a = alias.toLowerCase();
      return a === lower || a === compact || definitionSlug(alias) === slug;
    });
  });
}
