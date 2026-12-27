import {
  ARTICLE_MODULES,
  articleModuleMeta,
  articleUrls,
  isArticleModuleSlug,
  type CodexArticle,
} from "./articles";
import { AI_ACT_CONSOLIDATION_ID, AI_ACT_SLUG } from "../data/ai-act/meta";
import { COUNTS as AI_ACT_COUNTS } from "../data/ai-act/source";
import { CRA_CONSOLIDATION_ID, CRA_SLUG } from "../data/cra/meta";
import { COUNTS as CRA_COUNTS } from "../data/cra/source";
import { BATTERY_CONSOLIDATION_ID, BATTERY_SLUG } from "../data/battery/meta";
import { COUNTS as BATTERY_COUNTS } from "../data/battery/source";
import { NIS2_CONSOLIDATION_ID, NIS2_SLUG } from "../data/nis2/meta";
import { COUNTS as NIS2_COUNTS } from "../data/nis2/source";
import { ESPR_CONSOLIDATION_ID, ESPR_COUNTS, ESPR_SLUG } from "../data/espr/meta";
import {
  ROHS_CONSOLIDATION_ID,
  ROHS_PPWR_COUNTS,
  ROHS_PPWR_SLUG,
} from "../data/rohs-ppwr/meta";
import {
  DATA_ACT_CELEX_BASE,
  DATA_ACT_COUNTS,
  DATA_ACT_SLUG,
} from "../data/data-act/meta";
import { NANDO_COUNTS, NANDO_SLUG } from "../data/nando/meta";
import naceManifest from "../data/nace/generated/manifest.json";
import { NACE_SLUG } from "../data/nace/meta";
import reachManifest from "../data/reach/generated/manifest.json";
import { REACH_SLUG, SVHC_PROVENANCE } from "../data/reach/meta";
import { SITE } from "../data/site";
import type { Block, ModuleDoc, PlannedModule, SectionDoc } from "./types";

function esc(text: string): string {
  return text.replace(/\r\n/g, "\n");
}

function renderBlocks(blocks: Block[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case "p":
        out.push(esc(b.text));
        break;
      case "h2":
        out.push(`## ${esc(b.text)}`);
        break;
      case "h3":
        out.push(`### ${esc(b.text)}`);
        break;
      case "excerpt":
        out.push(`> ${esc(b.text).replace(/\n/g, "\n> ")}\n>\n> — ${esc(b.citation)}`);
        break;
      case "note":
        out.push(
          `> **${esc(b.title ?? "Note")}.** ${esc(b.text)}`,
        );
        break;
      case "ul":
        out.push(b.items.map((i) => `- ${esc(i)}`).join("\n"));
        break;
      case "ol":
        out.push(b.items.map((i, n) => `${n + 1}. ${esc(i)}`).join("\n"));
        break;
      case "table": {
        const head = `| ${b.columns.join(" | ")} |`;
        const sep = `| ${b.columns.map(() => "---").join(" | ")} |`;
        const rows = b.rows.map((r) => `| ${r.join(" | ")} |`).join("\n");
        out.push([b.caption ? `*${esc(b.caption)}*` : "", head, sep, rows].filter(Boolean).join("\n"));
        break;
      }
      case "deflist":
        for (const item of b.items) {
          out.push(`**${esc(item.term)}** — ${esc(item.citation)}\n\n${esc(item.definition)}`);
        }
        break;
      case "meta":
        out.push(b.fields.map((f) => `- **${esc(f.label)}:** ${esc(f.value)}`).join("\n"));
        break;
    }
    out.push("");
  }
  return out.join("\n").trim() + "\n";
}

function header(title: string, extra: string[] = []): string {
  return [
    `# ${title}`,
    "",
    `Source: ${SITE.name} (${SITE.url})`,
    `Maintained by ${SITE.maintainer.name} — ${SITE.maintainer.role}`,
    "",
    SITE.disclaimer,
    ...extra,
    "",
  ].join("\n");
}

