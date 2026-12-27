/**
 * Full Module 4 (AI Act) article texts — Astro static generation only.
 * Do not import this file from the MCP Worker graph (catalog / tools / search).
 *
 * Source: verified primary-source JSON 02024R1689-20260727
 * SHA-256 8e1ed425d7218920f47643ec2473af0fd04d0b7a71b0dfbb5cb72d8a1afc7982
 */
import raw from "./articles.json";
import type { CodexArticle } from "../../lib/articles";
import { AI_ACT_SLUG } from "./meta";

export const AI_ACT_ARTICLES = raw.articles as CodexArticle[];

if (AI_ACT_ARTICLES.length !== raw.counts.articles_total) {
  throw new Error("AI Act article count does not match counts.articles_total");
}

export { AI_ACT_SLUG };
