import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import { CRA_SLUG } from "../cra/meta";
import { MACHINERY_SLUG } from "../machinery/meta";
import { REACH_SLUG } from "../reach/meta";
import {
  BATTERY_BASE_SOURCE,
  BATTERY_CONSOLIDATION_ID,
  BATTERY_ELI_PAGE,
  BATTERY_EURLEX_BASE,
  BATTERY_EURLEX_CONSOLIDATED,
  BATTERY_ID,
  BATTERY_SLUG,
  BATTERY_SOURCE,
  CRA_MODULE_PATH,
  MACHINERY_MODULE_PATH,
  REACH_MODULE_PATH,
} from "./meta";
import {
  ANNEX_I,
  ANNEX_XII,
  ANNEX_XIII_ITEMS,
  ARTICLE_8,
  ART_3_2_GROUPS,
  ART_3_2_VERBATIM,
  CHAPTER_VI,
  COLLECTION,
  CONFORMITY,
  COUNTS,
  CROSS_REFERENCES,
  DEFINITIONS,
  DUE_DILIGENCE,
  META,
  PASSPORT,
  RELATIVE_DEADLINES,
  SCOPE,
  SOURCE,
  TIMELINE,
  article48,
  definitionAnchor,
  definitionUrls,
  formattedDefinitionText,
} from "./source";

function definitionsPath(): string {
  return `/modules/${BATTERY_SLUG}/definitions`;
}

const m1 = META.amending_acts.find((a) => a.marker === "M1")!;
const m2 = META.amending_acts.find((a) => a.marker === "M2")!;
const m3 = META.amending_acts.find((a) => a.marker === "M3")!;
const m4 = META.amending_acts.find((a) => a.marker === "M4")!;
const art48 = article48();

const englishCorrigenda = META.corrigenda.filter((c) => c.english_expression === true);

