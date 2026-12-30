import type { APIRoute } from "astro";
import { liveModules } from "../data/catalog";
import { ARTICLE_MODULES, articleSitePath } from "../lib/articles";
import { SITE } from "../data/site";
import { STANDARDS_LAWS } from "../lib/standards";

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
    "/license",
    "/license.md",
    "/license.json",
    "/accreditations",
    "/accreditations/links",
    "/accreditations/review",
    "/accreditations/coverage",
    "/accreditations/coverage.json",
    "/verification",
    "/food", "/food.md", "/food.json",
    "/standards",
    ...STANDARDS_LAWS.flatMap(law => [`/standards/${law}`, `/standards/${law}.md`, `/standards/${law}.json`]),
    "/vehicles/safety",
    "/vehicles/safety.md",
    "/vehicles/safety.json",
    "/marine/equipment",
    "/marine/equipment.md",
    "/marine/equipment.json",
    "/progress",
    "/progress.md",
    "/progress.json",
    "/inspections",
    "/inspections.md",
    "/inspections.json",
    "/freshness",
    "/freshness.json",
    "/verification.json",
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

  for (const bundle of Object.values(ARTICLE_MODULES)) {
    const lastmod =
      isoDate(liveModules.find((m) => m.slug === bundle.slug)?.lastVerified) ??
      siteLastmod;
    for (const a of bundle.articles) {
      const path = articleSitePath(bundle.slug, a.article_number);
      entries.push(
        { loc: path, lastmod },
        { loc: `${path}.md`, lastmod },
        { loc: `${path}.json`, lastmod },
      );
    }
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
