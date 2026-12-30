# TechCodex

Open, machine-readable European technical and regulatory reference for LLMs and AI agents — and for humans who want the same clean text.

Canonical host: [techcodex.org](https://techcodex.org)

## What this is

A static catalog of Union instruments, each available as HTML, Markdown and JSON at stable URLs. No login. No client-side app is required to read the content.

The official EUR-Lex / Official Journal publication is the legally binding source. TechCodex is an independent reference.

## Live in v0.5.0

- **EU Machinery Regulation (EU) 2023/1230** — consolidated text `02023R1230-20260727` (C1, M1, M2). Fully applicable **20 January 2027**. Deep dive: all **59 articles** (1–54 plus 25a–25e), all **38 Article 3 definitions**, full Annex I Parts A and B, and all Article 54 dates.
- **EU NACE Rev. 2.1 & HS/CN Classification Crosswalk** — official NACE Rev. 2.1 hierarchy (1,047 codes), NACE Rev. 2 correspondence (1,598 rows), and a **derived** CN 2026 / CN 2027 / HS 2022 → CPA 2.2 → NACE Rev. 2.1 crosswalk from Eurostat ShowVoc TSVs. There is no official NACE ↔ CN/HS table.
- **EU REACH SVHC & Occupational Exposure Limits (OEL)** — 253 REACH Candidate List entries (ECHA snapshot 2026-05-09, latest inclusion 2026-02-04, `D(2025)7771-DC`) and EU OELs from CAD, CMRD, six IOELV directives, and Directive (EU) 2026/2450. Live ECHA endpoints currently return HTTP 403 (Azure WAF); the next Candidate List update is expected June 2027.
- **EU AI Act (Regulation (EU) 2024/1689)** — consolidated text `02024R1689-20260727`, including the Digital Omnibus on AI (`32026R1744`). All **119** articles (1–113 plus `4a`, `60a`, `75a`–`75d`) as HTML / Markdown / JSON. **20** application dates (2024–2030), **70** Article 3 definitions, **10** Article 5 prohibition points (including `(ba)`/`(bb)`), Annex III (**8** categories / **24** sub-items), Annex I (**20** Union acts, Section B point 21 cross-linked to Module 1), and GPAI Articles 51–56.
- **EU Cyber Resilience Act (Regulation (EU) 2024/2847)** — consolidated text `02024R2847-20241120`, with unconsolidated EHDS amendment `32025R0327` Article 104 flagged on Articles 13, 31 and 32. All **71** articles as HTML / Markdown / JSON. **21** application dates (including 11 September 2026 Art. 14 reporting and 11 December 2027 general application), **51** Article 3 definitions, Annex III (**19** Class I / **4** Class II), Annex IV (**3** critical products), Annex I Part I and Part II, and Articles 13, 14 and 24.
- **EU Battery Regulation (Regulation (EU) 2023/1542)** — consolidated text `02023R1542-20261111` (M1–M4). **102** application dates (including Digital Battery Passport **18 February 2027** and due diligence deferred by `32025R1561` to **18 August 2027**), **68** Article 3(1) definitions plus **3** Article 3(2) groups, Annex I (**4** restricted substances including hexavalent chromium via `32026R1738`), Article 8 recycled content, Articles 59–60 and Annex XII collection/recycling targets, the Digital Battery Passport (Annex XIII, **28** items), and Articles 17–20 / Chapter VI. Cross-links Modules 1, 2 and 5.
- **EU NIS2 Directive (Directive (EU) 2022/2555)** — consolidated text `02022L2555-20221227` (unconsolidated amending acts: none) and Implementing Regulation `(EU) 2024/2690` (`32024R2690`). **28** dates plus **14** relative deadlines (transposition **17 October 2024**, application **18 October 2024**), **41** Article 6 definitions, Annex I (**11** sectors / **48** rows / **53** entity types), Annex II (**7** sectors / **14** rows / **14** entity types), Article 21 (**10** measures), Article 23 24h/72h/1-month reporting, Article 34 fines (EUR 10 000 000 / 2 % and EUR 7 000 000 / 1,4 %), and IR thresholds including EUR 500 000 or 5 %. Cross-links CRA (9 articles), NACE Rev. 2 (6 citations), and REACH.
- **EU Ecodesign for Sustainable Products Regulation (Regulation (EU) 2024/1781)** — consolidated text `02024R1781-20240628` (published but not in this text: `32026R2810`). **41** dates plus **10** relative deadlines, **58** Article 2 definitions, Article 5 product aspects and Annex I (**20** parameters), Digital Product Passport (Chapter III, Annex III **12** data elements, Implementing Regulation `32026R1778`, **6** harmonised standards in Decision `32026D1736`), Chapter VI destruction ban (Annex VII **10** CN codes, `32026R0002`, `32026R0296`), and Working Plan 2025–2030 (`52025DC0187`) with market surveillance and Article 74 penalties. Cross-links Battery Regulation, REACH and NACE/CN.
- **EU RoHS Directive 2011/65/EU & Packaging and Packaging Waste Regulation (EU) 2025/40** — RoHS pinned at `02011L0065-20260701` (M1–M88); future consolidation `02011L0065-20270813` (M89 `32025L2456`) is recorded as not the current pin. PPWR original English OJ text `32025R0040`. **28** RoHS Article 3 definitions, **11** Annex I EEE categories, **10** Annex II substances (0.1 % / Cd 0.01 %), **117** Annex III substantive exemptions plus the Article 5(5) caveat, **54** Annex IV entries, **71** PPWR Article 3 definitions, **39** PPWR dates, PFAS 25 ppb / 250 ppb / 50 ppm (total F > 50 mg/kg from 12 August 2026), heavy metals 100 mg/kg, recyclability grades A/B/C (2030/2038), recycled plastic and reuse targets (2030/2040), and 2026 acts `(EU) 2026/429`, `(EU) 2026/1948`, `(EU) 2026/2859` (suspension of Article 45(3) through 1 January 2032). Cross-links REACH, ESPR and the Battery Regulation.
- **EU Data Act (Regulation (EU) 2023/2854)** — pinned on original English OJ text `32023R2854`. Consolidated CELEX `02023R2854-20231222` has **no English version** (CELLAR expressions DAN, DEU, FIN, NLD, SLV, SPA only; EN XHTML 404). **17** dates plus **12** relative deadlines (entry into force **11 January 2024**, general application **12 September 2025**, Art. 3(1) connected-product design **12 September 2026**, Art. 29(1) cloud switching-fee abolition **12 January 2027**, Chapter IV existing long-term contracts **12 September 2027**, evaluation **12 September 2028**), all **43** Article 2 definitions, Chapter II IoT / connected-product B2C and B2B data sharing, Chapters III–IV FRAND and Article 13 (**3** blacklist + **7** greylist clauses), Chapter V B2G exceptional need, Chapter VI cloud switching and portability, Chapters VII–VIII international governmental access and interoperability, Chapter IX enforcement, English corrigendum `32023R2854R(01)`, and non-binding acts `32026H2394` (model contractual terms) and `52025XC05026`. Cross-links GDPR `2016/679`, DGA `2022/868`, Database Directive `96/9/EC` and AI Act Module 4.
- **EU NANDO Notified Bodies Index** — 523 published notifications across six acts.
- **NL Bbl & Bal EU-Crosswalk** — 92 explicit CELEX citations covering 55 EU acts.
- **European Accreditation Bodies & NL RvA Index** — 47 EA directory entries, 819 Dutch registrations and 21 NANDO name matches.

- **Dutch RvA accreditation scopes** — activity and method lookup across the Dutch register, updated daily, with direct page links. See [the scope build notes](scripts/rva/README.md).
- **German DAkkS accreditation scopes** — search page keywords and check status by registration. Use country DE with the four accreditation tools. See [source and monitoring notes](scripts/dakks/README.md).

- **[Workplace inspections](https://techcodex.org/modules/workplace-inspections)** — duties in the Netherlands and Germany for cranes, lifts, forklifts, electrical installations, fall protection and other work equipment.

- **[EU food labelling](https://techcodex.org/food)** — 25 topics with Dutch and English publication references, [source checks](https://techcodex.org/freshness), nutrition claim checks and an interactive stock check for honey, fruit juice, jam and preserved milk. See [the evidence notes](docs/food.md).

## Planned

- (none in this version)

## Machine endpoints

| Path | Purpose |
| --- | --- |
| `/mcp` | Public read-only MCP server (Streamable HTTP / JSON-RPC 2.0, no auth) |
| `/.well-known/mcp.json` | MCP discovery metadata |
| `/llms.txt` | Concise structured index |
| `/llms-full.txt` | Expanded section summaries |
| `/catalog.json` | Catalog metadata |
| `/food.json`, `/food.md` | Food law topics, dated amendments and language corrections |
| `/freshness.json` | Last comparison with the official publisher, per source |
| `/openapi.json` | OpenAPI 3.1 for the read-only JSON surface |
| `/standards/{law}` (`.md`, `.json`) | Harmonised standards by date: `machinery`, `ppe`, `atex`, `pressure` |
| `/vehicles/safety` (`.md`, `.json`) | Safety requirements for new vehicles by category and date |
| `/marine/equipment` (`.md`, `.json`) | Testing standards and transition dates for marine equipment |
| `/progress` (`.md`, `.json`) | Official EU lists on digital wallets and Cyber Resilience Act bodies, per country |
| `/inspections` (`.md`, `.json`) | Statutory inspections of vehicles, buildings, installations and equipment, per EU country, with gaps marked |
| `/sitemap.xml` | URL list |
| `/robots.txt` | Allows search and AI crawlers |

Every live section also exists at `{path}.md` and `{path}.json`. Per-article lookup (`get_article` / static routes) covers **249** articles: `/modules/eu-machinery-regulation-2023-1230/articles/article-{n}`, `/modules/eu-ai-act-2024-1689/articles/article-{n}` (including `4a`, `60a`, `75a`–`75d`), and `/modules/eu-cra-2024-2847/articles/article-{n}`.

The MCP tool `get_article` accepts `compact: true` to omit the parallel marked text and identical aliases while retaining the clean text, source links and amendment notes. Omit the option for the original full shape.

## Evidence and verification

[Examples](https://techcodex.org/verification) · [Coverage JSON](https://techcodex.org/verification.json) · [Agent guide](docs/verification.md) · [Source register](docs/verification-sources.md) · [Execution plan](docs/verification-plan.md) · [Review ledger](https://github.com/benkogerrie/techcodex/issues/34)

`get_country_progress` shows which EU countries appear on the official lists of digital identity wallets and Cyber Resilience Act bodies. `find_inspection_duties` gives statutory inspection intervals per EU country and asset, and says what is not recorded. `get_data_freshness` reports per source whether the snapshot is still current ([how it works](docs/freshness.md)). Run specific checks with `verify_accreditation_scope`, `verify_claim` and `verify_batch`. Discover the reviewed subset through `get_verification_coverage`. Inspect register observations separately with `get_accreditation_status` and `get_accreditation_changes`. The two Data Act excerpts in `get_article` pair Articles 29 and 31. See [MCP discovery](https://techcodex.org/.well-known/mcp.json) for the full list and call `tools/list` for current schemas.

### MCP edge telemetry (`MCP_METRICS`)

The public `/mcp` Pages Function can write **anonymous, non-PII** request metrics to [Cloudflare Workers Analytics Engine](https://developers.cloudflare.com/analytics/analytics-engine/). The binding is **optional**: local dev, tests, CI, and preview environments without it keep working (writes are a no-op). Metrics never include IP addresses, user data, raw search queries, tool arguments, request bodies, or auth headers.

This repo has **no** `wrangler.toml` on purpose. Cloudflare Pages treats a repo-root Wrangler config as authoritative for the project, which would risk breaking the existing Pages deploy. Bind Analytics Engine in the dashboard instead:

1. Cloudflare Dashboard → **Workers & Pages** → `techcodex` (or your Pages project) → **Settings** → **Bindings**
2. **Add** → **Analytics Engine**
3. Variable name: `MCP_METRICS`
4. Dataset name: `techcodex_mcp_metrics`
5. Save and redeploy so production (and preview, if you bind it there too) pick up the binding

Each `POST /mcp` and `GET /mcp` data point uses:

| Field | Contents |
| --- | --- |
| `blobs` | `[httpMethod, rpcMethod, toolName, clientName, outcome]` |
| `doubles` | `[latencyMs, statusCode]` |
| `indexes` | `[toolName \|\| rpcMethod \|\| httpMethod]` |

`outcome` is `ok`, `rpc_error`, `http_error`, or `discovery` (GET `/mcp`). `clientName` is `params.clientInfo.name` on `initialize`, otherwise a sanitized `User-Agent` (control characters stripped, whitespace collapsed, max 64 characters).

Example SQL in the Analytics Engine query editor:

```sql
SELECT
  blob1 AS http_method,
  blob2 AS rpc_method,
  blob3 AS tool_name,
  blob4 AS client_name,
  blob5 AS outcome,
  index1 AS metric_index,
  SUM(_sample_interval) AS requests,
  AVG(double1) AS avg_latency_ms
FROM techcodex_mcp_metrics
WHERE timestamp >= NOW() - INTERVAL '7' DAY
GROUP BY blob1, blob2, blob3, blob4, blob5, index1
ORDER BY requests DESC
```

```bash
curl -s https://techcodex.org/mcp \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"example","version":"1.0"}}}'
```

## Develop

```bash
npm install
npm run dev
```

```bash
npm run build
npm run preview
node scripts/verify-routes.mjs http://127.0.0.1:4321
node scripts/verify-mcp.mjs
```

Rebuild the NACE / CPA / CN / HS artifacts from official ShowVoc TSVs (SHA-256 pinned):

```bash
npm run build:nace
```

Rebuild REACH SVHC / EU OEL artifacts from EUR-Lex annexes and the pinned ECHA snapshot:

```bash
npm run build:reach
```

Check EUR-Lex for newer consolidations or amendments:

```bash
npm run check:sources
```

## Disclaimer

TechCodex is an independent machine-readable reference. It is not an official publication of the European Union. Do not rely on this site as legal advice.
