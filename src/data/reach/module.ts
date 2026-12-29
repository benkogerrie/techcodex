import type { CatalogItem, ModuleDoc, SectionDoc } from "../../lib/types";
import {
  allOel,
  allSvhc,
  formatLimits,
  MANIFEST,
} from "./lookup";
import {
  CAD_CELEX_CONSOLIDATED,
  CAD_EURLEX,
  CAD_SOURCE,
  CMRD_AMENDMENT_2026,
  CMRD_CELEX_CONSOLIDATED,
  CMRD_EURLEX,
  CMRD_SOURCE,
  DIR_2026_2450_EURLEX,
  REG_2026_2773,
  REG_2026_2773_EURLEX,
  ECHA_CANDIDATE_LIST,
  IOELV_SOURCES,
  REACH_CELEX_CONSOLIDATED,
  REACH_EURLEX,
  REACH_BASE_SOURCE,
  REACH_ID,
  REACH_SLUG,
  REACH_SOURCE,
  SVHC_PROVENANCE,
} from "./meta";

const PROVENANCE = SVHC_PROVENANCE.note;
const svhc = allSvhc();
const oel = allOel();
const oelByList = MANIFEST.counts.oelByList;

const overview: SectionDoc = {
  id: "overview",
  slug: "overview",
  title: "Overview & legal basis",
  summary:
    "REACH Candidate List of substances of very high concern (Art. 57 / Art. 59) and EU occupational exposure limits from CAD, CMRD, the six IOELV directives, and Directive (EU) 2026/2450.",
  citations: [
    "Regulation (EC) No 1907/2006 Art. 57 and Art. 59 (CELEX 02006R1907-20260622)",
    "Council Directive 98/24/EC (CAD) 01998L0024-20240408",
    "Directive 2004/37/EC (CMRD) 02004L0037-20240408 as amended by Directive (EU) 2026/2450 (32026L2450)",
    "IOELV: 01991L0322-20180821, 02000L0039-20210520, 32006L0015, 02009L0161-20180821, 32017L0164, 02019L1831-20191031",
    "Regulation (EU) 2026/2773 (CELEX 32026R2773) — unconsolidated REACH amendment",
  ],
  source: REACH_SOURCE,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "REACH consolidation", value: REACH_CELEX_CONSOLIDATED, href: REACH_EURLEX },
        { label: "CAD consolidation", value: CAD_CELEX_CONSOLIDATED, href: CAD_EURLEX },
        { label: "CMRD consolidation", value: CMRD_CELEX_CONSOLIDATED, href: CMRD_EURLEX },
        { label: "CMRD amendment (unconsolidated)", value: CMRD_AMENDMENT_2026, href: DIR_2026_2450_EURLEX },
        { label: "ECHA Regulation (unconsolidated REACH amendment)", value: REG_2026_2773, href: REG_2026_2773_EURLEX },
        { label: "SVHC entries", value: String(svhc.length) },
        { label: "Latest SVHC inclusion", value: `${SVHC_PROVENANCE.latestInclusionDate} (${SVHC_PROVENANCE.latestDecision})` },
        { label: "EU OEL annex rows", value: String(oel.length) },
        { label: "Last verified", value: MANIFEST.lastVerified },
      ],
    },
    {
      type: "note",
      title: "Provenance",
      text: PROVENANCE,
    },
    {
      type: "note",
      title: "32026R2773 — not in pinned consolidation 02006R1907-20260622",
      text: "Regulation (EU) 2026/2773 of 16 December 2026, OJ L, 2026/2773, 29.12.2026, entry into force 18 January 2027. Article 53 (REACH amendments) applies from 19 January 2028. Art. 53 deletes REACH Art. 75(2), 76, 77(1), 77(3)(b) and (c), 78 to 90, 92 to 110, and 118(1), (3) and (4). This act does not amend the Candidate List / Art. 59, Annex XIV or Annex XVII. Other published acts do amend Annex XVII and are not in the pinned consolidation either: 32026R2501, 32026R2530, 32026R2593 and 32026R2754. This act amends no OEL value or OEL annex. CAD 31998L0024, CMRD 32004L0037 and the IOELV directives have no amending act published on or after 2026-12-27 from this act. EN XHTML SHA-256 9d886bc578a6fda74b81cf03a7b816f8fd9edeae2699ade9f87c5fb781fd1ee1.",
    },
    {
      type: "h2",
      id: "reach-art-57-59",
      text: "REACH Articles 57 and 59",
    },
    {
      type: "p",
      text: "Article 57 of Regulation (EC) No 1907/2006 lists the hazard criteria for substances to be included in Annex XIV (authorisation): (a) carcinogenicity 1A/1B, (b) germ cell mutagenicity 1A/1B, (c) reproductive toxicity 1A/1B, (d) PBT, (e) vPvB, and (f) equivalent level of concern identified case by case. Article 59 is the identification procedure and establishes the candidate list for eventual inclusion in Annex XIV. Article 59(10) requires ECHA to publish and update that list on its website after each inclusion decision. The Candidate List is not an annex of REACH.",
    },
    {
      type: "h2",
      id: "oel-legal-basis",
      text: "EU occupational exposure limits",
    },
    {
      type: "p",
      text: "Binding occupational exposure limit values and biological limit values are set in CAD 98/24/EC (Annex I) and CMRD 2004/37/EC (Annex III / Annex IIIa). Indicative occupational exposure limit values (IOELVs) are adopted in separate Commission directives based on CAD. Directive (EU) 2026/2450 (CELEX 32026L2450) amends CMRD Annex III and Annex IIIa (cobalt, isoprene, 1,4-dioxane, PAH mixtures, mercury row title, 1,4-dioxane BLV) and is in force but not yet reflected in consolidation 02004L0037-20240408. This module applies 32026L2450 on top of that consolidation.",
    },
    {
      type: "table",
      caption: "Official EUR-Lex texts used for OEL annex rows (counts are annex substance/agent rows, not unique substances across lists).",
      columns: ["Instrument", "CELEX", "Annex rows"],
      rows: [
        ["CAD Annex I binding OELs", CAD_CELEX_CONSOLIDATED, String(oelByList["01998L0024-20240408"])],
        ["91/322/EEC remaining indicative values", "01991L0322-20180821", String(oelByList["01991L0322-20180821"])],
        ["1st IOELV list (2000/39/EC)", "02000L0039-20210520", String(oelByList["02000L0039-20210520"])],
        ["2nd IOELV list (2006/15/EC)", "32006L0015", String(oelByList["32006L0015"])],
        ["3rd IOELV list (2009/161/EU)", "02009L0161-20180821", String(oelByList["02009L0161-20180821"])],
        ["4th IOELV list ((EU) 2017/164)", "32017L0164", String(oelByList["32017L0164"])],
        ["5th IOELV list ((EU) 2019/1831)", "02019L1831-20191031", String(oelByList["02019L1831-20191031"])],
        ["CMRD Annex III (02004L0037-20240408)", CMRD_CELEX_CONSOLIDATED, String(oelByList["02004L0037-20240408"])],
        ["CMRD Annex III after 32026L2450 (3 added, 2 replaced)", CMRD_AMENDMENT_2026, String(oelByList.cmrdAfter2450)],
      ],
    },
    {
      type: "p",
      text: "IOELV rows that were later moved to CMRD Annex III as binding values are published in both source annexes. This dataset does not assert which indicative rows are superseded; reconcile against the consolidated legal texts.",
    },
    {
      type: "h2",
      id: "lookup",
      text: "Machine lookup",
    },
    {
      type: "p",
      text: "Agents should call the MCP tool lookup_substance with a substance name, CAS number or EC number. search_codex and get_section also cover this module. HTML, Markdown and JSON are published for every section.",
    },
  ],
};