export function sectionToMarkdown(mod: ModuleDoc, section: SectionDoc): string {
  const extra = [
    "",
    `Module: ${mod.title}`,
    `Canonical: ${SITE.url}/modules/${mod.slug}/${section.slug}`,
    `JSON: ${SITE.url}/modules/${mod.slug}/${section.slug}.json`,
    `Official source: ${section.source.url}`,
    `Citations: ${section.citations.join("; ")}`,
    `Last verified: ${mod.lastVerified ?? "n/a"}`,
  ];
  const items =
    section.items && section.items.length
      ? [
          "",
          "## Structured items",
          "",
          ...section.items.flatMap((it) => [
            `### ${it.id} — ${it.title}`,
            "",
            `Citation: ${it.citation}`,
            "",
            it.text,
            "",
          ]),
        ].join("\n")
      : "";
  return header(section.title, extra) + "\n" + renderBlocks(section.blocks) + items;
}

export function moduleToMarkdown(mod: ModuleDoc): string {
  const extra = [
    "",
    `Status: ${mod.status}`,
    `Version: ${mod.version ?? "n/a"}`,
    `Canonical: ${SITE.url}/modules/${mod.slug}`,
    `JSON: ${SITE.url}/modules/${mod.slug}.json`,
    mod.officialSource ? `Official source: ${mod.officialSource.url}` : "",
    `Effective date: ${mod.effectiveDate ?? "n/a"}`,
    `Last verified: ${mod.lastVerified ?? "n/a"}`,
  ].filter(Boolean);
  const toc = mod.sections
    .map(
      (s) =>
        `- [${s.title}](${SITE.url}/modules/${mod.slug}/${s.slug}) — [md](${SITE.url}/modules/${mod.slug}/${s.slug}.md) — [json](${SITE.url}/modules/${mod.slug}/${s.slug}.json)`,
    )
    .join("\n");
  return (
    header(mod.title, extra) +
    "\n" +
    mod.summary +
    "\n\n## Sections\n\n" +
    toc +
    "\n"
  );
}

export function plannedToMarkdown(mod: PlannedModule): string {
  return header(mod.title, [
    "",
    "Status: planned",
    `Canonical: ${SITE.url}/modules/${mod.slug}`,
  ]) + "\n" + mod.summary + "\n\nThis module is planned. No dataset has been published yet.\n";
}

export function sectionToJson(mod: ModuleDoc, section: SectionDoc) {
  return {
    techcodex: {
      version: SITE.version,
      generated: SITE.lastVerified,
      disclaimer: SITE.disclaimer,
    },
    module: {
      id: mod.id,
      slug: mod.slug,
      title: mod.title,
      status: mod.status,
      version: mod.version,
    },
    section: {
      id: section.id,
      slug: section.slug,
      title: section.title,
      summary: section.summary,
      citations: section.citations,
      source: section.source,
      canonical: `${SITE.url}/modules/${mod.slug}/${section.slug}`,
      html: `${SITE.url}/modules/${mod.slug}/${section.slug}`,
      md: `${SITE.url}/modules/${mod.slug}/${section.slug}.md`,
      json: `${SITE.url}/modules/${mod.slug}/${section.slug}.json`,
    },
    blocks: section.blocks,
    items: section.items ?? [],
  };
}