const overview: SectionDoc = {
  id: "overview",
  slug: "overview",
  title: "Overview & legal basis",
  summary:
    "Regulation (EU) 2023/1542 concerning batteries and waste batteries, as consolidated in 02023R1542-20261111 (M1–M4). Includes the due diligence deferral to 18 August 2027 (32025R1561), the revised Annex I with hexavalent chromium (32026R1738), and the Art. 11(2) derogations (32026R1770). Unconsolidated amending acts 32026R2810 and 32026R2835 are not in this pin.",
  citations: [
    "Regulation (EU) 2023/1542 (CELEX 32023R1542)",
    "consolidated 02023R1542-20261111",
    "Regulation (EU) 2024/1781 (CELEX 32024R1781) — M1",
    "Regulation (EU) 2025/1561 (CELEX 32025R1561) — M2",
    "Regulation (EU) 2026/1738 (CELEX 32026R1738) — M3",
    "Commission Delegated Regulation (EU) 2026/1770 (CELEX 32026R1770) — M4",
    "Regulation (EU) 2026/2810 (CELEX 32026R2810) — unconsolidated",
    "Regulation (EU) 2026/2835 (CELEX 32026R2835) — unconsolidated",
    "Article 96",
    "Article 48",
  ],
  source: BATTERY_SOURCE,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Instrument", value: "Regulation (EU) 2023/1542" },
        { label: "Full title", value: META.title },
        { label: "Date of the act", value: META.document_date },
        { label: "OJ publication", value: META.oj_reference },
        {
          label: "CELEX (authentic act)",
          value: META.base_celex,
          href: BATTERY_EURLEX_BASE,
        },
        {
          label: "CELEX (consolidated)",
          value: META.pinned_consolidation,
          href: META.official_url,
        },
        { label: "Consolidation label", value: META.pinned_consolidation_label },
        { label: "ELI", value: META.eli, href: BATTERY_ELI_PAGE },
        {
          label: "Consolidation ELI",
          value: META.pinned_consolidation_eli,
          href: META.pinned_consolidation_eli,
        },
        { label: "Entry into force", value: `${META.entry_into_force} (Article 96(1))` },
        { label: "General application", value: "2024-02-18 (Article 96(2))" },
        { label: "Digital Battery Passport", value: "2027-02-18 (Article 77(1))" },
        { label: "Due diligence (deferred)", value: "2027-08-18 (Article 48(1) as amended by 32025R1561)" },
        { label: "Articles", value: String(COUNTS.articles) },
        { label: "Annexes", value: String(COUNTS.annexes) },
        { label: "Amending acts in pin", value: "M1–M4 (unconsolidated: 32026R2810, 32026R2835)" },
        { label: "Last verified", value: SOURCE.verification_date },
        {
          label: "SHA-256 (EN XHTML 02023R1542-20261111)",
          value: META.sha256["pinned_consolidation_02023R1542-20261111_EN_xhtml"],
        },
      ],
    },
    {
      type: "h2",
      id: "pinned-text",
      text: "Pinned consolidated text",
    },
    {
      type: "p",
      text: `This module follows the English CELLAR XHTML of consolidated text ${META.pinned_consolidation} (${META.pinned_consolidation_label}). The authentic act is CELEX ${META.base_celex}, ${META.oj_reference}, document date ${META.document_date}. Entry into force: ${META.entry_into_force} (Article 96(1)). Unconsolidated amending acts: 32026R2810 and 32026R2835 (OJ L 29.12.2026). They are not incorporated in ${META.pinned_consolidation}.`,
    },
    {
      type: "h2",
      id: "amending-acts",
      text: "Amending acts (M1–M4 in the pin; M5–M6 not yet consolidated)",
    },
    {
      type: "table",
      caption: `${COUNTS.amending_acts} amending acts of 32023R1542. M1–M4 are incorporated in ${META.pinned_consolidation}. 32026R2810 and 32026R2835 are not.`,
      columns: ["Marker", "CELEX", "Entry into force", "Effect"],
      rows: META.amending_acts.map((a) => [a.marker, a.celex, a.entry_into_force, a.effect]),
    },
    {
      type: "note",
      title: "Due diligence deferral (M2)",
      text: `${m2.effect} ${DUE_DILIGENCE.deferral}`,
    },
    {
      type: "note",
      title: "32026R2835 — not in pinned consolidation 02023R1542-20261111",
      text: "Regulation (EU) 2026/2835, OJ L, 2026/2835, 29.12.2026, entry into force 18 January 2027. Article 5 applies from 18 January 2027. Art. 47 first paragraph: pinned text has net turnover of less than EUR 40 million; 32026R2835 replaces that paragraph with net turnover of less than EUR 200 million (group test: whose net turnover on a consolidated basis equals or exceeds the limit of EUR 200 million). Art. 52(3): pinned text opens “on an annual basis”; 32026R2835 replaces paragraph 3 with “at the latest by 18 August 2028 and at least every five years thereafter”. Art. 52(3a) is inserted. Review under Art. 7 of 32026R2835 by 19 January 2032. EN XHTML SHA-256 8e0c0522ab92c571e62e52dcdf31ca5cbb034d8a306c93efb63ce42b8bf1f7bc.",
    },
    {
      type: "note",
      title: "32026R2810 — not in pinned consolidation 02023R1542-20261111",
      text: "Regulation (EU) 2026/2810, OJ L, 2026/2810, 29.12.2026, entry into force 18 January 2027. Art. 5 point (2) (new Art. 16(4)) applies from 18 January 2027. Art. 5 point (1) and points (3) to (9) and Annex V apply from 13 July 2029. Art. 3(1) definition count remains 68 until (23a) applies on 13 July 2029. EN XHTML SHA-256 daeed2b3503fd0069859623eeb38ce1c82f11dc3351e1dbcf33a263091b99c1c.",
    },
    {
      type: "h2",
      id: "english-corrigenda",
      text: "English corrigenda",
    },
    {
      type: "p",
      text: `${COUNTS.corrigenda_to_base_act_with_english_expression} English corrigenda to the base act (${englishCorrigenda.map((c) => c.celex).join(", ")}), all incorporated in the pinned text. ${META.corrigendum_to_amending_act_affecting_battery_text}.`,
    },
    {
      type: "h2",
      id: "what-this-module-publishes",
      text: "What this module publishes",
    },
    {
      type: "ul",
      items: [
        `Application timeline: all ${COUNTS.timeline_entries} verified dates, including 18 February 2027 (Digital Battery Passport, Art. 77(1)) and 18 August 2027 (due diligence, Art. 48(1) as amended by 32025R1561).`,
        `All ${COUNTS.article_3_1_definitions} Article 3(1) definitions (points (1)–(68)) and ${COUNTS.article_3_2_cross_referenced_groups} Article 3(2) cross-referenced definition groups.`,
        `Annex I restricted substances: ${COUNTS.annex_I_substance_entries} entries including hexavalent chromium (M3, 32026R1738, applies from 13 August 2026).`,
        `Article 8 recycled content: ${COUNTS.article_8_target_rows} target rows (${COUNTS.article_8_target_values} values).`,
        `Collection and recycling: ${COUNTS.article_59_60_collection_targets} Art. 59–60 collection targets; Annex XII Part B (${COUNTS.annex_XII_part_B_targets}) and Part C (${COUNTS.annex_XII_part_C_targets}).`,
        `Battery passport: Art. 77–78 and Annex XIII (${COUNTS.annex_XIII_items} items in ${COUNTS.annex_XIII_points} points).`,
        "Conformity and operators: Articles 17–20, Annex VIII, Chapter VI.",
      ],
    },
    {
      type: "h2",
      id: "delegated-and-implementing",
      text: "Delegated and implementing acts based on 32023R1542",
    },
    {
      type: "ul",
      items: META.delegated_and_implementing_acts.map(
        (a) =>
          `${a.celex}: ${a.title} Legal basis ${a.legal_basis}. In force ${a.entry_into_force}. Amends base text: ${String(a.amends_base_text)}.`,
      ),
    },
    {
      type: "h2",
      id: "cross-references",
      text: "Cross-references to existing TechCodex modules",
    },
    {
      type: "meta",
      fields: [
        {
          label: "Module 2 — REACH SVHC / OEL (explicit statutory citation)",
          value: REACH_SLUG,
          href: REACH_MODULE_PATH,
        },
        {
          label: "Module 1 — Machinery Regulation (thematic link only)",
          value: MACHINERY_SLUG,
          href: MACHINERY_MODULE_PATH,
        },
        {
          label: "Module 5 — Cyber Resilience Act (thematic link only)",
          value: CRA_SLUG,
          href: CRA_MODULE_PATH,
        },
      ],
    },
    {
      type: "ul",
      items: CROSS_REFERENCES.flatMap((cr) =>
        cr.references.map((r) => `${cr.module} (${cr.type}): ${r}`),
      ),
    },
    {
      type: "h2",
      id: "article-96",
      text: "Article 96 — Entry into force and application",
    },
    {
      type: "excerpt",
      citation: "Article 96",
      text: SOURCE.article_96_verbatim,
    },
  ],
};

