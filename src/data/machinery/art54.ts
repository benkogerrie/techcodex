/**
 * Article 54 snapshot for the Machinery timeline section.
 * Isolated so the MCP Worker does not import every article verbatim.
 */
import raw from "./art54.json";

export type Art54Date = {
  id: string;
  date: string;
  event: string;
  citation: string;
  verbatim: string;
  c1Corrected: boolean;
};

export const ARTICLE_54_VERBATIM = raw.verbatim_text;
export const ARTICLE_54_DATES = raw.dates as Art54Date[];
