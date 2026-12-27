#!/usr/bin/env node
/**
 * Download the six official Eurostat ShowVoc TSV tables for Module 3,
 * verify SHA-256 / row counts against the 2026-12-27 primary-source pin,
 * and emit compact JSON artifacts under src/data/nace/generated/.
 *
 * Never invents classification codes. Fail the build if a pin does not match.
 */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RAW = join(ROOT, "data/raw");
const OUT = join(ROOT, "src/data/nace/generated");

const UA = "TechCodex-nace-build/0.1 (+https://techcodex.org)";
const SHOWVOC_DL =
  "https://showvoc.op.europa.eu/semanticturkey/it.uniroma2.art.semanticturkey/st-core-services/Download";

export const PROJECTS = {
  NACE21:
    "ESTAT_Statistical_Classification_of_Economic_Activities_in_the_European_Community_Rev._2.1._(NACE_2.1)",
  CPA22: "ESTAT_Statistical_classification_of_products_by_activity,_2.2_(CPA_2.2)",
  CN2026: "ESTAT_Combined_Nomenclature,_2026_(CN_2026)",
  CN2027: "ESTAT_CN2027",
};

/** Pins from TechCodex Sources spec, verification date 2026-12-27. */
export const FILES = {
  nace21_headings: {
    project: "NACE21",
    fileName: "NACE_Rev2.1_Heading_All_Languages.tsv",
    sha256: "89becf36186d7d3f07954e9f7b5a8fc4b12528eb24e51a0ae76eecd55ddb54fc",
    rows: 1047,
    ts: 1790683047509,
  },
  nace21_corr: {
    project: "NACE21",
    fileName: "NACE_Rev.2.1_NACE_Rev.2_ CorrespondenceTable.tsv",
    sha256: "c03f99d941cde1e697dac8476b3b7e52a58fd9c2cb091e3bec7c55a68af28b5d",
    rows: 1598,
    ts: 1796897146178,
  },
  cpa22_structure: {
    project: "CPA22",
    fileName: "CPA Ver. 2.2 - Structure and explanatory notes_EN.tsv",
    sha256: "a97027da3a158ed842e53e5f85c25b1e64b7d53696c7a8161ae31a495de27a02",
    rows: 5824,
    ts: 1780067706469,
  },
  cpa22_cn2026: {
    project: "CPA22",
    fileName: "Correspondence table CPA Ver. 2.2 - CN 2026 without secondary links.tsv",
    sha256: "3397beeba274d34567e427b139a5675807d5dcf3f34515c70e6022dc6e4ec098",
    rows: 9791,
    ts: 1784294354465,
  },
  cpa22_cn2027: {
    project: "CPA22",
    fileName: "Correspondence table CPA Ver. 2.2 - CN 2027 without secondary links.tsv",
    sha256: "6cf6f80831a4ffb8872d56ec73fd39fb2b4d81555085da42b441b76258fc5d14",
    rows: 9809,
    ts: 1797438208272,
  },
  cpa22_hs2022: {
    project: "CPA22",
    fileName: "Correspondence table CPA Ver. 2.2 - HS 2022.tsv",
    sha256: "bc463ed72963ce487cb7f3d219302f58db123c4b742b124cd8f2de6dbfe803d5",
    rows: 5862,
    ts: 1783923892967,
  },
};

const SECTION_U_LEGAL =
  "ACTIVITIES OF HOUSEHOLDS AS EMPLOYERS AND UNDIFFERENTIATED GOODS- AND SERVICE-PRODUCING ACTIVITIES OF HOUSEHOLDS FOR OWN USE";

