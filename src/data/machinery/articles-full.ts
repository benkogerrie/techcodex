/**
 * Full Module 1 article texts — Astro static generation only.
 * Do not import this file from the MCP Worker graph (catalog / tools / search).
 */
import { MACHINERY_SLUG } from "./meta";
import raw from "./articles.json";
import type { CodexArticle } from "../../lib/articles";

export const MACHINERY_ARTICLES = raw.articles as CodexArticle[];

if (MACHINERY_ARTICLES.length !== raw.counts.articles_total) {
  throw new Error("Machinery article count does not match counts.articles_total");
}

export { MACHINERY_SLUG };