export function moduleToJson(mod: ModuleDoc) {
  return {
    techcodex: {
      version: SITE.version,
      generated: SITE.lastVerified,
      disclaimer: SITE.disclaimer,
    },
    module: {
      id: mod.id,
      slug: mod.slug,
      title: mod.title,
      shortTitle: mod.shortTitle,
      status: mod.status,
      version: mod.version,
      officialCitation: mod.officialCitation,
      officialSource: mod.officialSource,
      effectiveDate: mod.effectiveDate,
      lastVerified: mod.lastVerified,
      publishedDate: mod.publishedDate,
      summary: mod.summary,
      canonical: `${SITE.url}/modules/${mod.slug}`,
      html: `${SITE.url}/modules/${mod.slug}`,
      md: `${SITE.url}/modules/${mod.slug}.md`,
      json: `${SITE.url}/modules/${mod.slug}.json`,
      sections: mod.sections.map((s) => ({
        id: s.id,
        slug: s.slug,
        title: s.title,
        summary: s.summary,
        citations: s.citations,
        html: `${SITE.url}/modules/${mod.slug}/${s.slug}`,
        md: `${SITE.url}/modules/${mod.slug}/${s.slug}.md`,
        json: `${SITE.url}/modules/${mod.slug}/${s.slug}.json`,
        itemCount: s.items?.length ?? 0,
      })),
      ...(isArticleModuleSlug(mod.slug)
        ? {
            articles: ARTICLE_MODULES[mod.slug].articles.map((a) => {
              const urls = articleUrls(mod.slug, a.article_number);
              return {
                number: a.article_number,
                citation: a.article,
                title: a.title,
                chapter: a.chapter,
                html: urls.html,
                md: urls.md,
                json: urls.json,
              };
            }),
            articleCount: ARTICLE_MODULES[mod.slug].total,
          }
        : {}),
      ...(mod.slug === NACE_SLUG
        ? {
            classifications: naceManifest.counts,
            derivedCrosswalk: true,
          }
        : {}),
      ...(mod.slug === REACH_SLUG
        ? {
            svhc: {
              entries: reachManifest.counts.svhc,
              latestInclusionDate: reachManifest.counts.latestInclusionDate,
              latestDecision: reachManifest.counts.latestDecision,
              snapshot: SVHC_PROVENANCE.snapshotDate,
              provenance: reachManifest.provenance.svhc,
            },
            oel: {
              annexRows: reachManifest.counts.oel,
              byList: reachManifest.counts.oelByList,
              provenance: reachManifest.provenance.oel,
            },
          }
        : {}),
      ...(mod.slug === AI_ACT_SLUG
        ? {
            consolidationId: AI_ACT_CONSOLIDATION_ID,
            aiAct: {
              articles: ARTICLE_MODULES[AI_ACT_SLUG].total,
              insertedArticles: ARTICLE_MODULES[AI_ACT_SLUG].inserted,
              timelineEntries: AI_ACT_COUNTS.timeline_entries,
              definitions: AI_ACT_COUNTS.definitions,
              article5Points: AI_ACT_COUNTS.article_5_1_points,
              article5Paragraphs: AI_ACT_COUNTS.article_5_paragraphs,
              annexIiiCategories: AI_ACT_COUNTS.annex_III_categories,
              annexIiiSubitems: AI_ACT_COUNTS.annex_III_lettered_subitems,
              annexIActs: AI_ACT_COUNTS.annex_I_listed_acts,
              gpaiArticles: ["51", "52", "53", "54", "55", "56"],
            },
          }
        : {}),
      ...(mod.slug === CRA_SLUG
        ? {
            consolidationId: CRA_CONSOLIDATION_ID,
            cra: {
              articles: ARTICLE_MODULES[CRA_SLUG].total,
              unconsolidatedAmendment: "32025R0327 Article 104 (Articles 13, 31, 32)",
              timelineEntries: CRA_COUNTS.timeline_entries,
              definitions: CRA_COUNTS.definitions,
              annexIiiClassI: CRA_COUNTS.annex_III_class_I_items,
              annexIiiClassII: CRA_COUNTS.annex_III_class_II_items,
              annexIvItems: CRA_COUNTS.annex_IV_items,
              annexIPartIPoints: CRA_COUNTS.annex_I_part_I_points,
              annexIPartIPoint2Requirements: CRA_COUNTS.annex_I_part_I_point_2_lettered_requirements,
              annexIPartIIPoints: CRA_COUNTS.annex_I_part_II_points,
            },
          }
        : {}),
      ...(mod.slug === BATTERY_SLUG
        ? {
            consolidationId: BATTERY_CONSOLIDATION_ID,
            battery: {
              timelineEntries: BATTERY_COUNTS.timeline_entries,
              definitions: BATTERY_COUNTS.article_3_1_definitions,
              art32Groups: BATTERY_COUNTS.article_3_2_cross_referenced_groups,
              annexISubstances: BATTERY_COUNTS.annex_I_substance_entries,
              annexXiiiItems: BATTERY_COUNTS.annex_XIII_items,
              amendingActs: BATTERY_COUNTS.amending_acts,
            },
          }
        : {}),
      ...(mod.slug === NIS2_SLUG
        ? {
            consolidationId: NIS2_CONSOLIDATION_ID,
            nis2: {
              timelineEntries: NIS2_COUNTS.timeline_entries,
              relativeDeadlines: NIS2_COUNTS.relative_deadlines,
              definitions: NIS2_COUNTS.article_6_definitions,
              annexISectors: NIS2_COUNTS.annex_I_sectors,
              annexIRows: NIS2_COUNTS.annex_I_table_rows,
              annexIEntityTypes: NIS2_COUNTS.annex_I_entity_entries,
              annexIISectors: NIS2_COUNTS.annex_II_sectors,
              annexIIRows: NIS2_COUNTS.annex_II_table_rows,
              annexIIEntityTypes: NIS2_COUNTS.annex_II_entity_entries,
              article21Measures: NIS2_COUNTS.article_21_minimum_measures,
              implementingRegulation: "32024R2690",
              amendingActs: NIS2_COUNTS.amending_acts_to_32022L2555,
            },
          }
        : {}),
      ...(mod.slug === ESPR_SLUG
        ? {
            consolidationId: ESPR_CONSOLIDATION_ID,
            espr: {
              articles: ESPR_COUNTS.articles,
              chapters: ESPR_COUNTS.chapters,
              annexes: ESPR_COUNTS.annexes,
              timelineEntries: ESPR_COUNTS.timeline_entries,
              relativeDeadlines: ESPR_COUNTS.relative_deadlines,
              definitions: ESPR_COUNTS.article_2_definitions,
              productAspects: ESPR_COUNTS.product_aspects_art_5_1,
              annexIParameters: ESPR_COUNTS.annex_I_product_parameters,
              annexIiiDataElements: ESPR_COUNTS.annex_III_dpp_data_elements,
              annexViiCnEntries: ESPR_COUNTS.annex_VII_cn_entries,
              annexViiGroups: ESPR_COUNTS.annex_VII_groups,
              dppHarmonisedStandards: ESPR_COUNTS.dpp_harmonised_standards,
              dppRegistry: "32026R1778",
              dppStandardsDecision: "32026D1736",
              workingPlan: "52025DC0187",
              amendingActs: ESPR_COUNTS.amending_acts,
            },
          }
        : {}),
      ...(mod.slug === ROHS_PPWR_SLUG
        ? {
            consolidationId: ROHS_CONSOLIDATION_ID,
            rohsPpwr: {
              rohsDefinitions: ROHS_PPWR_COUNTS.rohs_article_3_definitions,
              ppwrDefinitions: ROHS_PPWR_COUNTS.ppwr_article_3_numbered_definitions,
              annexICategories: ROHS_PPWR_COUNTS.rohs_annex_I_categories,
              annexIISubstances: ROHS_PPWR_COUNTS.rohs_annex_II_substances,
              annexIIISubstantive: ROHS_PPWR_COUNTS.rohs_annex_III_substantive_entries,
              annexIIIRows: ROHS_PPWR_COUNTS.rohs_annex_III_table_rows_excluding_header,
              annexIVEntries: ROHS_PPWR_COUNTS.rohs_annex_IV_numbered_entries,
              rohsTimelineEntries: ROHS_PPWR_COUNTS.rohs_timeline_entries,
              ppwrTimelineEntries: ROHS_PPWR_COUNTS.ppwr_timeline_entries,
              ppwrArticles: ROHS_PPWR_COUNTS.ppwr_articles,
              ppwrChapters: ROHS_PPWR_COUNTS.ppwr_chapters,
              ppwrAnnexes: ROHS_PPWR_COUNTS.ppwr_annexes,
              futureConsolidation: "02011L0065-20270813",
              suspendingAct: "32026R2859",
            },
          }
        : {}),
      ...(mod.slug === DATA_ACT_SLUG
        ? {
            consolidationId: DATA_ACT_CELEX_BASE,
            dataAct: {
              articles: DATA_ACT_COUNTS.articles,
              chapters: DATA_ACT_COUNTS.chapters,
              annexes: DATA_ACT_COUNTS.annexes,
              recitals: DATA_ACT_COUNTS.recitals,
              timelineEntries: DATA_ACT_COUNTS.timeline_entries,
              relativeDeadlines: DATA_ACT_COUNTS.relative_deadlines,
              definitions: DATA_ACT_COUNTS.article_2_definitions,
              art13Blacklist: DATA_ACT_COUNTS.art_13_4_black_list_terms,
              art13Greylist: DATA_ACT_COUNTS.art_13_5_grey_list_terms,
              amendingActs: DATA_ACT_COUNTS.amending_acts,
              englishCorrigendum: "32023R2854R(01)",
              modelTerms: "32026H2394",
              vehicleGuidance: "52025XC05026",
              noEnglishConsolidation: "02023R2854-20231222",
            },
          }
        : {}),
      ...(mod.slug === NANDO_SLUG
        ? {
            nando: {
              notifications: NANDO_COUNTS.notifications_total,
              organisations: NANDO_COUNTS.distinct_organization_refe_cd,
              officialNames: NANDO_COUNTS.distinct_official_names,
              nbNumbers: NANDO_COUNTS.distinct_nb_numbers,
              machineryRegulation: NANDO_COUNTS.machinery_2023_1230,
              ped: NANDO_COUNTS.ped_2014_68_eu,
              atex: NANDO_COUNTS.atex_2014_34_eu,
              batteries: NANDO_COUNTS.batteries_2023_1542,
              aiAct: NANDO_COUNTS.ai_act_2024_1689,
              cra: NANDO_COUNTS.cra_2024_2847,
              machineryDirective: NANDO_COUNTS.machinery_2006_42_ec,
              nlOrganisations: NANDO_COUNTS.nl_organizations,
              nlNotifications: NANDO_COUNTS.nl_notifications,
            },
          }
        : {}),
    },
  };
}

