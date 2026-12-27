import type { APIRoute } from "astro";
import { SITE } from "../data/site";
import { allModules, liveModules } from "../data/catalog";

function url(loc: string, extra = "") {
  return `  <url>\n    <loc>${SITE.url}${loc}</loc>${extra}\n  </url>`;
}

export const GET: APIRoute = () => {
  const paths = [
    "/",
    "/about",
    "/mcp",
    "/.well-known/mcp.json",
    "/llms.txt",
    "/llms-full.txt",
    "/catalog.json",
    "/openapi.json",
  ];

  for (const m of allModules) {
    paths.push(`/modules/${m.slug}`);
    paths.push(`/modules/${m.slug}.md`);
    paths.push(`/modules/${m.slug}.json`);
  }

  for (const m of liveModules) {
    for (const s of m.sections) {
      paths.push(`/modules/${m.slug}/${s.slug}`);
      paths.push(`/modules/${m.slug}/${s.slug}.md`);
      paths.push(`/modules/${m.slug}/${s.slug}.json`);
    }
  }

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => url(p)).join("\n")}
</urlset>
`;

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
};