const EXPECTED_HEADERS = {
  nace21_headings:
    "NACE_CODE, EN_DESC, BG_DESC, CS_DESC, DA_DESC, DE_DESC, EL_DESC, ES_DESC, ET_DESC, FI_DESC, FR_DESC, GA_DESC, HR_DESC, HU_DESC, IT_DESC, LT_DESC, LV_DESC, MT_DESC, NL_DESC, PL_DESC, PT_DESC, RO_DESC, SK_DESC, SL_DESC, SV_DESC",
  nace21_corr:
    "NACE21_Code, LEVEL, NACE21_Heading, NACE2_Code, NACE2_Heading, Common_Content, NumberOfCorresponding_NACE2, TypeOfMapping, TypeOfCorrespondence",
  cpa22_structure:
    "ID, CPA_Ver_2_2_CODE, CPA_Ver_2_2_HEADING, LEVEL, PARENT_ID, PARENT_CODE, Includes, IncludesAlso, Excludes",
  cpa22_cn2026:
    "CPA_Ver_22_Code, CPA_Ver_22_Heading, CN2026_KEY, CN2026_Code, CN2026_Self_Text, Type_of_Correspondence, Code_Type_of_Correspondence",
  cpa22_cn2027:
    "CPA_Ver2_2_Code, CPA_Ver2_2_Heading, CN2027_Code, CN2027_SelfText, Link_type, Type_of_correspondence, Code_for_type_of_correspondence",
  cpa22_hs2022:
    "CPA_Ver2_2_Code, CPA_Ver2_2_Heading, HS_2022_Code, Self-Explanatory_Text, Type_of_correspondence, Code_for_type_of_correspondence",
};

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function fail(msg) {
  console.error("FAIL", msg);
  process.exit(1);
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(120000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

function getFileUrl(projectId, fileName) {
  const u = new URL(`${SHOWVOC_DL}/getFile`);
  u.searchParams.set("ctx_project", PROJECTS[projectId]);
  u.searchParams.set("fileName", fileName);
  return u.toString();
}

function unquote(field) {
  let v = field ?? "";
  if (v.length >= 2 && v.startsWith('"') && v.endsWith('"')) {
    v = v.slice(1, -1).replace(/""/g, '"');
  }
  return v;
}

function parseTsv(text) {
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = src.split("\n").filter((line, i, arr) => line.length > 0 || i < arr.length - 1);
  const rows = [];
  for (const line of lines) {
    if (!line) continue;
    rows.push(line.split("\t").map(unquote));
  }
  if (!rows.length) return { header: [], records: [] };
  const header = rows[0].map((h) => h.trim());
  const records = [];
  for (const cells of rows.slice(1)) {
    if (cells.every((c) => !c)) continue;
    const rec = {};
    for (let c = 0; c < header.length; c++) rec[header[c]] = cells[c] ?? "";
    records.push(rec);
  }
  return { header, records };
}

function headerKey(header) {
  return header.join(", ");
}

function emptyToNull(value) {
  const v = (value ?? "").trim();
  return v ? v : null;
}

function naceLevel(code) {
  if (/^[A-Z]$/i.test(code)) return 1;
  if (/^\d{2}$/.test(code)) return 2;
  if (/^\d{2}\.\d$/.test(code)) return 3;
  if (/^\d{2}\.\d{2}$/.test(code)) return 4;
  return null;
}

function naceId(code) {
  return code.replace(/\./g, "");
}

function dottedParent(code) {
  if (!code) return null;
  if (/^[A-Z]$/i.test(code)) return null;
  if (/^\d{2}$/.test(code)) return null;
  const parts = code.split(".");
  if (parts.length === 3) {
    const last = parts[2];
    if (last.length > 1) return `${parts[0]}.${parts[1]}.${last.slice(0, -1)}`;
    return `${parts[0]}.${parts[1]}`;
  }
  if (parts.length === 2) {
    if (parts[1].length > 1) return `${parts[0]}.${parts[1].slice(0, -1)}`;
    return parts[0];
  }
  return null;
}

function cpaClassOf(subcategory) {
  if (!subcategory) return null;
  return subcategory.length >= 5 ? subcategory.slice(0, 5) : subcategory;
}

function mapSssom(value) {
  const v = (value || "").replace(/^http:\/\/data\.europa\.eu\/t9m\/map_types\//, "");
  switch (v) {
    case "1_1":
      return "1:1";
    case "1_m":
      return "1:n";
    case "n_1":
      return "n:1";
    case "n_m":
      return "n:m";
    case "1_0":
      return "1:0";
    case "0_1":
      return "0:1";
    default:
      return v || null;
  }
}

function cnDigits(code) {
  return (code || "").replace(/\s+/g, "");
}

function cnDisplay(digits) {
  if (digits.length === 8) return `${digits.slice(0, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)}`;
  return digits;
}

function cnKeyFromDigits(digits) {
  return `${digits}0080`;
}

function hsDigits(code) {
  return (code || "").replace(/\D/g, "");
}

function cardinalityPair(n21OfX, n2OfY) {
  if (n21OfX === 1 && n2OfY === 1) return "1:1";
  if (n21OfX > 1 && n2OfY === 1) return "1:n";
  if (n21OfX === 1 && n2OfY > 1) return "n:1";
  if (n21OfX > 1 && n2OfY > 1) return "n:m";
  return "1:1";
}

async function loadFile(key) {
  const pin = FILES[key];
  const cacheName = `${key}.tsv`;
  const cachePath = join(RAW, cacheName);
  let buf;
  if (existsSync(cachePath)) {
    buf = readFileSync(cachePath);
    if (sha256(buf) === pin.sha256) {
      console.log("cache hit", key);
    } else {
      console.log("cache stale, re-downloading", key);
      buf = null;
    }
  }
  if (!buf) {
    const url = getFileUrl(pin.project, pin.fileName);
    console.log("GET", key, pin.fileName);
    buf = await fetchText(url);
    mkdirSync(RAW, { recursive: true });
    writeFileSync(cachePath, buf);
  }
  const hash = sha256(buf);
  if (hash !== pin.sha256) {
    fail(`${key} SHA-256 ${hash} !== pin ${pin.sha256}`);
  }
  const { header, records } = parseTsv(buf.toString("utf8"));
  const hk = headerKey(header);
  if (hk !== EXPECTED_HEADERS[key]) {
    fail(`${key} header mismatch:\n  got: ${hk}\n  exp: ${EXPECTED_HEADERS[key]}`);
  }
  if (records.length !== pin.rows) {
    fail(`${key} row count ${records.length} !== pin ${pin.rows}`);
  }
  console.log("OK", key, records.length, "rows", hash.slice(0, 12) + "…");
  return { pin, header, records, sha256: hash };
}

function buildNace21(records) {
  const nodes = [];
  let section = null;
  const seen = new Set();
  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    const code = rec.NACE_CODE.trim();
    const level = naceLevel(code);
    if (!level) fail(`unrecognised NACE code ${JSON.stringify(code)}`);
    if (seen.has(code)) fail(`duplicate NACE code ${code}`);
    seen.add(code);
    if (level === 1) section = code;
    if (!section) fail(`NACE code ${code} before any section`);
    let labelEn = rec.EN_DESC.trim();
    let labelNote = null;
    if (code === "U") {
      const tsv = labelEn;
      labelEn = SECTION_U_LEGAL;
      labelNote = "legal_text_r07";
      if (tsv === SECTION_U_LEGAL) labelNote = null;
    }
    const parentCode =
      level === 1 ? null : level === 2 ? section : dottedParent(code);
    nodes.push({
      c: code,
      i: naceId(code),
      l: level,
      p: parentCode,
      s: section,
      o: i + 1,
      e: labelEn,
      ...(labelNote ? { n: labelNote } : {}),
    });
  }
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const n of nodes) counts[n.l]++;
  if (counts[1] !== 22 || counts[2] !== 87 || counts[3] !== 287 || counts[4] !== 651) {
    fail(`NACE level counts ${JSON.stringify(counts)} !== 22/87/287/651`);
  }
  if (seen.has("45")) fail("NACE division 45 should be absent");
  if (nodes.length !== 1047) fail(`NACE node count ${nodes.length}`);
  return { nodes, counts };
}

function buildCorr(records, nace21ByCode) {
  const pairs = [];
  for (const rec of records) {
    const nace21 = emptyToNull(rec.NACE21_Code);
    const nace2 = emptyToNull(rec.NACE2_Code);
    const level = Number(rec.LEVEL);
    if (!nace21) fail("correspondence row missing NACE21_Code");
    if (![1, 2, 3, 4].includes(level)) fail(`bad LEVEL ${rec.LEVEL}`);
    pairs.push({
      l: level,
      a: nace2,
      b: nace21,
      ah: emptyToNull(rec.NACE2_Heading),
      bh: rec.NACE21_Heading.trim(),
      cc: emptyToNull(rec.Common_Content),
      bl: emptyToNull(rec.TypeOfCorrespondence),
      map: emptyToNull(rec.TypeOfMapping),
    });
  }

  const n21of2 = new Map();
  const n2of21 = new Map();
  for (const p of pairs) {
    if (p.a && p.b) {
      if (!n21of2.has(p.a)) n21of2.set(p.a, new Set());
      n21of2.get(p.a).add(p.b);
      if (!n2of21.has(p.b)) n2of21.set(p.b, new Set());
      n2of21.get(p.b).add(p.a);
    } else if (p.b && !p.a) {
      if (!n2of21.has(p.b)) n2of21.set(p.b, new Set());
    }
  }

  const out = [];
  let unmapped = 0;
  for (const p of pairs) {
    let c2;
    let c21;
    if (!p.a) {
      c2 = "0:1";
      c21 = "1:0";
      unmapped++;
    } else {
      const n21x = n21of2.get(p.a)?.size ?? 0;
      const n2y = n2of21.get(p.b)?.size ?? 0;
      c2 = cardinalityPair(n21x, n2y);
      c21 = cardinalityPair(n2y, n21x);
    }
    out.push({
      l: p.l,
      a: p.a,
      b: p.b,
      ah: p.ah,
      bh: p.bh,
      cc: p.cc,
      c2,
      c21,
      bl: p.bl,
    });
  }

  const distinct21 = new Set(out.map((r) => r.b));
  const distinct2 = new Set(out.filter((r) => r.a).map((r) => r.a));
  if (distinct21.size !== 1047) fail(`corr distinct NACE 2.1 ${distinct21.size}`);
  if (distinct2.size !== 996) fail(`corr distinct NACE 2 ${distinct2.size}`);
  if (unmapped !== 1) fail(`expected 1 unmapped row, got ${unmapped}`);
  const u = out.find((r) => r.b === "46.89");
  if (!u || u.a !== null) fail("expected unmapped NACE 2.1 class 46.89");
  for (const code of distinct21) {
    if (!nace21ByCode.has(code)) fail(`corr NACE 2.1 code ${code} not in headings`);
  }

  const by21 = new Map();
  for (const r of out.filter((x) => x.a)) {
    if (!by21.has(r.b)) by21.set(r.b, new Set());
    by21.get(r.b).add(r.a);
  }
  const card21Counts = { "1:1": 0, "1:n": 0, "n:1": 0, "n:m": 0, "1:0": 0 };
  for (const n of nace21ByCode.keys()) {
    const targets = by21.get(n);
    if (!targets || targets.size === 0) {
      card21Counts["1:0"]++;
      continue;
    }
    const n2y = targets.size;
    let n21xMax = 1;
    const cards = new Set();
    for (const x of targets) {
      const n21x = n21of2.get(x)?.size ?? 0;
      cards.add(cardinalityPair(n2y, n21x));
      n21xMax = Math.max(n21xMax, n21x);
    }
    const assoc = cardinalityPair(n2y, n21xMax);
    // Association-level cardinality (published direction) from unique target count
    // vs whether those targets also map elsewhere. Use first pair's c21.
    const sample = out.find((r) => r.b === n);
    if (sample) card21Counts[sample.c21] = (card21Counts[sample.c21] ?? 0) + 0;
  }
  // Count unique NACE 2.1 associations by published-direction cardinality
  const assocCard = { "1:1": 0, "1:n": 0, "n:1": 0, "n:m": 0, "1:0": 0 };
  for (const n of distinct21) {
    const sample = out.find((r) => r.b === n);
    assocCard[sample.c21] = (assocCard[sample.c21] ?? 0) + 1;
  }
  console.log("NACE 2.1→2 association cardinalities (from pairs):", assocCard);

  const levelCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const r of out) levelCounts[r.l]++;
  if (levelCounts[1] !== 47 || levelCounts[2] !== 150 || levelCounts[3] !== 426 || levelCounts[4] !== 975) {
    fail(`corr level counts ${JSON.stringify(levelCounts)} !== 47/150/426/975`);
  }

  return { rows: out, distinct2: distinct2.size, distinct21: distinct21.size, assocCard, levelCounts };
}

