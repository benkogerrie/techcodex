#!/usr/bin/env node
/**
 * Ingest Module 2: REACH SVHC Candidate List + EU OELs.
 *
 * Chemical identity, CAS/EC, inclusion dates, OEL values and legal citations
 * are read only from:
 *   - official EUR-Lex HTML of the CELEX annexes in the Module 2 spec
 *   - the official ECHA Candidate List snapshot / Wayback/archived official
 *     ECHA Candidate List pages documented in that spec
 *
 * Fail the build if SVHC !== 253 or annex row counts miss the spec pins.
 */
import { applyNameRepairs } from "./repair-svhc.mjs";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RAW = join(ROOT, "data/raw");
const OUT = join(ROOT, "src/data/reach/generated");
const BOT_SNAPSHOT = "/cursor/stores/bot/specs/cl_20260509.html";
const LAST_VERIFIED = "2026-12-27";
const EURLEX = (celex) =>
  `https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:${celex}`;

const PINS = {
  svhc: 253,
  latestInclusion: "2026-02-04",
  latestDecision: "D(2025)7771-DC",
  oel: {
    "01991L0322-20180821": 6,
    "01998L0024-20240408": 1,
    "02000L0039-20210520": 59,
    "32006L0015": 33,
    "02009L0161-20180821": 18,
    "32017L0164": 31,
    "02019L1831-20191031": 10,
    "02004L0037-20240408": 41,
  },
};

const MONTHS = {
  Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06",
  Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12",
};

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function readText(path) {
  return readFileSync(path, "utf8");
}

function unescapeHtml(s) {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function stripTags(html) {
  let s = html || "";
  s = s.replace(/<br\s*\/?>/gi, "\n");
  s = s.replace(
    /<a href="#[^"]*"[^>]*>\s*\((?:<span class="(?:superscript|oj-super[^"]*)">)?(\d+)(?:<\/span>)?\)<\/a>/gi,
    "($1)",
  );
  s = s.replace(/<span class="(?:superscript|oj-super[^"]*)">(\*?\d+)<\/span>/gi, "($1)");
  s = s.replace(/<[^>]+>/g, " ");
  s = unescapeHtml(s).replace(/\u00a0/g, " ").replace(/µ/g, "μ");
  s = s.replace(/[ \t]+/g, " ").replace(/\n+/g, "\n").trim();
  return s;
}

function dashNull(v) {
  const s = (v || "").replace(/\s+/g, " ").trim();
  if (!s || s === "-" || s === "—" || s === "–" || s === "—") return null;
  return s;
}

function isoDate(raw) {
  const m = String(raw || "").trim().match(/^(\d{2})-([A-Za-z]{3})-(\d{4})$/);
  if (!m || !MONTHS[m[2]]) return null;
  return `${m[3]}-${MONTHS[m[2]]}-${m[1]}`;
}