const timelineItems: CatalogItem[] = TIMELINE.map((t, i) => ({
  id: `timeline-${t.date}-${String(i + 1).padStart(2, "0")}`,
  citation: t.source,
  title: `${t.date} — ${t.event}`,
  text: [t.date, t.kind, t.event, t.scope, t.source, t.origin].join(". "),
  part: t.origin,
}));

const timeline: SectionDoc = {
  id: "timeline",
  slug: "timeline",
  title: "Application timeline",
  summary: `All ${COUNTS.timeline_entries} verified dates from consolidated text ${BATTERY_CONSOLIDATION_ID}, including the due diligence deferral to 18 August 2027 (32025R1561) and Digital Battery Passport application from 18 February 2027 (Art. 77(1)), plus unconsolidated 32026R2810 and 32026R2835 dates that are not in the pin.`,
  citations: [
    "Article 96",
    "Article 48",
    "Article 77",
    "Article 59",
    "Article 8",
    "Annex I",
    "Annex XII",
    "Regulation (EU) 2025/1561",
    "Regulation (EU) 2026/1738",
    "Commission Delegated Regulation (EU) 2026/1770",
    "Regulation (EU) 2026/2810",
    "Regulation (EU) 2026/2835",
  ],
  source: BATTERY_SOURCE,
  items: timelineItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Entries", value: String(COUNTS.timeline_entries) },
        { label: "Entry into force", value: "2023-08-17" },
        { label: "General application", value: "2024-02-18" },
        { label: "Digital Battery Passport", value: "2027-02-18" },
        { label: "Due diligence (deferred)", value: "2027-08-18" },
        { label: "M3 Annex I applies", value: "2026-08-13" },
        { label: "M4 Art. 11(2) in force", value: "2026-11-11" },
      ],
    },
    {
      type: "note",
      title: "Due diligence date is deferred",
      text: "Due diligence obligations were originally to be applied from 18 August 2025; postponed by 32025R1561. Article 48(1) of the pinned consolidation reads from 18 August 2027.",
    },
    {
      type: "h2",
      id: "dates",
      text: "Verified dates",
    },
    {
      type: "table",
      caption: `Every date in the Module 6 primary-source timeline (${COUNTS.timeline_entries} entries).`,
      columns: ["Date", "Kind", "Event", "Source", "Origin"],
      rows: TIMELINE.map((t) => [t.date, t.kind, t.event, t.source, t.origin]),
    },
    {
      type: "h2",
      id: "relative-deadlines",
      text: "Relative deadlines and periods",
    },
    {
      type: "table",
      caption: `${COUNTS.relative_deadlines} relative rules (not calendar dates).`,
      columns: ["Provision", "Rule"],
      rows: RELATIVE_DEADLINES.map((r) => [r.provision, r.rule]),
    },
    {
      type: "h2",
      id: "article-48",
      text: art48 ? `${art48.article} — ${art48.title}` : "Article 48 — Battery due diligence policies",
    },
    {
      type: "excerpt",
      citation: "Article 48",
      text: art48?.verbatim ?? DUE_DILIGENCE.deferral,
    },
  ],
};

const scopeItems: CatalogItem[] = SCOPE.categories.map((c, i) => ({
  id: `category-${i + 1}`,
  citation: c.definition,
  title: c.category,
  text: [c.category, c.definition, c.thresholds, c.subcategory ?? ""].filter(Boolean).join(". "),
  part: "category",
}));