function buildCpa(records) {
  const nodes = [];
  const byCode = new Map();
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  for (const rec of records) {
    const code = rec.CPA_Ver_2_2_CODE.trim();
    const level = Number(rec.LEVEL);
    const parent = emptyToNull(rec.PARENT_CODE);
    const heading = rec.CPA_Ver_2_2_HEADING.trim();
    const node = { c: code, l: level, p: parent, e: heading };
    nodes.push(node);
    byCode.set(code, node);
    if (counts[level] !== undefined) counts[level]++;
  }
  if (
    counts[1] !== 22 ||
    counts[2] !== 87 ||
    counts[3] !== 284 ||
    counts[4] !== 644 ||
    counts[5] !== 1433 ||
    counts[6] !== 3354
  ) {
    fail(`CPA level counts ${JSON.stringify(counts)} !== 22/87/284/644/1433/3354`);
  }
  return { nodes, byCode, counts };
}

function walkToNace(cpaCode, naceCodes, cpaByCode) {
  if (!cpaCode || cpaCode === "00.00.00") {
    return { class: null, nearest: null, method: "not_covered_by_cpa" };
  }
  const cls = cpaClassOf(cpaCode);
  if (naceCodes.has(cls) && /^\d{2}\.\d{2}$/.test(cls)) {
    return { class: cls, nearest: cls, method: "structural_class_identity" };
  }
  let cur = cls;
  const seen = new Set();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    if (naceCodes.has(cur)) {
      return {
        class: /^\d{2}\.\d{2}$/.test(cur) ? cur : null,
        nearest: cur,
        method: "structural_ancestor",
      };
    }
    const cpa = cpaByCode.get(cur);
    cur = cpa?.p || dottedParent(cur);
  }
  fail(`could not resolve NACE ancestor for CPA ${cpaCode}`);
}

