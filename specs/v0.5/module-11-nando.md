# TechCodex Module 11 — EU NANDO Notified Bodies Index (`eu-nando-notified-bodies`)

- Verification date: 2026-12-27 (live retrieval, evening, Europe/Amsterdam)
- Verified by: TechCodex Sources
- Dataset: `/workspace/techcodex-specs/module-11-nando.json`
- Scratch evidence and scripts: `/workspace/src-m11/` (raw SMCS pages, RSS, PDF_LIST, item and association snapshots, `checks.mjs`, `build.py`)
- Repository: not touched.

## 1. Primary sources

| Source | URL | Live result 2026-12-27 |
|---|---|---|
| SMCS public search API (JSON) | `POST https://webgate.ec.europa.eu/es/search-api/rest/search` (multipart: `text`, `pageNumber`, `pageSize`, `apiKey`, `query`, `sort`) | HTTP 200. GET returns 500; POST without `apiKey` returns 400. |
| Public client key | embedded in public SMCS bundle `https://webgate.ec.europa.eu/single-market-compliance-space/chunk-7UUYA4JV.js` (`defaultCSApiKeys.nando`) | HTTP 200; bundle SHA-256 unchanged vs feasibility audit (`5d81d827…0798`). Key is read at runtime, not stored in the spec. |
| Legislation catalogue | same API, `csType=nando_legislation` | HTTP 200, 65 records; the 7 legislation IDs below confirmed. |
| Per-legislation RSS (no key) | `GET https://api.tech.ec.europa.eu/nando-prod/files?repo=nando&name=<rssFeed>&group=RSS` | HTTP 200 `application/rss+xml` for all 7. |
| Per-legislation PDF list (no key) | `GET https://api.tech.ec.europa.eu/nando-prod/files?repo=nando&name=<pdfList>&group=PDF_LIST&download=true` | HTTP 200 `application/pdf` for all 7; printed "Creation Date: 27/12/2026". Authoritative current list. |
| Per-notification PDF | `GET https://api.tech.ec.europa.eu/nando-prod/files/<csId>?repo=nando&group=NOTIFICATION&download=true` | HTTP 200 `application/pdf` on 9 sampled csIds (NB, RTPO, UI, NBnull, both NB 0121 records). URL pattern comes from the SMCS frontend, not from a JSON field. |
| SMCS detail page | `https://webgate.ec.europa.eu/single-market-compliance-space/#/notified-bodies/notifications/<notificationId>` | Same URL form as RSS `guid`. Server path without hash returns HTTP 200 (SPA shell). |
| EUR-Lex CELLAR CELEX resolution | `https://publications.europa.eu/resource/celex/<CELEX>` | HTTP 200 for 32023R1230, 32006L0042, 32014L0068, 32014L0034, 32023R1542, 32024R1689, 32024R2847. CELEX is not a NANDO field; it is the base-act identifier of each legislation. |

SHA-256 of every raw snapshot (SMCS pages, RSS, PDF_LIST, CELLAR) is recorded in `metadata.primary_sources`.

### API rules (verified)

- Sort **must** be `[{"field":"notificationId","order":"ASC"},{"field":"csId","order":"ASC"}]`. With this sort, fetched = unique csId = totalResults for every legislation.
- `pageSize` is capped at 200 (requesting 1000 returned 200).
- Records are in `results[].metadata.jsonDoc[0]` (JSON string).
- **Published-list rule:** `notificationIfLatestVersion` in (`Y`, `X`) AND (`notificationEndDate` absent OR its date ≥ today). Then, if one organisation (`organizationRefeCd` + `bodyTypeAbbr`) has both a current `Y` and a current `X` record, keep `Y` (see §4.3).

## 2. Reconciliation: SMCS JSON vs official PDF_LIST (2026-12-27)