export function articleToMarkdown(mod: ModuleDoc, article: CodexArticle): string {
  const meta = articleModuleMeta(mod.slug);
  const urls = articleUrls(mod.slug, article.article_number);
  const extra = [
    "",
    `Module: ${mod.title}`,
    `Canonical: ${urls.canonical}`,
    `JSON: ${urls.json}`,
    `Official source: ${meta?.eurlex ?? ""}`,
    `Consolidation: ${meta?.consolidationId ?? ""}`,
    `Citation: ${article.article}`,
    `Last verified: ${mod.lastVerified ?? "n/a"}`,
  ];
  const refs = article.cross_references;
  const ua = article.unconsolidated_amendment;
  const body = [
    `Chapter: ${article.chapter} — ${article.chapter_title}`,
    article.section ? `Section: ${article.section}${article.section_title ? ` — ${article.section_title}` : ""}` : "",
    article.inserted_by ? `Inserted by: ${article.inserted_by}` : "",
    article.title_note ? `Title note: ${article.title_note}` : "",
    article.amendment_markers_in_text?.length
      ? `Amendment markers: ${article.amendment_markers_in_text.join(", ")}`
      : "",
    article.corrected_by?.length
      ? `Corrected by: ${article.corrected_by.map((c) => `${c.marker} (${c.celex})`).join("; ")}`
      : "",
    "",
    "## Core obligation / scope",
    "",
    article.core_obligation_or_scope,
    "",
    "## Exemptions / carve-outs",
    "",
    article.exemptions_or_carve_outs,
    "",
    "## Cross-references",
    "",
    `- Articles of this Regulation: ${refs?.articles_of_this_regulation?.join("; ") || "none"}`,
    `- Annexes: ${refs?.annexes?.join("; ") || "none"}`,
    `- Chapters: ${refs?.chapters?.join("; ") || "none"}`,
    `- External provisions / other EU acts: ${refs?.external_provisions_and_eu_acts?.join("; ") || "none"}`,
    "",
    "## Dates mentioned in article",
    "",
    article.dates_mentioned_in_article?.length
      ? article.dates_mentioned_in_article.map((d) => `- ${d}`).join("\n")
      : "None.",
    "",
    "## Transition / application / review dates",
    "",
    article.transition_application_review_dates ?? "",
    ua
      ? [
          "",
          `## Unconsolidated amendment — ${ua.amending_act} ${ua.amending_provision}`,
          "",
          ua.status,
          "",
          `- Effect: ${ua.effect}`,
          ua.amending_act_application ? `- Application / interpretation: ${ua.amending_act_application}` : "",
          ua.replacement_text_verbatim
            ? ["", "### Replacement text (not in pinned consolidation)", "", ua.replacement_text_verbatim].join("\n")
            : "",
          ua.inserted_text_verbatim
            ? ["", "### Inserted text (not in pinned consolidation)", "", ua.inserted_text_verbatim].join("\n")
            : "",
        ]
          .filter(Boolean)
          .join("\n")
      : "",
    "",
    "## Verbatim text",
    "",
    article.verbatim_text
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n"),
    "",
    `> — ${article.article}`,
  ].join("\n");
  return header(`${article.article} — ${article.title}`, extra) + "\n" + body + "\n";
}