const svhcItems: CatalogItem[] = svhc.map((r) => ({
  id: r.id,
  citation: `REACH Candidate List · ${r.inclusionDate}${r.decision ? ` · ${r.decision}` : ""}`,
  title: r.casNumber ? `${r.name} (CAS ${r.casNumber})` : r.name,
  text: [
    r.name,
    r.ecNumber ? `EC ${r.ecNumber}` : "",
    r.casNumber ? `CAS ${r.casNumber}` : "",
    r.inclusionDate,
    r.decision ?? "",
    ...(r.reasons ?? []).map((x) => {
      const item = r.verification.additionalGrounds?.find(g => g.label === x.label);
      return item ? x.label + " (list update " + item.listUpdate + ")" : x.label;
    }),
    ...(r.verification.warnings ?? []),
    ...(r.members ?? []).flatMap((m) => [m.name, m.casNumber ?? "", m.ecNumber ?? ""]),
  ]
    .filter(Boolean)
    .join(". "),
  part: r.inclusionDate,
}));

const svhcSection: SectionDoc = {
  id: "svhc-candidate-list",
  slug: "svhc-candidate-list",
  title: "REACH SVHC Candidate List",
  summary: `All ${svhc.length} Candidate List entries from the official ECHA snapshot of ${SVHC_PROVENANCE.snapshotDate}. Latest inclusion ${SVHC_PROVENANCE.latestInclusionDate} (${SVHC_PROVENANCE.latestDecision}).`,
  citations: [
    "REACH Art. 57 and Art. 59(1), Art. 59(10) — CELEX 02006R1907-20260622",
    "ECHA Candidate List of substances of very high concern for Authorisation",
    SVHC_PROVENANCE.note,
  ],
  source: REACH_SOURCE,
  itemsLayout: "table",
  items: svhcItems,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Entries", value: String(svhc.length) },
        { label: "Latest inclusion", value: SVHC_PROVENANCE.latestInclusionDate },
        { label: "Latest decision", value: SVHC_PROVENANCE.latestDecision },
        { label: "Snapshot", value: SVHC_PROVENANCE.snapshotDate },
        { label: "ECHA page", value: ECHA_CANDIDATE_LIST, href: ECHA_CANDIDATE_LIST },
        { label: "Expected update in original snapshot", value: SVHC_PROVENANCE.nextExpectedUpdate + " (estimate only)" },
        { label: "Publication comparison", value: "Sources and scope", href: "https://techcodex.org/freshness#svhc" },
      ],
    },
    {
      type: "note",
      title: "Provenance",
      text: PROVENANCE,
    },
    {
      type: "p",
      text: "Each record stores the substance name, EC number, CAS number, ISO inclusion date, Art. 57 reason(s), and the ECHA decision reference where the snapshot provided one. Group entries may have “-” for EC/CAS and list member substances. The direct ECHA table could not be compared. The 2026-05-09 snapshot includes dated corrections. See the publication comparison for its scope and limits.",
    },
  ],
};