| Legislation | NANDO ID | CELEX | TechCodex module | SMCS records (all versions) | SMCS published rule | PDF_LIST entries | Match | Body types (SMCS = PDF) |
|---|---|---|---|---|---|---|---|---|
| Machinery Regulation (EU) 2023/1230 | 162400 | 32023R1230 | Module 1 | 71 | **60** | **60** | exact, entry-by-entry | NB 60 |
| Pressure Equipment Directive 2014/68/EU | 153841 | 32014L0068 | none | 2,313 | **370** | **370** | exact, entry-by-entry | NB 225 (incl. 1 "NBnull"), RTPO 134, UI 11 |
| ATEX Directive 2014/34/EU | 153101 | 32014L0034 | none | 437 | **81** | **81** | exact, entry-by-entry | NB 81 |
| Battery Regulation (EU) 2023/1542 | 162960 | 32023R1542 | Module 6 | 10 | **6** | **6** | exact, entry-by-entry | NB 6 |
| AI Act (EU) 2024/1689 | 168380 | 32024R1689 | Module 4 | 0 | **0** | **0** ("No entries found.") | exact | — |
| Cyber Resilience Act (EU) 2024/2847 | 167953 | 32024R2847 | Module 5 | 0 | **0** | **0** ("No entries found.") | exact | — |
| *Reference:* Machinery Directive 2006/42/EC | 131881 | 32006L0042 | Module 1 (predecessor) | 1,441 | **151** | **151** | exact, entry-by-entry | NB 151 |

Total in `notified_bodies`: **517** notifications (60 + 370 + 81 + 6 + 0 + 0).

Entry-by-entry reconciliation: every PDF_LIST numbered entry was mapped to exactly one SMCS published record (body type, NB number where present, name, e-mail/street), and the mapped set equals the SMCS published set for each legislation. Each output record carries `pdf_list_entry`. Six PED RTPO entries needed manual disambiguation (short name "A.C.I." matched inside other words; two "PRVÁ ZVÁRAČSKÁ, a.s." RTPO records distinguished by city "Bratislava 5" vs "Bratislava"); all six were confirmed by e-mail or city in the PDF block.

Machinery transition context: of the 60 NB numbers under Regulation 2023/1230, 59 are also on the 2006/42/EC list (151 bodies); NB 1339 is only under 2023/1230; 92 NB numbers are only under 2006/42/EC. The NANDO legislation record for 2006/42/EC carries `legislationEndDate` 2027-01-20.

Country counts per legislation and overall are in the JSON (`legislations[].by_country`, `unique_bodies_summary.by_country`). Largest: PED IT 52, TR 27, DE 22; Machinery Reg. DE 19, IT 12.

## 3. Data schema (`notified_bodies[]`)

| Field | Source / rule |
|---|---|
| `nb_number` | SMCS `displayTypeAndNumber` (e.g. "NB 0123") for NB with a number; `null` for RTPO, UI and the NBnull record. `nb_number_numeric` = `bodyNumber`. |
| `official_name` | `organizationName`, verbatim. |
| `country_iso2`, `country_name`, `country_numeric_iso3166`, `country_ext` | ISO2 derived from `organizationCountryId` (ISO 3166-1 numeric). `country_ext` only when SMCS has it (e.g. "MRA" Switzerland, "CETA" Canada). |
| `body_type` | `bodyTypeAbbr`: NB / RTPO / UI. |
| `status` | `published_active` (derived by the published-list rule). Raw `notification_status_id`, `notification_if_latest_version`, `notification_version` kept. |
| `notification_id`, `cs_id`, `organization_refe_cd`, `organization_version` | verbatim. |
| `legislation_id`, `legislation_celex`, `techcodex_module_id` | module ids: `module-1`, `module-4`, `module-5`, `module-6`; `null` for PED/ATEX. |
| `notification_date`, `valid_from` | `null`: SMCS has no such fields. Not inferred. |
| `valid_to` | = `notificationEndDate` (null if open-ended). Also `notification_last_approval_date`, `notification_update_date`, accreditation flag/expiry, monitoring review date, `body_end_date`, verbatim. |
| `address` | street, zip/city, phone, fax, email, website, verbatim. |
| `scope.items[]` | `csType=nando_notification_item_2` per notificationId: product (EN), parent product (ATEX), battery categories (Battery), procedures and annexes from `csType=nando_association_2` (EN) via `itemAssociationIds`. Every published notification has ≥1 item. |
| `scope.*_keywords_notification_record` | keyword arrays on the notification record, verbatim. Consistent with item rows for all 517 records. |
| `smcs_url` | detail URL by `notificationId`. |
| `scope_pdf_url` | notification PDF by `csId` (frontend pattern; sample-verified). |
| `pdf_list_entry` | entry number in the official PDF_LIST. |