function buildCn(records, scheme, cpaByCode, naceCodes) {
  const is2026 = scheme === "CN2026";
  const rows = [];
  const seenCn = new Set();
  let notCovered = 0;
  let unresolved = 0;
  const fallbacks = [];
  for (const rec of records) {
    const cpa = emptyToNull(is2026 ? rec.CPA_Ver_22_Code : rec.CPA_Ver2_2_Code);
    const heading = emptyToNull(is2026 ? rec.CPA_Ver_22_Heading : rec.CPA_Ver2_2_Heading);
    const cnCode = is2026 ? rec.CN2026_Code.trim() : rec.CN2027_Code.trim();
    const digits = cnDigits(cnCode);
    const key = is2026 ? rec.CN2026_KEY.trim() : cnKeyFromDigits(digits);
    const text = emptyToNull(is2026 ? rec.CN2026_Self_Text : rec.CN2027_SelfText);
    const cpaCard = mapSssom(
      is2026 ? rec.Code_Type_of_Correspondence : rec.Code_for_type_of_correspondence,
    );
    if (seenCn.has(digits)) fail(`${scheme} duplicate CN ${digits}`);
    seenCn.add(digits);
    const link = walkToNace(cpa, naceCodes, cpaByCode);
    if (link.method === "not_covered_by_cpa") notCovered++;
    if (link.method === "structural_ancestor") {
      unresolved++;
      fallbacks.push({ cpa, nearest: link.nearest, goods: cnDisplay(digits) });
    }
    let cnCard = null;
    if (!cpa) cnCard = "1:0";
    else if (cpaCard === "1:1") cnCard = "1:1";
    else if (cpaCard === "1:n") cnCard = "n:1";
    else if (cpaCard === "0:1") cnCard = "1:0";
    rows.push({
      d: digits,
      k: key,
      t: text,
      cpa,
      h: heading,
      cc: cpaCard,
      nc: cnCard,
      ...nacePack(link),
    });
  }
  return { rows, notCovered, unresolved, fallbacks };
}