const scopeCategories: SectionDoc = {
  id: "scope-categories",
  slug: "scope-categories",
  title: "Scope and battery categories",
  summary:
    "Five battery categories in Art. 1(3) and Art. 3(1)(9)–(15): portable, LMT, SLI, industrial and electric vehicle batteries. Art. 1(5)–(6) exemptions. Art. 11(2) as replaced by 32026R1770 (M4).",
  citations: [
    "Article 1",
    "Article 2",
    "Article 3(1), points (9) to (15)",
    "Article 11",
    "Commission Delegated Regulation (EU) 2026/1770",
  ],
  source: BATTERY_SOURCE,
  items: scopeItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Categories", value: String(SCOPE.categories.length) },
        { label: "2 kWh threshold", value: SCOPE.capacity_threshold_note },
        {
          label: "Machinery (thematic)",
          value: `Art. 3(1)(12) SLI and Art. 11(2)(h) — ${MACHINERY_SLUG}`,
          href: MACHINERY_MODULE_PATH,
        },
      ],
    },
    {
      type: "h2",
      id: "article-1",
      text: "Article 1 — Subject matter and scope",
    },
    {
      type: "excerpt",
      citation: "Article 1",
      text: SCOPE.art_1_verbatim,
    },
    {
      type: "h2",
      id: "article-2",
      text: "Article 2 — Objectives",
    },
    {
      type: "excerpt",
      citation: "Article 2",
      text: SCOPE.art_2_verbatim,
    },
    {
      type: "h2",
      id: "categories",
      text: "Five battery categories",
    },
    {
      type: "table",
      caption: "Art. 1(3) categories with Art. 3(1) definition pointers and thresholds from the pinned text.",
      columns: ["Category", "Definition", "Thresholds / criteria", "Sub-category"],
      rows: SCOPE.categories.map((c) => [
        c.category,
        c.definition,
        c.thresholds,
        c.subcategory ?? "—",
      ]),
    },
    {
      type: "p",
      text: SCOPE.multi_category_rule,
    },
    {
      type: "h2",
      id: "exemptions",
      text: "Exemptions",
    },
    {
      type: "ul",
      items: [`Art. 1(5): ${SCOPE.exemptions.art_1_5}`, `Art. 1(6): ${SCOPE.exemptions.art_1_6}`],
    },
    {
      type: "h2",
      id: "article-11",
      text: "Article 11 — Removability and replaceability of portable batteries (M4 Art. 11(2))",
    },
    {
      type: "p",
      text: `${m4.effect} Application of Article 11: 18 February 2027 (Article 96(2)(a)).`,
    },
    {
      type: "excerpt",
      citation: "Article 11",
      text: SOURCE.article_11_verbatim,
    },
  ],
};

const definitionItems: CatalogItem[] = [
  ...DEFINITIONS.map((d) => {
    const urls = definitionUrls(d);
    return {
      id: definitionAnchor(d.number),
      citation: `Article 3(1), point ${d.label}`,
      title: d.term,
      text: formattedDefinitionText(d),
      href: `${definitionsPath()}#${urls.fragment}`,
      html: urls.html,
      md: urls.md,
      json: urls.json,
      part: "art-3-1",
    };
  }),
  ...ART_3_2_GROUPS.map((g) => ({
    id: `art-3-2-${g.point.replace(/[()]/g, "")}`,
    citation: `Article 3(2), point ${g.point}`,
    title: `Article 3(2)${g.point} — ${g.source}`,
    text: `${g.source}: ${g.terms.join("; ")}`,
    part: "art-3-2",
  })),
];

const definitions: SectionDoc = {
  id: "definitions",
  slug: "definitions",
  title: "Article 3 definitions",
  summary: `All ${COUNTS.article_3_1_definitions} official Article 3(1) definitions from consolidated text ${BATTERY_CONSOLIDATION_ID}, numbered (1) to (68), plus ${COUNTS.article_3_2_cross_referenced_groups} Article 3(2) cross-referenced definition groups.`,
  citations: ["Article 3"],
  source: BATTERY_SOURCE,
  items: definitionItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Article 3(1) definitions", value: String(COUNTS.article_3_1_definitions) },
        { label: "Article 3(2) groups", value: String(COUNTS.article_3_2_cross_referenced_groups) },
        { label: "Consolidation", value: BATTERY_CONSOLIDATION_ID, href: BATTERY_EURLEX_CONSOLIDATED },
        { label: "(1)", value: "battery" },
        { label: "(11)", value: "light means of transport battery or LMT battery" },
        { label: "(12)", value: "starting, lighting and ignition battery or SLI battery" },
        { label: "(14)", value: "electric vehicle battery" },
        { label: "(42)", value: "battery due diligence" },
      ],
    },
    {
      type: "p",
      text: "For the purposes of this Regulation, the following definitions apply (Article 3(1)):",
    },
    {
      type: "deflist",
      items: DEFINITIONS.map((d) => ({
        term: `${d.label} ${d.term}`,
        citation: `Article 3(1), point ${d.label}`,
        definition: formattedDefinitionText(d),
      })),
    },
    {
      type: "h2",
      id: "article-3-2",
      text: "Article 3(2) — cross-referenced definitions",
    },
    {
      type: "excerpt",
      citation: "Article 3(2)",
      text: ART_3_2_VERBATIM,
    },
    {
      type: "table",
      caption: `${COUNTS.article_3_2_cross_referenced_groups} groups of definitions laid down in other Union acts.`,
      columns: ["Point", "Source", "Terms"],
      rows: ART_3_2_GROUPS.map((g) => [g.point, g.source, g.terms.join("; ")]),
    },
  ],
};