`unique_bodies_summary`: 517 notifications → **412** distinct `organizationRefeCd`, 406 distinct official names, **313** distinct NB numbers; 47 organisations are notified under more than one of the 6 legislations. Six names occur under two `organizationRefeCd` values (mostly the same organisation registered separately as NB and RTPO under PED; TÜV SÜD Landesgesellschaft Österreich GmbH has different addresses). They are not merged. `nl_bodies`: **21** Dutch organisations, 22 notifications (LRQA Nederland B.V., NB 0343, under both PED and ATEX), listed for Module 13.

## 4. Anomalies

### 4.1 "NBnull" (PED)
PDF_LIST 2014/68/EU entry 209 prints `NBnull` for "PPC INSPECTRA - PPC LABORATORIES, INSPECTION AND CERTFICATION SINGLE MEMBER S.A." (Greece). SMCS notificationId 1026846 has no `bodyNumber` and `displayTypeAndNumber` = "NB "; its notification PDF prints "NB". Stored as `body_type` NB, `nb_number` null. Counted in the 225 NB.

### 4.2 `notificationStatusId == 1` pitfall
Latest Y/X records with status 1 vs published count: Machinery Reg. 43 vs 60; PED 239 vs 370; ATEX 45 vs 81; Battery 6 vs 6; 2006/42/EC 77 vs 151. Latest records with status 3/4/5 and a future end date are still published. No official label table for status ids 1–6 was retrieved. `bodyEndDate` can be in the past on published records (PPC INSPECTRA: bodyEndDate 2014-03-03, notificationEndDate 2028-04-17) and must not be used as filter.

### 4.3 Machinery NB 0121 duplicate latest records
SMCS returns 61 current records for 162400 but 60 bodies. NB 0121 (IFA, Germany, EPOS_43443) has two current records: notificationId 1023251 (`Y`, version 1, approved 2026-02-17) and 1028903 (`X`, version 2, approved 2026-11-30). PDF_LIST entry 26 lists NB121 once, scope B.15 and B.17 only. The notification PDFs of both csIds and the item_2 rows of both records show only B.15 and B.17; only the keyword array of record 1028903 adds A.05 and A.06. The published record 1023251 is kept; 1028903 is stored under `anomalies.pending_or_parallel_records`. The meaning of flag `X` is not documented in the retrieved sources.

### 4.4 AI Act and CRA zero count
Both have active `nando_legislation` records, 0 notifications, PDF_LIST "No entries found.", RSS 0 items. Tracked explicitly; any count > 0 is a first-notification event.

### 4.5 RSS "(Expired)" label
RSS descriptions append "(Expired)" to items with a future End Date (e.g. Machinery Reg. NB 714 "End Date: Sat, 18 December 2027 (Expired)"). Not a withdrawal signal.

## 5. `scripts/check-sources.mjs` verification spec

Reference implementation: `/workspace/src-m11/checks.mjs` (Node). Live runs 2026-12-27 23:21 Europe/Amsterdam, twice; RSS hashes, fingerprints and PDF hashes identical across both runs.

**(a) Keyless RSS per legislation** — GET, expect 200 `application/rss+xml`; compare SHA-256 of body, item count, newest `pubDate`, guid list. HEAD returns 405; no ETag / Last-Modified.

