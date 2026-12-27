# TechCodex

Open, machine-readable European technical and regulatory reference for LLMs and AI agents — and for humans who want the same clean text.

Canonical host: [techcodex.org](https://techcodex.org)

## What this is

A static catalog of Union instruments, each available as HTML, Markdown and JSON at stable URLs. No login. No client-side app is required to read the content.

The official EUR-Lex / Official Journal publication is the legally binding source. TechCodex is an independent reference.

Maintained by [Robbie Höll](https://robbie.es) — AI Architect. [LinkedIn](https://www.linkedin.com/in/robbie993/)

## Live in v0.1

- **EU Machinery Regulation (EU) 2023/1230** — consolidated text `02023R1230-20260727` (C1, M1, M2). Fully applicable **20 January 2027**.

## Planned

- EU REACH SVHC & Occupational Exposure Limits (OEL)
- EU NACE Rev. 2.1 & HS/CN Classification Crosswalk

## Machine endpoints

| Path | Purpose |
| --- | --- |
| `/llms.txt` | Concise structured index |
| `/llms-full.txt` | Expanded section summaries |
| `/catalog.json` | Catalog metadata |
| `/openapi.json` | OpenAPI 3.1 for the read-only JSON surface |
| `/sitemap.xml` | URL list |
| `/robots.txt` | Allows search and AI crawlers |

Every live section also exists at `{path}.md` and `{path}.json`.

## Develop

```bash
npm install
npm run dev
```

```bash
npm run build
npm run preview
node scripts/verify-routes.mjs http://127.0.0.1:4321
```

Check EUR-Lex for newer consolidations or amendments:

```bash
npm run check:sources
```

## Disclaimer

TechCodex is an independent machine-readable reference. It is not an official publication of the European Union. Do not rely on this site as legal advice.