const oelItems: CatalogItem[] = oel.map((r) => ({
  id: r.id,
  citation: `${r.legalBasis.listLabel} · ${r.legalBasis.consolidatedCelex ?? r.legalBasis.directiveCelex}`,
  title: r.casNumber ? `${r.name} (CAS ${r.casNumber})` : r.name,
  text: [
    r.name,
    r.ecNumber ? `EC ${r.ecNumber}` : "",
    r.casNumber ? `CAS ${r.casNumber}` : "",
    r.kind,
    `8h TWA ${formatLimits(r.twa8h)}`,
    `STEL ${formatLimits(r.stel)}`,
    ...(r.notations ?? []),
    ...(r.transitional ?? []).map((t) => t.text),
    ...(r.biologicalLimit ?? []).map((b) => b.text),
    r.legalBasis.directiveCelex,
    r.legalBasis.consolidatedCelex ?? "",
    ...(r.legalBasis.amendingCelexApplied ?? []),
  ]
    .filter(Boolean)
    .join(". "),
  part: r.kind,
}));

const oelSection: SectionDoc = {
  id: "occupational-exposure-limits",
  slug: "occupational-exposure-limits",
  title: "EU Occupational Exposure Limits",
  summary: `${oel.length} annex rows: CAD Annex I (${oelByList["01998L0024-20240408"]}), CMRD Annex III after Directive (EU) 2026/2450 (${oelByList.cmrdAfter2450}), and the six IOELV lists (${oelByList["01991L0322-20180821"] + oelByList["02000L0039-20210520"] + oelByList["32006L0015"] + oelByList["02009L0161-20180821"] + oelByList["32017L0164"] + oelByList["02019L1831-20191031"]}). Values are taken from the EUR-Lex annex tables.`,
  citations: [
    CAD_CELEX_CONSOLIDATED,
    CMRD_CELEX_CONSOLIDATED,
    CMRD_AMENDMENT_2026,
    ...Object.values(IOELV_SOURCES).map((s) => s.celex),
  ],
  source: CMRD_SOURCE,
  itemsLayout: "table",
  items: oelItems,
  blocks: [
    {
      type: "meta",
      fields: [
        { label: "Annex rows (all lists)", value: String(oel.length) },
        { label: "Binding (CAD + CMRD after 2026/2450)", value: String(oel.filter((r) => r.kind === "binding").length) },
        { label: "Indicative (IOELV)", value: String(oel.filter((r) => r.kind === "indicative").length) },
        { label: "CAD Annex I", value: CAD_CELEX_CONSOLIDATED, href: CAD_EURLEX },
        { label: "CMRD Annex III + 32026L2450", value: `${CMRD_CELEX_CONSOLIDATED} + ${CMRD_AMENDMENT_2026}`, href: DIR_2026_2450_EURLEX },
        { label: "Last verified", value: MANIFEST.lastVerified },
      ],
    },
    {
      type: "note",
      title: "Provenance",
      text: `${MANIFEST.provenance.oel} ${PROVENANCE}`,
    },
    {
      type: "p",
      text: "Each record preserves the CELEX / consolidation ID, CAS/EC numbers as printed, 8-hour TWA and STEL in mg/m³ (CAD Annex I: µg/m³) and ppm, fibre values in f/ml, skin and sensitisation notations, transitional dates, and biological limit values from CMRD Annex IIIa (lead; 1,4-dioxane added by 32026L2450). Directive (EU) 2026/2450 replaces the PAH mixtures row (0.00007 mg/m³ as benzo[a]pyrene) and the mercury row title, and adds cobalt and inorganic cobalt compounds, isoprene, and 1,4-dioxane.",
    },
    {
      type: "table",
      caption: "IOELV directives (indicative values under CAD Art. 3).",
      columns: ["List", "CELEX", "Rows"],
      rows: Object.values(IOELV_SOURCES).map((s) => [
        s.label,
        s.celex,
        String(oelByList[s.celex] ?? "—"),
      ]),
    },
    {
      type: "p",
      text: CAD_SOURCE.name + " is the source for the single binding CAD Annex I row (diisocyanates, measured as NCO). " + CMRD_SOURCE.name + ".",
    },
  ],
};

