import type { APIRoute } from "astro";
import { liveModules } from "../data/catalog";
import { MACHINERY_ARTICLES, articleSitePath } from "../data/machinery/deepdive";
import { SITE } from "../data/site";

function isoDate(value: string | null | undefined): string | undefined {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

function url(loc: string, lastmod?: string) {
  const extra = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "";
  return `  <url>\n    <loc>${SITE.url}${loc}</loc>${extra}\n  </url>`;
}

type SitemapEntry = { loc: string; lastmod?: string };

export const GET: APIRoute = () => {
  const siteLastmod = isoDate(SITE.lastVerified);
  const entries: SitemapEntry[] = [
    "/",
    "/about",
    "/mcp",
    "/.well-known/mcp.json",
    "/llms.txt",
    "/llms-full.txt",
    "/catalog.json",
    "/openapi.json",
  ].map((loc) => ({ loc, lastmod: siteLastmod }));

  for (const m of liveModules) {
    const lastmod = isoDate(m.lastVerified) ?? siteLastmod;
    entries.push(
      { loc: `/modules/${m.slug}`, lastmod },
      { loc: `/modules/${m.slug}.md`, lastmod },
      { loc: `/modules/${m.slug}.json`, lastmod },
    );
    for (const s of m.sections) {
      entries.push(
        { loc: `/modules/${m.slug}/${s.slug}`, lastmod },
        { loc: `/modules/${m.slug}/${s.slug}.md`, lastmod },
        { loc: `/modules/${m.slug}/${s.slug}.json`, lastmod },
      );
    }
  }

  const machineryLastmod =
    isoDate(liveModules.find((m) => m.slug.includes("machinery"))?.lastVerified) ??
    siteLastmod;
  for (const a of MACHINERY_ARTICLES) {
    const path = articleSitePath(a.article_number);
    entries.push(
      { loc: path, lastmod: machineryLastmod },
      { loc: `${path}.md`, lastmod: machineryLastmod },
      { loc: `${path}.json`, lastmod: machineryLastmod },
    );
  }

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => url(e.loc, e.lastmod)).join("\n")}
</urlset>
`;

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
};