const substanceItems: CatalogItem[] = [
  ...ANNEX_I.entries.map((e) => ({
    id: `annex-i-${e.entry}`,
    citation: `Annex I, entry ${e.entry}`,
    title: e.substance,
    text: [e.substance, e.limit, e.scope, e.date, ...e.derogations].join(". "),
    part: "annex-i",
  })),
  ...ARTICLE_8.targets.map((t) => ({
    id: `article-8-${t.phase}`,
    citation: t.provision,
    title: `Article 8 ${t.phase} phase from ${t.from}`,
    text: `${t.provision} from ${t.from}: cobalt ${t.cobalt}, lead ${t.lead}, lithium ${t.lithium}, nickel ${t.nickel}. ${t.scope}`,
    part: "article-8",
  })),
];

const substancesRecycledContent: SectionDoc = {
  id: "substances-recycled-content",
  slug: "substances-recycled-content",
  title: "Restricted substances and recycled content",
  summary: `Annex I as replaced by 32026R1738 (M3, applies from 13 August 2026): ${COUNTS.annex_I_substance_entries} restricted substances including hexavalent chromium. Article 8 recycled-content documentation and ${COUNTS.article_8_target_values} target values in ${COUNTS.article_8_target_rows} phases.`,
  citations: [
    "Annex I",
    "Article 6",
    "Article 8",
    "Regulation (EU) 2026/1738",
    "Regulation (EC) No 1907/2006",
  ],
  source: BATTERY_SOURCE,
  items: substanceItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Annex I entries", value: String(COUNTS.annex_I_substance_entries) },
        { label: "Annex I status", value: ANNEX_I.status },
        { label: "Art. 8 target rows", value: String(COUNTS.article_8_target_rows) },
        { label: "Art. 8 target values", value: String(COUNTS.article_8_target_values) },
        {
          label: "REACH (explicit citation)",
          value: REACH_SLUG,
          href: REACH_MODULE_PATH,
        },
      ],
    },
    {
      type: "note",
      title: "REACH",
      text: CROSS_REFERENCES[0].references.join(" "),
    },
    {
      type: "p",
      text: ANNEX_I.original_annex_I_note,
    },
    {
      type: "h2",
      id: "annex-i",
      text: "Annex I — Restricted substances (M3 table)",
    },
    {
      type: "table",
      caption: `${COUNTS.annex_I_substance_entries} entries in the pinned Annex I table, including hexavalent chromium (entry 4).`,
      columns: ["Entry", "Substance", "Limit", "Scope", "Date", "Derogations"],
      rows: ANNEX_I.entries.map((e) => [
        e.entry,
        e.substance,
        e.limit,
        e.scope,
        e.date,
        e.derogations.join("; ") || "—",
      ]),
    },
    {
      type: "h2",
      id: "annex-i-verbatim",
      text: "Annex I — verbatim (consolidated, M3)",
    },
    {
      type: "excerpt",
      citation: "Annex I",
      text: ANNEX_I.verbatim,
    },
    {
      type: "h2",
      id: "article-6",
      text: "Article 6 — Restrictions on substances",
    },
    {
      type: "excerpt",
      citation: "Article 6",
      text: ANNEX_I.art_6_verbatim,
    },
    {
      type: "h2",
      id: "article-8",
      text: "Article 8 — Recycled content",
    },
    {
      type: "p",
      text: `${ARTICLE_8.scope} Documentation: ${ARTICLE_8.documentation.provision}, start ${ARTICLE_8.documentation.start}; LMT ${ARTICLE_8.documentation.start_LMT}; Commission delegated act deadline ${ARTICLE_8.documentation.commission_delegated_act_deadline}. ${ARTICLE_8.exemption}`,
    },
    {
      type: "table",
      caption: `${COUNTS.article_8_target_rows} recycled-content target rows (${COUNTS.article_8_target_values} values).`,
      columns: ["Phase", "Provision", "From", "Cobalt", "Lead", "Lithium", "Nickel", "Scope"],
      rows: ARTICLE_8.targets.map((t) => [
        t.phase,
        t.provision,
        t.from,
        t.cobalt,
        t.lead,
        t.lithium,
        t.nickel,
        t.scope,
      ]),
    },
    {
      type: "excerpt",
      citation: "Article 8",
      text: ARTICLE_8.verbatim,
    },
  ],
};

