/**
 * Full Module 5 (CRA) article texts — Astro static generation only.
 * Do not import this file from the MCP Worker graph (catalog / tools / search).
 *
 * Source: verified primary-source JSON 02024R2847-20241120
 * SHA-256 e452640d7b07d963cf0e417f1560dc7fc829a826bc083a47e5f8f99813b41ebc
 */
import raw from "./articles.json";
import type { CodexArticle } from "../../lib/articles";
import { CRA_SLUG } from "./meta";

export const CRA_ARTICLES = raw.articles as CodexArticle[];

if (CRA_ARTICLES.length !== raw.counts.articles_total) {
  throw new Error("CRA article count does not match counts.articles_total");
}

export { CRA_SLUG };