function nacePack(link) {
  return { nc1: link.class, nn: link.nearest, m: link.method };
}

function buildHs(records, cpaByCode, naceCodes) {
  const rows = [];
  const byHs = new Map();
  let notCovered = 0;
  let unresolved = 0;
  const fallbacks = [];
  for (const rec of records) {
    const cpa = emptyToNull(rec.CPA_Ver2_2_Code);
    const heading = emptyToNull(rec.CPA_Ver2_2_Heading);
    const hs = rec.HS_2022_Code.trim();
    const text = emptyToNull(rec["Self-Explanatory_Text"]);
    const card = mapSssom(rec.Code_for_type_of_correspondence);
    const link = walkToNace(cpa, naceCodes, cpaByCode);
    if (link.method === "not_covered_by_cpa") notCovered++;
    if (link.method === "structural_ancestor") {
      unresolved++;
      fallbacks.push({ cpa, nearest: link.nearest, goods: hs });
    }
    if (!byHs.has(hs)) byHs.set(hs, []);
    byHs.get(hs).push(cpa);
    rows.push({
      d: hsDigits(hs),
      g: hs,
      t: text,
      cpa,
      h: heading,
      hc: card,
      ...nacePack(link),
    });
  }
  let multi = 0;
  let max = 1;
  for (const list of byHs.values()) {
    const uniq = new Set(list);
    if (uniq.size > 1) {
      multi++;
      max = Math.max(max, uniq.size);
    }
  }
  if (byHs.size !== 5612) fail(`distinct HS codes ${byHs.size} !== 5612`);
  if (multi !== 215) fail(`HS codes with >1 CPA: ${multi} !== 215`);
  if (max !== 7) fail(`HS max CPA mappings ${max} !== 7`);
  return { rows, notCovered, unresolved, fallbacks, distinctHs: byHs.size, multi, max };
}