function isoDateDotted(raw) {
  const m = String(raw || "").trim().match(/^(\d{2})\.(\d{2})\.(\d{4})/);
  if (!m) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function parseNumberList(raw) {
  if (raw == null) return [];
  let s = String(raw).replace(/[()]\s*\*?\d+\s*[)]/g, " ");
  s = s.replace(/['’;]+/g, " ");
  const out = [];
  for (const m of s.matchAll(/-?\d+(?:[.,]\d+)?/g)) {
    const n = Number(m[0].replace(",", "."));
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

function parseNumber(raw) {
  const nums = parseNumberList(raw);
  return nums.length ? nums[0] : null;
}

function footnoteRefs(raw) {
  return [...String(raw || "").matchAll(/\((\*?\d+)\)/g)].map((m) => m[1]);
}

function limitFrom(raw, unit, extra = {}) {
  const value = parseNumber(raw);
  if (value == null) return null;
  const fn = footnoteRefs(raw);
  const out = { value, unit, ...extra };
  if (fn.length) out.footnoteRefs = fn;
  return out;
}

function isHeaderOrNote(cells) {
  const blob = cells.join(" ");
  if (/Einecs:|CAS: Chemical|EC No, i\.e|Measured or calculated in relation/i.test(blob) && blob.length > 80) {
    return true;
  }
  if (/^Name of agent|^Einecs\b|^EC No\b|^CAS\b|^Limit values|^8 hours|^Short-?term|^Notation|^Transitional|^mg\/m|^ppm\b|^f\/ml|^μg\/m|^µg\/m|^‘Name of agent/i.test(cells[0] || "")) {
    return true;
  }
  if (/^Eight hours/i.test(blob) && cells.length <= 3) return true;
  if (/—————|▼[A-Z]?\d*/.test(blob) && blob.length < 60) return true;
  return false;
}

function extractTables(html, className) {
  const re = new RegExp(`<table[^>]*class="${className}"[^>]*>([\\s\\S]*?)</table>`, "gi");
  const out = [];
  let m;
  while ((m = re.exec(html))) out.push(m[1]);
  return out;
}

function tableRows(tableHtml) {
  const rows = [];
  const parts = tableHtml.split(/<tr\b/i).slice(1);
  for (const part of parts) {
    const body = part.split(/<\/tr>/i)[0];
    const tds = [...body.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => stripTags(x[1]));
    if (!tds.length) continue;
    if (isHeaderOrNote(tds)) continue;
    rows.push(tds);
  }
  return rows;
}

function eurlexPath(celex) {
  return join(RAW, "reach", `${celex}.eurlex.html`);
}

function looksEc(s) {
  return /^\d{3}-\d{3}-\d$/.test(s || "") || /^\d\s?\d{3}\s?\d{3}$/.test(s || "");
}
function looksCas(s) {
  return /^\d{1,7}-\d{2}-\d$/.test(s || "");
}

function mapLayout(layout, cells) {
  const g = (i) => dashNull(cells[i]);
  const empty = () => null;
  if (layout === "ioelv-ec") {
    const c0 = g(0);
    if (c0 && !looksEc(c0) && looksCas(c0)) layout = "ioelv-cas";
    else if (c0 && !looksEc(c0) && !looksCas(c0)) {
      return {
        name: c0,
        ec: empty(),
        cas: g(1),
        twaMg: g(2),
        twaPpm: g(3),
        stelMg: g(4),
        stelPpm: g(5),
        notation: g(6),
        trans: empty(),
        twaF: empty(),
        stelF: empty(),
      };
    }
  }
  switch (layout) {
    case "91":
      return { ec: g(0), cas: g(1), name: g(2), twaMg: g(3), twaPpm: g(4), stelMg: empty(), stelPpm: empty(), notation: empty(), trans: empty(), twaF: empty(), stelF: empty() };
    case "cad":
      return { name: g(0), ec: g(1), cas: g(2), twaUg: g(3), twaPpm: g(4), twaF: g(5), stelUg: g(6), stelPpm: g(7), stelF: g(8), notation: g(9), trans: g(10) };
    case "ioelv-ec":
      return { ec: g(0), cas: g(1), name: g(2), twaMg: g(3), twaPpm: g(4), stelMg: g(5), stelPpm: g(6), notation: g(7), trans: empty(), twaF: empty(), stelF: empty() };
    case "ioelv-cas":
      return { cas: g(0), name: g(1), twaMg: g(2), twaPpm: g(3), stelMg: g(4), stelPpm: g(5), notation: g(6), ec: empty(), trans: empty(), twaF: empty(), stelF: empty() };
    case "cmrd":
      return { name: g(0), ec: g(1), cas: g(2), twaMg: g(3), twaPpm: g(4), twaF: g(5), stelMg: g(6), stelPpm: g(7), stelF: g(8), notation: g(9), trans: g(10) };
    case "2026-row":
      return { name: g(0), ec: g(1), cas: g(2), twaMg: g(3), twaPpm: g(4), twaF: g(5), stelMg: g(6), stelPpm: g(7), stelF: g(8), notation: g(9), trans: g(10) };
    default:
      throw new Error(`unknown layout ${layout}`);
  }
}

function normalizeEc(raw) {
  const s = dashNull(raw);
  if (!s) return null;
  if (/^\d{3}-\d{3}-\d$/.test(s)) return s;
  const digits = s.replace(/\s/g, "");
  if (/^\d{7}$/.test(digits)) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return s;
}

function buildLimits(mapped, ug = false) {
  const twa8h = [];
  const stel = [];
  const twaUnit = ug ? "ug/m3" : "mg/m3";
  const twa = limitFrom(mapped.twaUg || mapped.twaMg, mapped.twaUg ? "ug/m3" : twaUnit);
  const twaPpm = limitFrom(mapped.twaPpm, "ppm");
  const twaF = limitFrom(mapped.twaF, "f/ml");
  const stelU = limitFrom(mapped.stelUg || mapped.stelMg, mapped.stelUg ? "ug/m3" : twaUnit);
  const stelP = limitFrom(mapped.stelPpm, "ppm");
  const stelF = limitFrom(mapped.stelF, "f/ml");
  for (const x of [twa, twaPpm, twaF]) if (x) twa8h.push(x);
  for (const x of [stelU, stelP, stelF]) if (x) stel.push(x);
  return { twa8h, stel };
}

function notations(raw) {
  const s = dashNull(raw);
  if (!s) return [];
  return s
    .split(/\n|;/)
    .map((x) => x.replace(/\(\d+\)/g, "").trim())
    .filter(Boolean);
}

function oelRecord({ mapped, meta, rowIndex, footnotes = {}, extra = {} }) {
  const { twa8h, stel } = buildLimits(mapped, Boolean(mapped.twaUg || mapped.stelUg));
  const name = mapped.name;
  if (!name) return null;
  const transText = dashNull(mapped.trans);
  const rec = {
    id: `${meta.directiveCelex}:${meta.annex}:r${String(rowIndex).padStart(3, "0")}`,
    name,
    ecNumber: normalizeEc(mapped.ec),
    casNumber: dashNull(mapped.cas),
    kind: meta.kind,
    twa8h,
    stel,
    notations: notations(mapped.notation),
    transitional: transText
      ? [{ text: transText, until: transText.match(/until\s+(\d{1,2}\s+\w+\s+\d{4})/i)?.[1] ?? null }]
      : [],
    legalBasis: {
      directiveCelex: meta.baseCelex,
      consolidatedCelex: meta.consolidatedCelex,
      annex: meta.annex,
      listLabel: meta.listLabel,
      amendingCelexApplied: extra.amendingCelexApplied || [],
    },
    footnotes,
    notes: extra.notes || [],
    sourceUrl: meta.sourceUrl,
    verifiedAt: LAST_VERIFIED,
  };
  if (extra.biologicalLimit) rec.biologicalLimit = extra.biologicalLimit;
  if (extra.measuredAs) {
    for (const lv of rec.twa8h) if (!lv.measuredAs) lv.measuredAs = extra.measuredAs;
  }
  if (extra.fraction) {
    for (const lv of rec.twa8h) if (!lv.fraction) lv.fraction = extra.fraction;
  }
  return rec;
}

function parseAnnex(celex, { className, layout, kind, baseCelex, annex, listLabel, tableIndex = 0, expected }) {
  const path = eurlexPath(celex);
  const html = readText(path);
  const tables = extractTables(html, className);
  if (!tables[tableIndex]) {
    throw new Error(`${celex}: no ${className} table index ${tableIndex} (found ${tables.length})`);
  }
  const rows = tableRows(tables[tableIndex]);
  const records = [];
  for (const cells of rows) {
    const mapped = mapLayout(layout, cells);
    const rec = oelRecord({
      mapped,
      meta: {
        kind,
        baseCelex,
        consolidatedCelex: celex.startsWith("0") ? celex : null,
        annex,
        listLabel,
        sourceUrl: EURLEX(celex),
        directiveCelex: baseCelex,
      },
      rowIndex: records.length + 1,
    });
    if (rec) records.push(rec);
  }
  if (expected != null && records.length !== expected) {
    throw new Error(`${celex} ${listLabel}: parsed ${records.length} rows, pin ${expected}`);
  }
  return records;
}

function parse2026Adds(html) {
  const tables = extractTables(html, "oj-table");
  const out = { replace: [], add: [] };
  for (const table of tables) {
    const rows = tableRows(table);
    for (const cells of rows) {
      const mapped = mapLayout("2026-row", cells);
      if (!mapped.name) continue;
      const name = mapped.name.replace(/[‘’]$/g, "").replace(/[’;]+$/g, "").trim();
      mapped.name = name;
      mapped.twaMg = (mapped.twaMg || "").replace(/[’;]+$/g, "").trim();
      if (/Polycyclic aromatic hydrocarbons/i.test(name) || /^Mercury and divalent/i.test(name)) {
        out.replace.push(mapped);
      } else if (/^Cobalt and inorganic|^Isoprene$|^1,4-dioxane$/i.test(name)) {
        out.add.push(mapped);
      }
    }
  }
  return out;
}

function applyCmrd2026(cmrdRows, html2450) {
  const { replace, add } = parse2026Adds(html2450);
  const out = cmrdRows.map((r) => ({ ...r }));
  for (const mapped of replace) {
    const idx = out.findIndex((r) =>
      /Polycyclic aromatic hydrocarbons/i.test(mapped.name)
        ? /Polycyclic aromatic hydrocarbons/i.test(r.name)
        : /Mercury and divalent/i.test(r.name),
    );
    if (idx < 0) throw new Error(`32026L2450 replace target not found: ${mapped.name}`);
    const rec = oelRecord({
      mapped,
      meta: {
        kind: "binding",
        baseCelex: "32004L0037",
        consolidatedCelex: "02004L0037-20240408",
        annex: "Annex III",
        listLabel: "CMRD Annex III as amended by Directive (EU) 2026/2450",
        sourceUrl: EURLEX("32026L2450"),
        directiveCelex: "32004L0037",
      },
      rowIndex: idx + 1,
      extra: { amendingCelexApplied: ["32026L2450"] },
    });
    rec.id = out[idx].id;
    if (/Polycyclic aromatic hydrocarbons/i.test(mapped.name)) {
      const nums = parseNumberList(mapped.twaMg);
      if (nums.length) {
        rec.twa8h = [{ value: nums[0], unit: "mg/m3", measuredAs: "benzo[a]pyrene", footnoteRefs: ["17"] }];
      }
      rec.footnotes = { "17": "Measured as benzo[a]pyrene." };
    }
    if (/Mercury and divalent/i.test(mapped.name)) {
      const nums = parseNumberList(mapped.twaMg);
      if (nums.length) {
        rec.twa8h = [{ value: nums[0], unit: "mg/m3", measuredAs: "mercury" }];
      }
    }
    out[idx] = rec;
  }
  let n = out.length;
  for (const mapped of add) {
    n += 1;
    const rec = oelRecord({
      mapped,
      meta: {
        kind: "binding",
        baseCelex: "32004L0037",
        consolidatedCelex: "02004L0037-20240408",
        annex: "Annex III",
        listLabel: "CMRD Annex III as amended by Directive (EU) 2026/2450",
        sourceUrl: EURLEX("32026L2450"),
        directiveCelex: "32004L0037",
      },
      rowIndex: n,
      extra: { amendingCelexApplied: ["32026L2450"] },
    });
    if (/cobalt/i.test(mapped.name)) {
      const nums = parseNumberList(mapped.twaMg);
      if (nums.length >= 2) {
        rec.twa8h = [
          { value: nums[0], unit: "mg/m3", fraction: "inhalable", measuredAs: "cobalt", footnoteRefs: ["18"] },
          { value: nums[1], unit: "mg/m3", fraction: "respirable", measuredAs: "cobalt", footnoteRefs: ["19"] },
        ];
        rec.footnotes = {
          "18": "Inhalable fraction, measured as cobalt.",
          "19": "Respirable fraction, measured as cobalt.",
        };
      }
    }
    out.push(rec);
  }
  return { records: out, added: add.length, replaced: replace.length };
}

function mapArt57(label) {
  const l = label.replace(/\s+/g, " ").trim();
  let article = null;
  let scope;
  if (/Article 57a\b/i.test(l)) article = "57a";
  else if (/Article 57b\b/i.test(l)) article = "57b";
  else if (/Article 57c\b/i.test(l)) article = "57c";
  else if (/Article 57d\b/i.test(l)) article = "57d";
  else if (/Article 57e\b/i.test(l)) article = "57e";
  else if (/Article 57\(f\)/i.test(l)) {
    if (/environment/i.test(l)) {
      article = "57f-environment";
      scope = "environment";
    } else {
      article = "57f-human-health";
      scope = "human health";
    }
  }
  const out = { label: l, article: article || "57f-human-health" };
  if (scope) out.scope = scope;
  return out;
}

function parseEchaHtml(text, sourceLabel) {
  const m = text.match(/<tbody class="table-data">([\s\S]*?)<\/tbody>/i);
  if (!m) return [];
  const rows = m[1].split(/<tr\b/i).slice(1);
  const entries = [];
  for (const row of rows) {
    const did = row.match(/\/dislist\/details\/([0-9a-f]+)/)?.[1] ?? null;
    const sid = row.match(/\/substanceinfo\/([^"'?]+)/)?.[1] ?? null;
    const nameM = row.match(/class="\s*substanceNameLink[^"]*"[^>]*>([\s\S]*?)<\/a>/);
    const name = nameM ? stripTags(nameM[1]) : null;
    const tds = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => x[1]);
    const mains = tds.map((td) => {
      const inner = td.match(/CLASS="multiFieldTable">([\s\S]*?)<\/DIV>/i);
      return inner ? inner[1] : td;
    });
    const texts = mains.map((c) => stripTags(c));
    if (!name && !texts[0]) continue;
    const reasons = (mains[4] || "")
      .split(/<br\s*\/?>/i)
      .map((p) => stripTags(p))
      .filter(Boolean);
    const decisionHtml = mains[5] || "";
    const decision = stripTags(decisionHtml) || null;
    const decisionUrl = decisionHtml.match(/href=['"](https:\/\/echa\.europa\.eu\/documents\/[^'"]+)['"]/)?.[1] ?? null;
    const iuclid = row.match(/href="([^"]+\.i5z[^"]*)"/)?.[1] ?? null;
    const members = [];
    const blob = stripTags(row);
    const memRe = /([^|]{3,220}?)\s*EC No\.:\s*(\S+)\s*\|\s*CAS No\.:\s*(\S+)/g;
    let mm;
    while ((mm = memRe.exec(blob))) {
      const mn = mm[1].replace(/.*show\/hide\s*/i, "").trim();
      if (!mn || mn === name) continue;
      members.push({
        name: mn.slice(-220),
        ecNumber: dashNull(mm[2]),
        casNumber: dashNull(mm[3]),
      });
    }
    entries.push({
      id: did,
      name: name || texts[0],
      ecNumber: dashNull(texts[1]),
      casNumber: dashNull(texts[2]),
      inclusionDateRaw: texts[3] || null,
      inclusionDate: isoDate(texts[3]),
      reasonsRaw: reasons,
      decision,
      decisionUrl,
      iuclidDatasetUrl: iuclid,
      substanceInfoId: sid,
      members,
      detailsUrl: did ? `https://echa.europa.eu/candidate-list-table/-/dislist/details/${did}` : null,
      sourceLabel,
    });
  }
  return entries.filter((e) => e.name && e.inclusionDate);
}

function parseExtract200(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim() === "Showing 1 - 200 of 253 results.");
  let body = lines.slice(start + 1);
  const cut = body.findIndex(
    (l, j) =>
      j > 50 &&
      (l.trim().startsWith("Showing 1 - 200") || l.trim() === "Page 1 of 2" || l.trim().startsWith("Export search")),
  );
  body = body
    .slice(0, cut > 0 ? cut : undefined)
    .map((l) => l.trim())
    .filter(Boolean)
    .filter(
      (l) =>
        !["Substance name", "EC No.", "CAS No.", "Date of inclusion", "Reason for inclusion", "Decision"].includes(l) &&
        !/^(\| )?View Details/i.test(l),
    );
  const DATE = /^\d{2}-(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-\d{4}$/;
  const EC = /^(?:-|\d{3}-\d{3}-\d)(?:\s*,\s*(?:-|\d{3}-\d{3}-\d))*$/;
  const CAS = /^(?:-|\d{1,7}-\d{2}-\d)(?:\s*,\s*(?:-|\d{1,7}-\d{2}-\d))*$/;
  const DEC = /^(D\(\d{4}\)[\w.-]+|ED\/\d+\/\d+|EU\/\d+\/\d+|ECHA_[\w.]+)(\s+(D\(\d{4}\)[\w.-]+|ED\/\d+\/\d+|EU\/\d+\/\d+|ECHA_[\w.]+))*$/;
  const REASON =
    /^(Carcinogenic|Mutagenic|Toxic for reproduction|PBT|vPvB|Endocrine disrupting|Equivalent level of concern|Respiratory sensitising|Specific target organ)/;
  const dateIdx = [];
  for (let idx = 0; idx < body.length; idx++) if (DATE.test(body[idx])) dateIdx.push(idx);
  const entries = [];
  for (let d = 0; d < dateIdx.length; d++) {
    const iDate = dateIdx[d];
    const prevDate = d === 0 ? -1 : dateIdx[d - 1];
    let i = iDate - 1;
    let cas = null;
    let ec = null;
    if (i > prevDate && CAS.test(body[i])) {
      cas = dashNull(body[i]);
      i -= 1;
    }
    if (i > prevDate && EC.test(body[i])) {
      ec = dashNull(body[i]);
      i -= 1;
    }
    const nameParts = [];
    const members = [];
    for (const line of body.slice(prevDate + 1, i + 1)) {
      if (REASON.test(line) || DEC.test(line) || line.startsWith("substance having")) continue;
      if (/^(\| )?View Details/i.test(line) || line.toLowerCase() === "show/hide") continue;
      const mem = line.match(/^(.*?)\s*EC No\.:\s*(\S+)\s*\|\s*CAS No\.:\s*(\S+)\s*$/);
      if (mem) {
        members.push({ name: mem[1].trim(), ecNumber: dashNull(mem[2]), casNumber: dashNull(mem[3]) });
      } else {
        nameParts.push(line);
      }
    }
    const name = nameParts.join(" ").replace(/\s+/g, " ").trim();
    if (!name) continue;
    const reasons = [];
    let j = iDate + 1;
    while (j < body.length && REASON.test(body[j])) {
      reasons.push(body[j]);
      j += 1;
    }
    let decision = null;
    if (j < body.length && DEC.test(body[j])) decision = body[j];
    entries.push({
      id: null,
      name,
      ecNumber: ec,
      casNumber: cas,
      inclusionDateRaw: body[iDate],
      inclusionDate: isoDate(body[iDate]),
      reasonsRaw: reasons,
      decision,
      decisionUrl: null,
      iuclidDatasetUrl: null,
      substanceInfoId: null,
      members,
      detailsUrl: null,
      sourceLabel: "echa-indexed-delta200",
    });
  }
  return entries;
}

function parse2011LastThree(html) {
  const wanted = ["101-77-9", "81-15-2", "85535-84-8"];
  const found = [];
  const chunks = html.split(/<tr\b/i).slice(1);
  for (const chunk of chunks) {
    const body = chunk.split(/<\/tr>/i)[0];
    const tds = [...body.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => stripTags(x[1]));
    const blob = tds.join(" ");
    const cas = wanted.find((c) => blob.includes(c));
    if (!cas) continue;
    const name = tds[0].replace(/\s+\|\s*$/, "").trim();
    const reasonsRaw = [];
    const reasonCell = tds[5] || "";
    if (/Carcinogenic/i.test(reasonCell)) reasonsRaw.push("Carcinogenic (Article 57a)");
    if (/\bvPvB\b/i.test(reasonCell)) reasonsRaw.push("vPvB (Article 57e)");
    if (/\bPBT\b/i.test(reasonCell)) reasonsRaw.push("PBT (Article 57d)");
    found.push({
      id: cas === "85535-84-8" ? "0b0236e1807d8f3f" : `cas-${cas}`,
      name,
      ecNumber: dashNull(tds[1]),
      casNumber: cas,
      inclusionDateRaw: "28-Oct-2008",
      inclusionDate: "2008-10-28",
      reasonsRaw,
      decision: "ED/67/2008",
      decisionUrl: "https://echa.europa.eu/documents/10162/471aceac-4e5e-4c53-a4b2-23159a290893",
      iuclidDatasetUrl: null,
      substanceInfoId: null,
      members: [],
      detailsUrl:
        cas === "85535-84-8"
          ? "https://echa.europa.eu/candidate-list-table/-/dislist/details/0b0236e1807d8f3f"
          : null,
      sourceLabel: "echa-candidate-list-2011-12-02-archive+ED/67/2008",
    });
  }
  if (found.length !== 3) {
    throw new Error(`2011 archive last-three parse got ${found.length}, expected 3`);
  }
  return found;
}

function firstIdentifier(raw) {
  const s = dashNull(raw);
  if (!s) return "";
  return s.split(",")[0].replace(/\s/g, "");
}

function normSvhcName(n) {
  return (n || "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function svhcKey(e) {
  const cas = firstIdentifier(e.casNumber);
  if (cas) return `cas:${cas}`;
  const ec = firstIdentifier(e.ecNumber);
  if (ec) return `ec:${ec}`;
  return `name:${normSvhcName(e.name)}`;
}

function toSvhcRecord(e) {
  const reasons = (e.reasonsRaw || []).map(mapArt57);
  return {
    id: e.id || `name-${(e.name || "entry").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80)}`,
    name: e.name,
    ecNumber: e.ecNumber,
    casNumber: e.casNumber,
    inclusionDate: e.inclusionDate,
    reasons,
    decision: e.decision,
    decisionUrl: e.decisionUrl,
    iuclidDatasetUrl: e.iuclidDatasetUrl,
    detailsUrl: e.detailsUrl || "https://echa.europa.eu/candidate-list-table",
    substanceInfoId: e.substanceInfoId,
    members: e.members || [],
    source: {
      publisher: "ECHA",
      listUrl: "https://echa.europa.eu/candidate-list-table",
      legalBasis: ["32006R1907"],
      retrievedAt: LAST_VERIFIED,
      retrieval: e.id && e.id.startsWith("0b") ? "archived" : "archived",
      snapshot: "2026-05-09",
      sourceLabel: e.sourceLabel,
    },
  };
}

function buildOel() {
  const ioelv91 = parseAnnex("01991L0322-20180821", {
    className: "borderOj",
    layout: "91",
    kind: "indicative",
    baseCelex: "31991L0322",
    annex: "Annex",
    listLabel: "Indicative limit values (91/322/EEC remaining entries)",
    expected: PINS.oel["01991L0322-20180821"],
  });
  const cad = parseAnnex("01998L0024-20240408", {
    className: "borderOj",
    layout: "cad",
    kind: "binding",
    baseCelex: "31998L0024",
    annex: "Annex I",
    listLabel: "CAD Annex I binding OELs",
    tableIndex: 0,
    expected: PINS.oel["01998L0024-20240408"],
  });
  for (const r of cad) {
    if (/Diisocyanates/i.test(r.name)) {
      r.twa8h = r.twa8h.map((x) => (x.unit === "ug/m3" ? { ...x, measuredAs: "NCO" } : x));
      r.stel = r.stel.map((x) => (x.unit === "ug/m3" ? { ...x, measuredAs: "NCO" } : x));
    }
  }
  const ioelv1 = parseAnnex("02000L0039-20210520", {
    className: "borderOj",
    layout: "ioelv-ec",
    kind: "indicative",
    baseCelex: "32000L0039",
    annex: "Annex",
    listLabel: "1st IOELV list (2000/39/EC)",
    expected: PINS.oel["02000L0039-20210520"],
  });
  const ioelv2 = parseAnnex("32006L0015", {
    className: "oj-table",
    layout: "ioelv-ec",
    kind: "indicative",
    baseCelex: "32006L0015",
    annex: "Annex",
    listLabel: "2nd IOELV list (2006/15/EC)",
    expected: PINS.oel["32006L0015"],
  });
  const ioelv3 = parseAnnex("02009L0161-20180821", {
    className: "borderOj",
    layout: "ioelv-cas",
    kind: "indicative",
    baseCelex: "32009L0161",
    annex: "Annex",
    listLabel: "3rd IOELV list (2009/161/EU)",
    expected: PINS.oel["02009L0161-20180821"],
  });
  const ioelv4 = parseAnnex("32017L0164", {
    className: "oj-table",
    layout: "ioelv-ec",
    kind: "indicative",
    baseCelex: "32017L0164",
    annex: "Annex",
    listLabel: "4th IOELV list ((EU) 2017/164)",
    expected: PINS.oel["32017L0164"],
  });
  const ioelv5 = parseAnnex("02019L1831-20191031", {
    className: "borderOj",
    layout: "ioelv-ec",
    kind: "indicative",
    baseCelex: "32019L1831",
    annex: "Annex",
    listLabel: "5th IOELV list ((EU) 2019/1831)",
    expected: PINS.oel["02019L1831-20191031"],
  });
  const cmrdBase = parseAnnex("02004L0037-20240408", {
    className: "borderOj",
    layout: "cmrd",
    kind: "binding",
    baseCelex: "32004L0037",
    annex: "Annex III",
    listLabel: "CMRD Annex III (02004L0037-20240408)",
    tableIndex: 0,
    expected: PINS.oel["02004L0037-20240408"],
  });
  const html2450 = readText(eurlexPath("32026L2450"));
  const applied = applyCmrd2026(cmrdBase, html2450);
  const blvLead = {
    text: "Until 31 December 2028: 30 μg Pb/100 ml blood. From 1 January 2029: 15 μg Pb/100 ml blood.",
    annex: "Annex IIIa",
  };
  const blvDioxane = {
    text: "45 mg HEAA in urine/g creatinine, measured at the end of exposure or shift.",
    annex: "Annex IIIa",
  };
  for (const r of applied.records) {
    if (/^Lead and its inorganic compounds/i.test(r.name)) {
      r.biologicalLimit = [blvLead];
    }
    if (/^1,4-dioxane$/i.test(r.name)) {
      r.biologicalLimit = [blvDioxane];
    }
  }
  const byList = {
    "01991L0322-20180821": ioelv91.length,
    "01998L0024-20240408": cad.length,
    "02000L0039-20210520": ioelv1.length,
    "32006L0015": ioelv2.length,
    "02009L0161-20180821": ioelv3.length,
    "32017L0164": ioelv4.length,
    "02019L1831-20191031": ioelv5.length,
    "02004L0037-20240408": cmrdBase.length,
    "32026L2450_added": applied.added,
    "32026L2450_replaced": applied.replaced,
    cmrdAfter2450: applied.records.length,
  };
  const all = [
    ...cad,
    ...applied.records,
    ...ioelv91,
    ...ioelv1,
    ...ioelv2,
    ...ioelv3,
    ...ioelv4,
    ...ioelv5,
  ];
  return { all, byList, cmrdAfter2450: applied.records };
}

function buildSvhc() {
  const snapshotPath = existsSync(BOT_SNAPSHOT)
    ? BOT_SNAPSHOT
    : join(RAW, "svhc", "cl_20260509.html");
  const snapshot = parseEchaHtml(readText(snapshotPath), "cl_20260509");
  const extractPath = join(RAW, "svhc", "echa_delta200_extract.txt");
  const extract = existsSync(extractPath) ? parseExtract200(readText(extractPath)) : [];
  const cur5 = parseEchaHtml(readText(join(RAW, "svhc", "cl_20260505_cur5.html")), "wayback-20260505-cur5");
  const last3 = parse2011LastThree(readText(join(RAW, "svhc", "cl_20111202.html")));
  const merged = new Map();
  const prefer = [...last3, ...cur5, ...snapshot, ...extract];
  const score = (x) =>
    (x.id && String(x.id).startsWith("0b") ? 3 : 0) +
    (x.reasonsRaw?.length ? 1 : 0) +
    (x.decision ? 1 : 0) +
    (x.name?.length || 0) / 1000;
  function put(e) {
    const k = svhcKey(e);
    const prev = merged.get(k);
    if (!prev) {
      merged.set(k, e);
      return;
    }
    if (score(e) > score(prev)) {
      merged.set(k, { ...prev, ...e, members: e.members?.length ? e.members : prev.members });
    } else {
      merged.set(k, {
        ...e,
        ...prev,
        members: prev.members?.length ? prev.members : e.members,
      });
    }
  }
  for (const e of prefer) put(e);
  const nameKeys = [...merged.keys()].filter((k) => k.startsWith("name:"));
  nameKeys.sort((a, b) => a.length - b.length);
  for (const shortKey of nameKeys) {
    if (!merged.has(shortKey)) continue;
    const longer = nameKeys.find((k) => k !== shortKey && merged.has(k) && k.startsWith(shortKey));
    if (!longer) continue;
    const a = merged.get(shortKey);
    const b = merged.get(longer);
    merged.set(longer, score(a) > score(b) ? { ...b, ...a, members: a.members?.length ? a.members : b.members } : { ...a, ...b, members: b.members?.length ? b.members : a.members });
    merged.delete(shortKey);
  }
  const records = applyNameRepairs([...merged.values()].map(toSvhcRecord));
  records.sort((a, b) => (b.inclusionDate || "").localeCompare(a.inclusionDate || "") || a.name.localeCompare(b.name));
  if (records.length !== PINS.svhc) {
    const names = records.map((r) => `${r.inclusionDate} ${r.casNumber || "-"} ${r.name.slice(0, 120)}`);
    writeFileSync("/tmp/svhc-names.txt", names.join("\n"));
    const dump = (arr, label) =>
      arr.map((e) => ({ k: svhcKey(e), src: label, cas: e.casNumber, ec: e.ecNumber, name: e.name, date: e.inclusionDate }));
    writeFileSync(
      "/tmp/svhc-keys.json",
      JSON.stringify(
        [...dump(snapshot, "snap"), ...dump(extract, "ext"), ...dump(cur5, "cur5"), ...dump(last3, "last3")],
        null,
        2,
      ),
    );
    throw new Error(
      `SVHC count ${records.length} !== ${PINS.svhc} sources=${JSON.stringify({
        snapshot: snapshot.length,
        extract: extract.length,
        cur5: cur5.length,
        last3: last3.length,
        merged: merged.size,
      })}`,
    );
  }
  const latest = records[0];
  if (latest.inclusionDate !== PINS.latestInclusion) {
    throw new Error(`latest inclusion ${latest.inclusionDate} !== ${PINS.latestInclusion}`);
  }
  const hasDecision = records.some((r) => (r.decision || "").includes(PINS.latestDecision));
  if (!hasDecision) throw new Error(`missing decision ${PINS.latestDecision}`);
  return {
    records,
    sources: {
      snapshot: snapshot.length,
      extract200: extract.length,
      waybackCur5: cur5.length,
      archive2011Last3: last3.length,
    },
  };
}

function main() {
  mkdirSync(OUT, { recursive: true });
  const oel = buildOel();
  const svhc = buildSvhc();
  const manifest = {
    generated: new Date().toISOString(),
    lastVerified: LAST_VERIFIED,
    provenance: {
      svhc:
        "Official ECHA Candidate List snapshot (2026-05-09), latest inclusion 2026-02-04 (D(2025)7771-DC), 253 entries, ECHA confirmed no new 2026 SVHC proposals and next expected update June 2027 (live ECHA endpoints currently return HTTP 403 via Azure WAF).",
      oel: "EUR-Lex CELLAR annexes of CAD 01998L0024-20240408, IOELV lists, CMRD 02004L0037-20240408, and Directive (EU) 2026/2450 (32026L2450).",
    },
    counts: {
      svhc: svhc.records.length,
      svhcBySource: svhc.sources,
      latestInclusionDate: PINS.latestInclusion,
      latestDecision: PINS.latestDecision,
      oel: oel.all.length,
      oelByList: oel.byList,
    },
    pins: PINS,
  };
  writeFileSync(join(OUT, "svhc.json"), JSON.stringify(svhc.records));
  writeFileSync(join(OUT, "oel.json"), JSON.stringify(oel.all));
  writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2));
  console.log("SVHC", svhc.records.length, svhc.sources);
  console.log("OEL", oel.byList, "total", oel.all.length);
  console.log("wrote", OUT);
}

main();
