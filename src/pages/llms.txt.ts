import type { APIRoute } from "astro";
import { SITE } from "../data/site";
import { allModules, liveModules } from "../data/catalog";
import { textResponse } from "../lib/markdown";

export const GET: APIRoute = () => {
  const lines: string[] = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.tagline}`,
    "",
    SITE.description,
    "",
    SITE.disclaimer,
    "",
    `Canonical: ${SITE.url}`,
    `Version: ${SITE.version}`,
    `Last verified: ${SITE.lastVerified}`,
    `Maintainer: ${SITE.maintainer.name} — ${SITE.maintainer.role} (${SITE.maintainer.url})`,
    "",
    "## Indexes",
    "",
    `- [Catalog JSON](${SITE.url}/catalog.json): structured catalog metadata`,
    `- [Full index](${SITE.url}/llms-full.txt): expanded section summaries`,
    `- [OpenAPI 3.1](${SITE.url}/openapi.json): read-only JSON endpoints`,
    `- [Sitemap](${SITE.url}/sitemap.xml)`,
    `- [About](${SITE.url}/about)`,
    "",
    "## Modules",
    "",
  ];

  for (const m of allModules) {
    const status = m.status === "live" ? "Live" : "Planned";
    lines.push(
      `- [${m.title}](${SITE.url}/modules/${m.slug}): ${status}. ${m.summary}`,
    );
    lines.push(
      `  HTML ${SITE.url}/modules/${m.slug} · MD ${SITE.url}/modules/${m.slug}.md · JSON ${SITE.url}/modules/${m.slug}.json`,
    );
    if (m.status === "live") {
      for (const s of m.sections) {
        lines.push(
          `  - [${s.title}](${SITE.url}/modules/${m.slug}/${s.slug}) · ${SITE.url}/modules/${m.slug}/${s.slug}.md · ${SITE.url}/modules/${m.slug}/${s.slug}.json`,
        );
      }
    }
    lines.push("");
  }

  lines.push("## Optional");
  lines.push("");
  for (const m of liveModules) {
    if (m.officialSource) {
      lines.push(`- Official source for ${m.shortTitle}: ${m.officialSource.url}`);
    }
  }
  lines.push("");

  return textResponse(lines.join("\n"), "text/plain");
};