const collectionItems: CatalogItem[] = [
  ...COLLECTION.targets.map((t) => ({
    id: `collection-${t.provision.replace(/[^\w]+/g, "-").replace(/^-|-$/g, "")}`,
    citation: t.provision,
    title: `${t.waste_stream} ${t.target} by ${t.by}`,
    text: `${t.provision}: ${t.waste_stream} collection target ${t.target} by ${t.by}.`,
    part: "collection",
  })),
  ...ANNEX_XII.part_B.map((t, i) => ({
    id: `annex-xii-b-${t.phase}-${i + 1}`,
    citation: `Annex XII Part B, phase ${t.phase}`,
    title: `${t.chemistry} ${t.target} by ${t.by}`,
    text: `Annex XII Part B phase ${t.phase}: ${t.chemistry} ${t.target} no later than ${t.by}.`,
    part: "annex-xii-b",
  })),
  ...ANNEX_XII.part_C.map((t, i) => ({
    id: `annex-xii-c-${t.phase}-${t.material}`,
    citation: `Annex XII Part C, phase ${t.phase}`,
    title: `${t.material} ${t.target} by ${t.by}`,
    text: `Annex XII Part C phase ${t.phase}: ${t.material} ${t.target} no later than ${t.by}.`,
    part: "annex-xii-c",
  })),
];

const collectionRecycling: SectionDoc = {
  id: "collection-recycling",
  slug: "collection-recycling",
  title: "Collection and recycling",
  summary: `Article 59–60 collection targets (${COUNTS.article_59_60_collection_targets}) and Annex XII recycling efficiency (Part B, ${COUNTS.annex_XII_part_B_targets} targets) and material recovery (Part C, ${COUNTS.annex_XII_part_C_targets} targets).`,
  citations: ["Article 59", "Article 60", "Article 70", "Article 71", "Annex XII"],
  source: BATTERY_SOURCE,
  items: collectionItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Art. 59–60 collection targets", value: String(COUNTS.article_59_60_collection_targets) },
        { label: "Annex XII Part B", value: String(COUNTS.annex_XII_part_B_targets) },
        { label: "Annex XII Part C", value: String(COUNTS.annex_XII_part_C_targets) },
        { label: "Calculation", value: COLLECTION.calculation },
        { label: "Member State obligation", value: COLLECTION.member_state_obligation },
      ],
    },
    {
      type: "p",
      text: COLLECTION.other_categories,
    },
    {
      type: "h2",
      id: "collection-targets",
      text: "Collection targets (Articles 59 and 60)",
    },
    {
      type: "table",
      caption: `${COUNTS.article_59_60_collection_targets} collection-rate targets.`,
      columns: ["Provision", "Waste stream", "Target", "By"],
      rows: COLLECTION.targets.map((t) => [t.provision, t.waste_stream, t.target, t.by]),
    },
    {
      type: "h2",
      id: "article-59",
      text: "Article 59 — Collection of waste portable batteries",
    },
    {
      type: "excerpt",
      citation: "Article 59",
      text: COLLECTION.art_59_verbatim,
    },
    {
      type: "h2",
      id: "article-60",
      text: "Article 60 — Collection of waste LMT batteries",
    },
    {
      type: "excerpt",
      citation: "Article 60",
      text: COLLECTION.art_60_verbatim,
    },
    {
      type: "h2",
      id: "annex-xii-b",
      text: "Annex XII Part B — Recycling efficiency targets",
    },
    {
      type: "table",
      caption: `${COUNTS.annex_XII_part_B_targets} recycling efficiency targets.`,
      columns: ["Phase", "By", "Chemistry", "Target"],
      rows: ANNEX_XII.part_B.map((t) => [t.phase, t.by, t.chemistry, t.target]),
    },
    {
      type: "h2",
      id: "annex-xii-c",
      text: "Annex XII Part C — Material recovery targets",
    },
    {
      type: "table",
      caption: `${COUNTS.annex_XII_part_C_targets} material recovery targets.`,
      columns: ["Phase", "By", "Material", "Target"],
      rows: ANNEX_XII.part_C.map((t) => [t.phase, t.by, t.material, t.target]),
    },
    {
      type: "h2",
      id: "annex-xii-verbatim",
      text: "Annex XII — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Annex XII",
      text: ANNEX_XII.verbatim,
    },
    {
      type: "h2",
      id: "article-70",
      text: "Article 70 — Recycling efficiencies and material recovery",
    },
    {
      type: "excerpt",
      citation: "Article 70",
      text: ANNEX_XII.art_70_verbatim,
    },
    {
      type: "h2",
      id: "article-71",
      text: "Article 71 — Recycling efficiencies and material recovery — Commission empowerments",
    },
    {
      type: "excerpt",
      citation: "Article 71",
      text: ANNEX_XII.art_71_verbatim,
    },
    {
      type: "h2",
      id: "article-95",
      text: "Article 95 — Repeal and transitional provisions",
    },
    {
      type: "excerpt",
      citation: "Article 95",
      text: SOURCE.article_95_verbatim,
    },
  ],
};