export const reachModule: ModuleDoc = {
  id: REACH_ID,
  slug: REACH_SLUG,
  title: "EU REACH SVHC & Occupational Exposure Limits (OEL)",
  shortTitle: "REACH SVHC / EU OEL",
  status: "live",
  version: `Candidate List snapshot ${SVHC_PROVENANCE.snapshotDate} · ${svhc.length} SVHC · CAD/CMRD/IOELV + ${CMRD_AMENDMENT_2026}`,
  officialCitation:
    "Regulation (EC) No 1907/2006 of the European Parliament and of the Council (REACH), Articles 57 and 59; Council Directive 98/24/EC (CAD); Directive 2004/37/EC (CMRD) as amended by Directive (EU) 2026/2450; Commission Directives 91/322/EEC, 2000/39/EC, 2006/15/EC, 2009/161/EU, (EU) 2017/164 and (EU) 2019/1831 (IOELV lists).",
  officialSource: REACH_BASE_SOURCE,
  effectiveDate: SVHC_PROVENANCE.latestInclusionDate,
  lastVerified: MANIFEST.lastVerified,
  publishedDate: SVHC_PROVENANCE.snapshotDate,
  summary: `Dataset of ${svhc.length} REACH Candidate List SVHC entries (snapshot ${SVHC_PROVENANCE.snapshotDate}, latest inclusion ${SVHC_PROVENANCE.latestInclusionDate}, ${SVHC_PROVENANCE.latestDecision}) and ${oel.length} EU occupational exposure limit annex rows from CAD, CMRD, six IOELV directives, and Directive (EU) 2026/2450. ${PROVENANCE}`,
  sections: [overview, svhcSection, oelSection],
};
