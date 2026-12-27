# TechCodex

Open, machine-readable European technical and regulatory reference for LLMs and AI agents — and for humans who want the same clean text.

Canonical host: [techcodex.org](https://techcodex.org)

## What this is

A static catalog of Union instruments, each available as HTML, Markdown and JSON at stable URLs. No login. No client-side app is required to read the content.

The official EUR-Lex / Official Journal publication is the legally binding source. TechCodex is an independent reference.

Maintained by [Robbie Höll](https://robbie.es) — AI Architect. [LinkedIn](https://www.linkedin.com/in/robbie993/)

## Live in v0.1

- **EU Machinery Regulation (EU) 2023/1230** — consolidated text `02023R1230-20260727` (C1, M1, M2). Fully applicable **20 January 2027**. Deep dive: all **59 articles** (1–54 plus 25a–25e), all **38 Article 3 definitions**, full Annex I Parts A and B, and all Article 54 dates.
- **EU NACE Rev. 2.1 & HS/CN Classification Crosswalk** — official NACE Rev. 2.1 hierarchy (1,047 codes), NACE Rev. 2 correspondence (1,598 rows), and a **derived** CN 2026 / CN 2027 / HS 2022 → CPA 2.2 → NACE Rev. 2.1 crosswalk from Eurostat ShowVoc TSVs. There is no official NACE ↔ CN/HS table.
- **EU REACH SVHC & Occupational Exposure Limits (OEL)** — 253 REACH Candidate List entries (ECHA snapshot 2026-05-09, latest inclusion 2026-02-04, `D(2025)7771-DC`) and EU OELs from CAD, CMRD, six IOELV directives, and Directive (EU) 2026/2450. Live ECHA endpoints currently return HTTP 403 (Azure WAF); the next Candidate List update is expected June 2027.
- **EU AI Act (Regulation (EU) 2024/1689)** — consolidated text `02024R1689-20260727`, including the Digital Omnibus on AI (`32026R1744`). **20** application dates (2024–2030), **70** Article 3 definitions, **10** Article 5 prohibition points (including `(ba)`/`(bb)`), Annex III (**8** categories / **24** sub-items), Annex I (**20** Union acts, Section B point 21 cross-linked to Module 1), and GPAI Articles 51–56.
- **EU Cyber Resilience Act (Regulation (EU) 2024/2847)** — consolidated text `02024R2847-20241120`, with unconsolidated EHDS amendment `32025R0327` Article 104 flagged on Article 13. **21** application dates (including 11 September 2026 Art. 14 reporting and 11 December 2027 general application), **51** Article 3 definitions, Annex III (**19** Class I / **4** Class II), Annex IV (**3** critical products), Annex I Part I and Part II, and Articles 13, 14 and 24.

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
| `/openapi.json` | OpenAPI 3.1 for the read-only JSON surface |
| `/sitemap.xml` | URL list |
| `/robots.txt` | Allows search and AI crawlers |

Every live section also exists at `{path}.md` and `{path}.json`. Per-article lookup: `/modules/eu-machinery-regulation-2023-1230/articles/article-{n}` (HTML, `.md`, `.json`).

MCP tools: `list_modules`, `get_module`, `get_section`, `search_codex`, `get_article`, `get_definition`, `lookup_classification`, `lookup_substance`.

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