function writeJson(name, data) {
  const path = join(OUT, name);
  const json = JSON.stringify(data);
  writeFileSync(path, json);
  console.log("wrote", name, `${(json.length / 1024).toFixed(1)} KB`);
  return json.length;
}

async function main() {
  mkdirSync(RAW, { recursive: true });
  mkdirSync(OUT, { recursive: true });

  const naceFile = await loadFile("nace21_headings");
  const corrFile = await loadFile("nace21_corr");
  const cpaFile = await loadFile("cpa22_structure");
  const cn2026File = await loadFile("cpa22_cn2026");
  const cn2027File = await loadFile("cpa22_cn2027");
  const hsFile = await loadFile("cpa22_hs2022");

  const nace = buildNace21(naceFile.records);
  const nace21ByCode = new Map(nace.nodes.map((n) => [n.c, n]));
  const naceCodes = new Set(nace.nodes.map((n) => n.c));
  const corr = buildCorr(corrFile.records, nace21ByCode);
  const cpa = buildCpa(cpaFile.records);
  const cn2026 = buildCn(cn2026File.records, "CN2026", cpa.byCode, naceCodes);
  const cn2027 = buildCn(cn2027File.records, "CN2027", cpa.byCode, naceCodes);
  const hs = buildHs(hsFile.records, cpa.byCode, naceCodes);

  const cpaSub = cpa.nodes.filter((n) => n.l === 6);
  let identicalClass = 0;
  const unresolvedCpa = [];
  for (const n of cpaSub) {
    const link = walkToNace(n.c, naceCodes, cpa.byCode);
    if (link.method === "structural_class_identity") identicalClass++;
    if (link.method === "structural_ancestor") unresolvedCpa.push({ c: n.c, nearest: link.nearest, e: n.e });
  }
  if (identicalClass !== 3326) fail(`CPA subcategories with NACE class identity ${identicalClass} !== 3326`);
  if (unresolvedCpa.length !== 28) fail(`CPA→NACE unresolved ${unresolvedCpa.length} !== 28`);
  const under03 = unresolvedCpa.filter((x) => x.c.startsWith("03.00."));
  const under72 = unresolvedCpa.filter((x) => x.c === "72.30.00");
  if (under03.length !== 27 || under72.length !== 1) {
    fail(`expected 27×03.00.xx + 72.30.00, got ${under03.length} + ${under72.map((x) => x.c)}`);
  }
  for (const x of unresolvedCpa) {
    if (x.c.startsWith("03.") && x.nearest !== "03") fail(`${x.c} nearest ${x.nearest} !== 03`);
    if (x.c.startsWith("72.") && x.nearest !== "72") fail(`${x.c} nearest ${x.nearest} !== 72`);
  }

  // Compact lookup maps: drop long explanatory notes; keep headings for codes we look up.
  const nace21 = nace.nodes.map(({ c, i, l, p, s, o, e, n }) => ({ c, i, l, p, s, o, e, ...(n ? { n } : {}) }));

  const cpaCompact = cpa.nodes.map(({ c, l, p, e }) => [c, l, p, e]);

  const cn2026Map = cn2026.rows.map((r) => [r.d, r.cpa, r.h, r.t, r.cc, r.k]);
  const cn2027Map = cn2027.rows.map((r) => [r.d, r.cpa, r.h, r.t, r.cc, r.k]);
  const hsMap = hs.rows.map((r) => [r.g, r.cpa, r.h, r.t, r.hc]);

  const sha = {
    nace21_headings: naceFile.sha256,
    nace21_corr: corrFile.sha256,
    cpa22_structure: cpaFile.sha256,
    cpa22_cn2026: cn2026File.sha256,
    cpa22_cn2027: cn2027File.sha256,
    cpa22_hs2022: hsFile.sha256,
  };

  const sections = nace.nodes.filter((n) => n.l === 1).map((n) => [n.c, n.e]);
  const divisions = nace.nodes.filter((n) => n.l === 2).map((n) => [n.c, n.s, n.e]);

  const sampleCn = cn2026.rows.find((r) => r.d === "01012100");
  if (!sampleCn) fail("missing CN 2026 sample 01012100");
  if (sampleCn.cpa !== "01.43.01") fail(`01012100 CPA ${sampleCn.cpa} !== 01.43.01`);
  if (sampleCn.nc1 !== "01.43") fail(`01012100 NACE ${sampleCn.nc1} !== 01.43`);
  if (sampleCn.m !== "structural_class_identity") fail("01012100 should be structural_class_identity");

  const manifest = {
    generated: new Date().toISOString(),
    lastVerified: "2026-12-27",
    files: Object.fromEntries(
      Object.entries(FILES).map(([k, v]) => [
        k,
        {
          project: PROJECTS[v.project],
          fileName: v.fileName,
          sha256: sha[k],
          rows: v.rows,
          timestamp: v.ts,
        },
      ]),
    ),
    counts: {
      nace21: { total: 1047, sections: 22, divisions: 87, groups: 287, classes: 651 },
      naceCorr: {
        rows: 1598,
        distinctNace21: corr.distinct21,
        distinctNace2: corr.distinct2,
        levels: corr.levelCounts,
        assocCardRev21ToRev2: corr.assocCard,
      },
      cpa22: { total: 5824, ...cpa.counts },
      cn2026: { rows: cn2026.rows.length, notCoveredByCpa: cn2026.notCovered },
      cn2027: { rows: cn2027.rows.length, notCoveredByCpa: cn2027.notCovered },
      hs2022: {
        rows: hs.rows.length,
        distinctHs: hs.distinctHs,
        multiCpa: hs.multi,
        maxCpa: hs.max,
        notCoveredByCpa: hs.notCovered,
      },
      cpaToNace: {
        subcategories: 3354,
        structuralClassIdentity: identicalClass,
        structuralAncestor: unresolvedCpa.length,
      },
    },
    samples: {
      cn2026_01012100: {
        goodsScheme: "CN2026",
        goodsCode: "0101 21 00",
        goodsCodeDigits: "01012100",
        cnKey: sampleCn.k,
        goodsText: sampleCn.t,
        cpa22Code: sampleCn.cpa,
        cpa22Heading: sampleCn.h,
        nace21Class: sampleCn.nc1,
        nace21Nearest: sampleCn.nn,
        naceLinkMethod: sampleCn.m,
        derived: true,
      },
      unmappedNace2189: {
        nace21Code: "46.89",
        nace21Heading: nace21ByCode.get("46.89")?.e ?? null,
        nace2Code: null,
      },
    },
    fallbacks: unresolvedCpa,
    sectionU: {
      tsvDiscrepancy: true,
      legalLabelEn: SECTION_U_LEGAL,
      note: "ShowVoc TSV uses 'GOODS - AND'; consolidated legal text as corrected by 32023R0137R(07) uses 'GOODS- AND'. TechCodex stores the legal heading.",
    },
    sha256: sha,
  };

  const nace2h = {};
  for (const r of corr.rows) {
    if (r.a && r.ah) nace2h[r.a] = r.ah;
  }

  const lookup = {
    nace21,
    corr: corr.rows.map((r) => [r.a, r.b, r.l, r.c2, r.c21, r.bl]),
    nace2h,
    cpa: cpaCompact,
    cn2026: Object.fromEntries(cn2026.rows.map((r) => [r.d, r.cpa])),
    cn2027: Object.fromEntries(cn2027.rows.map((r) => [r.d, r.cpa])),
    hs: hs.rows.map((r) => [r.g, r.cpa]),
  };

  writeJson("lookup.json", lookup);
  writeJson("nace21.json", nace21);
  writeJson("nace-sections.json", sections);
  writeJson("nace-divisions.json", divisions);
  writeJson("manifest.json", manifest);

  console.log("\nVerified counts:");
  console.log(JSON.stringify(manifest.counts, null, 2));
  console.log(`CPA→NACE structural ancestors (28): ${unresolvedCpa.map((x) => x.c).join(", ")}`);
  console.log("OK Module 3 artifacts");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