const passportItems: CatalogItem[] = ANNEX_XIII_ITEMS.map((it) => ({
  id: it.letter ? `annex-xiii-${it.point}-${it.letter}` : `annex-xiii-${it.point}`,
  citation: it.letter
    ? `Annex XIII, point ${it.point}(${it.letter})`
    : `Annex XIII, point ${it.point}`,
  title: it.text,
  text: it.text,
  part: `point ${it.point}`,
}));

const batteryPassport: SectionDoc = {
  id: "battery-passport",
  slug: "battery-passport",
  title: "Digital Battery Passport",
  summary: `From 18 February 2027 each LMT battery, each industrial battery with a capacity greater than 2 kWh and each electric vehicle battery placed on the market or put into service shall have an electronic record ('battery passport') (Art. 77(1)). Annex XIII: ${COUNTS.annex_XIII_items} items in ${COUNTS.annex_XIII_points} points. Art. 77(10) added by M1 (32024R1781).`,
  citations: [
    "Article 77",
    "Article 78",
    "Annex XIII",
    "Article 13(6)",
    "Regulation (EU) 2024/1781, Article 78",
  ],
  source: BATTERY_SOURCE,
  items: passportItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Application", value: PASSPORT.application },
        { label: "Annex XIII items", value: String(COUNTS.annex_XIII_items) },
        { label: "Annex XIII points", value: String(COUNTS.annex_XIII_points) },
        { label: "QR link", value: PASSPORT.qr_link },
        { label: "M1 amendment", value: PASSPORT.amendment },
        {
          label: "CRA (thematic)",
          value: `${CRA_SLUG} — battery management system software, Art. 14(3); battery passport data security, Art. 78(g)–(h)`,
          href: CRA_MODULE_PATH,
        },
      ],
    },
    {
      type: "h2",
      id: "access-tiers",
      text: "Access tiers (Article 77(2) / Annex XIII)",
    },
    {
      type: "table",
      caption: "Three access tiers in Art. 77(2).",
      columns: ["Tier", "Art. 77(2)", "Annex XIII"],
      rows: PASSPORT.access_tiers.map((t) => [t.tier, t.art_77_2, t.annex_XIII]),
    },
    {
      type: "h2",
      id: "annex-xiii-items",
      text: "Annex XIII items",
    },
    {
      type: "table",
      caption: `${COUNTS.annex_XIII_items} battery passport information items.`,
      columns: ["Point", "Item", "Access", "Text"],
      rows: ANNEX_XIII_ITEMS.map((it) => [
        String(it.point),
        it.letter ? `(${it.letter})` : "—",
        it.access,
        it.text,
      ]),
    },
    {
      type: "h2",
      id: "article-77",
      text: "Article 77 — Battery passport",
    },
    {
      type: "excerpt",
      citation: "Article 77",
      text: PASSPORT.art_77_verbatim,
    },
    {
      type: "h2",
      id: "article-78",
      text: "Article 78 — Technical design and operation of the battery passport",
    },
    {
      type: "excerpt",
      citation: "Article 78",
      text: PASSPORT.art_78_verbatim,
    },
    {
      type: "h2",
      id: "annex-xiii-verbatim",
      text: "Annex XIII — verbatim (consolidated; C4 at point 1(q))",
    },
    {
      type: "excerpt",
      citation: "Annex XIII",
      text: PASSPORT.annex_XIII.verbatim,
    },
  ],
};

const conformityArticles: Array<{ id: string; number: string; title: string; verbatim: string }> = [
  { id: "art_17", number: "Article 17", title: CONFORMITY.articles.art_17.title, verbatim: CONFORMITY.articles.art_17.verbatim },
  { id: "art_18", number: "Article 18", title: CONFORMITY.articles.art_18.title, verbatim: CONFORMITY.articles.art_18.verbatim },
  { id: "art_19", number: "Article 19", title: CONFORMITY.articles.art_19.title, verbatim: CONFORMITY.articles.art_19.verbatim },
  { id: "art_20", number: "Article 20", title: CONFORMITY.articles.art_20.title, verbatim: CONFORMITY.articles.art_20.verbatim },
];