| Legislation ID | HTTP | Items | Newest pubDate | RSS SHA-256 |
|---|---|---|---|---|
| 162400 | 200 | 10 | Mon, 21 Dec 2026 00:00:00 GMT | `4884d99eda505d4274f9304a1743a7b84f22c3fac35e6c80892d06e7063fe257` |
| 153841 | 200 | 10 | Wed, 23 Dec 2026 00:00:00 GMT | `4769a43043d74a40e4cc8fb9ac21bec82bd4e8051e68876da3184b16e0c6563d` |
| 153101 | 200 | 10 | Wed, 16 Dec 2026 00:00:00 GMT | `b4ef7ee12504cc6cabce5b98db97b0ca64356d874e21f124134882a7e7f80a5e` |
| 162960 | 200 | 10 | Tue, 22 Dec 2026 00:00:00 GMT | `11bc14f2879a467db31e40c8335d0af86babfcac5aa7c55f05abf35364c91c12` |
| 168380 | 200 | 0 | — | `f38fdcd5c5608139419c59b53e10b0f95f0c06e51b5d6419fe9fa2a344d0e30d` |
| 167953 | 200 | 0 | — | `6d5137d430bec22c46c8e9368dd0179a4ace459211aef5ccf0101e1203120e56` |
| 131881 (ref.) | 200 | 10 | Mon, 21 Dec 2026 00:00:00 GMT | `881a157b611532a6ca4fde4d18ea4df8c92ad0af5e476d308aa0f4c7f8e5536a` |

**(b) SMCS JSON published-set count + fingerprint** — read public key from bundle; POST pages of 200 with the stable sort; apply published-list rule; fingerprint = SHA-256 of the published records sorted by (`notificationId`, `csId`), one line each `<notificationId>\t<csId>\n`, UTF-8. Empty set = SHA-256 of `\n`.

| Legislation ID | HTTP | Pages | Total records | Published | By type | Fingerprint SHA-256 |
|---|---|---|---|---|---|---|
| 162400 | 200 | 1 | 71 | 60 | NB 60 | `666400863ef49b949d95df7d527569cb1c74ef55816a5766cf92f2393ca47a1d` |
| 153841 | 200 | 12 | 2,313 | 370 | NB 225 / RTPO 134 / UI 11 | `3c43b3860a2abb56621a19ebb37a80f74bbad72c2fadb29310332a71af7b88a7` |
| 153101 | 200 | 3 | 437 | 81 | NB 81 | `731175aba416bc80c34c10f30cf819501e739e415993c2ee33f76d1ab193ff1b` |
| 162960 | 200 | 1 | 10 | 6 | NB 6 | `da8716e794fb42c5d4543c662dac60cd1bbb41d05ecb0b592bd25306b470f39e` |
| 168380 | 200 | 1 | 0 | 0 | — | `01ba4719c80b6fe911b091a7c05124b64eeece964e09c058ef8f9805daca546b` |
| 167953 | 200 | 1 | 0 | 0 | — | `01ba4719c80b6fe911b091a7c05124b64eeece964e09c058ef8f9805daca546b` |
| 131881 (ref.) | 200 | 8 | 1,441 | 151 | NB 151 | `09ccbb600087a51d3da782d6d656893c004ee6c08e25bc2f4c2a801b50e0af68` |

The fingerprints equal those computed independently from the PDF-reconciled record sets.

**PDF_LIST:** HTTP 200 for all 7; use only to recount numbered entries (ignore "Creation Date"). **Never hash the PDF**: it is regenerated with the current date, so the byte hash changes daily without data changes.

**Alert rule:** any RSS SHA-256 change, published-count change, fingerprint change, or fetched ≠ unique csId ≠ totalResults. **Fallback:** if the bundle name or public key changes, RSS and PDF_LIST counts still work without a key.

## 6. Cross-references

- Module 1 (Machinery Regulation 2023/1230): 60 NB; predecessor 2006/42/EC: 151 NB.
- Module 4 (AI Act): 0 notified bodies.
- Module 5 (CRA): 0 notified bodies.
- Module 6 (Battery Regulation): 6 NB — NB 0402 RISE (SE), NB 0413 INTERTEK SEMKO AB (SE), NB 0598 SGS FIMKO OY (FI), NB 1008 TÜV Rheinland InterCert (HU), NB 2443 TÜV SÜD Danmark (DK), NB 3028 BUREAU VERITAS MAGYARORSZÁG (HU). Scope rows carry requirements articles (e.g. "Article 06") and battery categories.
- Module 13 (EA & RvA): `unique_bodies_summary.nl_bodies` (21 Dutch organisations). No RvA matching done here.
- PED 2014/68/EU and ATEX 2014/34/EU: no dedicated TechCodex module.