export function articleToJson(mod: ModuleDoc, article: CodexArticle) {
  const meta = articleModuleMeta(mod.slug);
  const urls = articleUrls(mod.slug, article.article_number);
  const source = meta?.source ?? {
    name: mod.officialSource?.name ?? mod.title,
    url: mod.officialSource?.url ?? urls.canonical,
    celex: mod.officialSource?.celex,
  };
  const consolidationId = meta?.consolidationId ?? source.celex ?? null;
  return {
    techcodex: {
      version: SITE.version,
      generated: SITE.lastVerified,
      disclaimer: SITE.disclaimer,
    },
    module: {
      id: mod.id,
      slug: mod.slug,
      title: mod.title,
      status: mod.status,
      version: mod.version,
    },
    article: {
      ...article,
      citation: article.article,
      consolidationId,
      officialSource: source,
      canonical: urls.canonical,
      html: urls.html,
      md: urls.md,
      json: urls.json,
    },
    source,
    consolidationId,
    officialSource: source,
    eurlex: meta?.eurlex ?? source.url,
    canonical: urls.canonical,
    html: urls.html,
    md: urls.md,
    json: urls.json,
  };
}

export function plannedToJson(mod: PlannedModule) {
  return {
    techcodex: {
      version: SITE.version,
      generated: SITE.lastVerified,
      disclaimer: SITE.disclaimer,
    },
    module: {
      ...mod,
      canonical: `${SITE.url}/modules/${mod.slug}`,
      html: `${SITE.url}/modules/${mod.slug}`,
      md: `${SITE.url}/modules/${mod.slug}.md`,
      json: `${SITE.url}/modules/${mod.slug}.json`,
      sections: [],
    },
  };
}

export function jsonResponse(data: unknown): Response {
  return new Response(JSON.stringify(data, null, 2) + "\n", {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export function markdownResponse(body: string): Response {
  return new Response(body.endsWith("\n") ? body : body + "\n", {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export function textResponse(body: string, type = "text/plain"): Response {
  return new Response(body.endsWith("\n") ? body : body + "\n", {
    headers: {
      "Content-Type": `${type}; charset=utf-8`,
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export type AnyModule = ModuleDoc | PlannedModule;

export function isLive(mod: AnyModule): mod is ModuleDoc {
  return mod.status === "live";
}
