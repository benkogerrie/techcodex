export type ModuleStatus = "live" | "planned";

export type SourceRef = {
  name: string;
  url: string;
  celex?: string;
};

export type Field = {
  label: string;
  value: string;
  href?: string;
};

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; id?: string; text: string }
  | { type: "h3"; id?: string; text: string }
  | { type: "excerpt"; citation: string; text: string }
  | { type: "note"; title?: string; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | {
      type: "table";
      caption?: string;
      columns: string[];
      rows: string[][];
    }
  | {
      type: "deflist";
      items: { term: string; citation: string; definition: string }[];
    }
  | { type: "meta"; fields: Field[] };

export type CatalogItem = {
  id: string;
  citation: string;
  title: string;
  text: string;
  part?: string;
  href?: string;
  html?: string;
  md?: string;
  json?: string;
};

export type SectionDoc = {
  itemCount?: number;
  dataset?: unknown;
  id: string;
  slug: string;
  title: string;
  summary: string;
  citations: string[];
  source: SourceRef;
  blocks: Block[];
  items?: CatalogItem[];
  /** How HTML renders items. JSON/Markdown always include the full list. */
  itemsLayout?: "cards" | "table" | "hidden";
};

export type ModuleDoc = {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  status: ModuleStatus;
  version: string | null;
  officialCitation: string | null;
  officialSource: SourceRef | null;
  effectiveDate: string | null;
  lastVerified: string | null;
  publishedDate: string | null;
  summary: string;
  sections: SectionDoc[];
};

export type PlannedModule = {
  id: string;
  slug: string;
  title: string;
  status: "planned";
  version: null;
  officialCitation: string | null;
  officialSource: SourceRef | null;
  effectiveDate: null;
  lastVerified: null;
  publishedDate: null;
  summary: string;
};