const conformityItems: CatalogItem[] = [
  ...conformityArticles.map((a) => ({
    id: a.id.replace(/_/g, "-"),
    citation: a.number,
    title: `${a.number} — ${a.title}`,
    text: a.verbatim,
    part: "conformity",
  })),
  ...CONFORMITY.annex_VIII.parts.map((p) => ({
    id: `annex-viii-${p.part.toLowerCase()}`,
    citation: `Annex VIII, Part ${p.part}`,
    title: p.module,
    text: `${p.module}. ${p.use}`,
    part: "annex-viii",
  })),
  ...CHAPTER_VI.articles.map((a) => ({
    id: a.article.toLowerCase().replace(/\s+/g, "-"),
    citation: a.article,
    title: `${a.article} — ${a.title}`,
    text: a.verbatim,
    part: "chapter-vi",
  })),
];

const conformityOperators: SectionDoc = {
  id: "conformity-operators",
  slug: "conformity-operators",
  title: "Conformity assessment and economic operators",
  summary:
    "Articles 17–20 (conformity assessment procedures, EU declaration of conformity, CE marking) and Annex VIII modules. Chapter VI obligations of economic operators apply from 18 August 2024 (Art. 96(2)(b)), except Art. 17(2).",
  citations: [
    "Article 17",
    "Article 18",
    "Article 19",
    "Article 20",
    "Annex VIII",
    "Chapter VI",
    "Article 96(2)(b)",
  ],
  source: BATTERY_SOURCE,
  items: conformityItems,
  itemsLayout: "table",
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Art. 17 and Chapter VI application", value: CONFORMITY.application },
        { label: "Chapter VI", value: CHAPTER_VI.chapter },
        { label: "Chapter VI application", value: CHAPTER_VI.application },
        { label: "Annex IX", value: CONFORMITY.annex_IX_title },
      ],
    },
    {
      type: "h2",
      id: "annex-viii-parts",
      text: "Annex VIII — conformity assessment modules",
    },
    {
      type: "table",
      caption: CONFORMITY.annex_VIII.title,
      columns: ["Part", "Module", "Use"],
      rows: CONFORMITY.annex_VIII.parts.map((p) => [p.part, p.module, p.use]),
    },
    ...conformityArticles.flatMap((a) => [
      {
        type: "h2" as const,
        id: a.id.replace(/_/g, "-"),
        text: `${a.number} — ${a.title}`,
      },
      {
        type: "excerpt" as const,
        citation: a.number,
        text: a.verbatim,
      },
    ]),
    {
      type: "h2",
      id: "annex-viii-verbatim",
      text: "Annex VIII — verbatim (consolidated)",
    },
    {
      type: "excerpt",
      citation: "Annex VIII",
      text: CONFORMITY.annex_VIII.verbatim,
    },
    {
      type: "h2",
      id: "chapter-vi",
      text: "Chapter VI — Obligations of economic operators",
    },
    {
      type: "p",
      text: `${CHAPTER_VI.chapter} ${CHAPTER_VI.application}`,
    },
    ...CHAPTER_VI.articles.flatMap((a) => [
      {
        type: "h3" as const,
        id: a.article.toLowerCase().replace(/\s+/g, "-"),
        text: `${a.article} — ${a.title}`,
      },
      {
        type: "excerpt" as const,
        citation: a.article,
        text: a.verbatim,
      },
    ]),
  ],
};

export const batteryModule: ModuleDoc = {
  id: BATTERY_ID,
  slug: BATTERY_SLUG,
  title: "EU Battery Regulation (Regulation (EU) 2023/1542)",
  shortTitle: "Battery Regulation 2023/1542",
  status: "live",
  version: `2026-11-11 (consolidated ${BATTERY_CONSOLIDATION_ID}, M1–M4; unconsolidated 32026R2810, 32026R2835)`,
  officialCitation: META.title,
  officialSource: BATTERY_BASE_SOURCE,
  effectiveDate: "2024-02-18",
  lastVerified: SOURCE.verification_date,
  publishedDate: META.publication_date,
  summary: `Live dataset of Regulation (EU) 2023/1542 as consolidated in ${BATTERY_CONSOLIDATION_ID} (M1–M4, including due diligence deferral 32025R1561 to 18 August 2027, revised Annex I 32026R1738 with hexavalent chromium, and 32026R1770 on Article 11(2)). Unconsolidated amending acts 32026R2810 and 32026R2835 (OJ 29 December 2026) are not in this pin. Publishes all ${COUNTS.timeline_entries} application dates, all ${COUNTS.article_3_1_definitions} Article 3(1) definitions and ${COUNTS.article_3_2_cross_referenced_groups} Article 3(2) groups, Annex I (${COUNTS.annex_I_substance_entries} substances), Article 8, Articles 59–60 and Annex XII, the Digital Battery Passport (Annex XIII, ${COUNTS.annex_XIII_items} items), and Articles 17–20 / Chapter VI.`,
  sections: [
    overview,
    timeline,
    scopeCategories,
    definitions,
    substancesRecycledContent,
    collectionRecycling,
    batteryPassport,
    conformityOperators,
  ],
};
