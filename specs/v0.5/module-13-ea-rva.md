# TechCodex Module 13 — European Accreditation Bodies (EA) & NL RvA Index (`eu-accreditation-ea-rva`)

Verified: 2026-12-27 (live fetches 23:12–23:26 Europe/Amsterdam). Prepared by TechCodex Sources. Structured dataset: `/workspace/techcodex-specs/module-13-ea-rva.json`. Scratch and snapshots: `/workspace/src-m13/`.

## 1. Primary sources

| Source | URL | HTTP | Key dates | SHA-256 (raw snapshot) |
|---|---|---|---|---|
| EA directory page (WP REST JSON) | https://european-accreditation.org/wp-json/wp/v2/pages?slug=directory-of-ea-members-and-mla-signatories/ | 200 | 2025-11-17T08:55:29 | `017e1eff29b2983e34a918aaab517fa99f9eb4cb0885ae3f5943225601428f18` |
| EA directory page (HTML) | https://european-accreditation.org/ea-members/directory-of-ea-members-and-mla-signatories/ | 200 |  | `97d847def71ab6b9afd1e927ee1f2826f75734990f85ba983a767bf5d4ad9ce7` |
| EA annuaire custom post type (WP REST JSON) | https://european-accreditation.org/wp-json/wp/v2/annuaire?per_page=100 | 200 |  | `f04b4605e011ffc5401086a9b83cecc340bab7da99675d6c763d56596292d1e0` |
| RvA scopes sitemap | https://www.rva.nl/scopes-sitemap.xml | 200 | 2026-12-25T17:09:23+00:00 | `12080df550a6570c4b61a42ff1471728ea4856aaac2091058df9102b868ec6c4` |
| RvA organisations sitemap | https://www.rva.nl/organisations-sitemap.xml | 200 |  | `0dc4604154a715171f903dfc6e9a3bfca94eee28aabb2f167dd2f4e1014c8c32` |
| RvA public search index (custom REST route) | https://www.rva.nl/wp-json/rva/search-org?page={1..21} | 200 |  | `a43b20291ecdf754c54d85203634d73450b96cc3a87d7fea64d142949478b552` |
| RvA registration detail pages (HTML) | https://www.rva.nl/alle-geaccrediteerden/<slug>/ | 200 for all 819 |  | `9638c75a84543f6de4d3b58de7509354603dc94aa3c9811321669bc87a1191e4` |
| RvA disciplines page | https://www.rva.nl/disciplines/ | 200 |  | `` |
| Module 11 NANDO dataset (NL subset) | /workspace/techcodex-specs/module-11-nando.json | n/a (local file) |  | `fb8704866ede6874fb12318839b3475ffca65513954374277231b7d7727f8607` |

Notes:
- The raw EA WP JSON hash changes on every request: CleanTalk email obfuscation rewrites `data-original-string` attributes. Snapshot 1 `017e1eff…`, snapshot 2 `47abbb84…`. Do not use the raw hash as a change signal.
- EA `annuaire` CPT (`/wp-json/wp/v2/annuaire?per_page=100`, HTTP 200, X-WP-Total 47): all 47 posts carry date/modified 2026-12-27 22:46:13–22:46:59 (site time), ids 46402–46449, empty `content.rendered`. Treat ids/modified as volatile.
- The EA directory page `modified` value 2025-11-17T08:55:29 predates the annuaire regeneration, so `modified` alone may not reflect directory content changes. Card count and NAB-list hash are the content signals.

## 2. EA directory of national accreditation bodies

- Cards: **47** national accreditation bodies (one per country/economy label).
- Cards labelled "MLA signatory": **45**. Without that label: AZERBAIJAN, KOSOVO.
- Membership-category labels "Full Member", "Associate Member", "BLA signatory": not present on any card. `membership_category` holds the verbatim card label ("MLA signatory") or `null`.
- Cards with an empty Scopes accordion: AZERBAIJAN, KOSOVO (`ea_mla_scopes: null`).
- MLA scope labels and counts: Testing 43; Inspection 43; Calibration 42; Medical Examination 38; Product Certification 38; Management System Certification 37; Certification of Persons 33; Validation and Verification 27; Proficiency Testing Providers 23; Reference Material Producers 15; Biobanking 7.
- Each scope links to the NAB's own CAB database (`cab_database_url`). For RVA (THE NETHERLANDS) all 11 scopes link to `https://www.rva.nl/alle-geaccrediteerden/`.
- Source anomaly recorded verbatim: CYPRUS scope "Testing" href `http://www.mcit.gov.cy/mcit/cys/chttp://www.meci.gov.cy/meci/cys/cys.nsf/index_3?OpenFormys.nsf/index_3?OpenForm` (malformed in the EA source, not corrected).
- UKRAINE card note, verbatim: "EA MLA signatory status for Inspection and Product Certification has been reinstated on 06.10.2021".
- `country_iso2` is derived by TechCodex from the EA country label (not in EA data). Kosovo uses XK (user-assigned code).

| Country (EA label) | ISO2 | Acronym | Official name | Card label | MLA scopes | Website |
|---|---|---|---|---|---|---|
| ALBANIA | AL | DPA | Directorate of Accreditation | MLA signatory | 4 | http://www.dpa.gov.al |
| ALGERIA | DZ | ALGERAC | Organisme algérien d'accréditation | MLA signatory | 4 | http://www.algerac.dz |
| ARMENIA | AM | ARMNAB | Armenian National Accrediation Body | MLA signatory | 3 | http://www.armnab.am |
| AUSTRIA | AT | AA | Akkreditierung Austria | MLA signatory | 10 | http://www.bmwet.gv.at/akkreditierung |
| AZERBAIJAN | AZ | AzAK | Azerbaijan Accreditation Centre | — | 0 | http://www.accreditation.gov.az/ |
| BELGIUM | BE | BELAC | Belgian Accreditation Council | MLA signatory | 10 | http://www.belac.fgov.be |
| BOSNIA & HERZEGOVINA | BA | BATA | Institute for Accreditation of Bosnia and Herzegovina | MLA signatory | 5 | http://www.bata.gov.ba |
| BULGARIA | BG | BAS | Executive Agency "Bulgarian Accreditation Service" | MLA signatory | 8 | http://www.nab-bas.bg |
| CROATIA | HR | HAA | Croatian Accreditation Agency | MLA signatory | 8 | http://www.akreditacija.hr |
| CYPRUS | CY | CYS-CYSAB | Cyprus Organization for the Promotion of Quality - Cyprus Accreditation Body | MLA signatory | 5 | http://www.cys.meci.gov.cy |
| CZECH REPUBLIC | CZ | CAI | Czech Accreditation Institute | MLA signatory | 10 | https://www.cai.cz/ |
| DENMARK | DK | DANAK | DANAK Den Danske Akkrediteringsfond | MLA signatory | 10 | http://english.danak.dk/ |
| EGYPT | EG | EGAC | Egyptian Accreditation Council | MLA signatory | 3 | http://www.egac.gov.eg |
| ESTONIA | EE | EAK | Estonian Accreditation Centre | MLA signatory | 8 | http://www.eak.ee |
| FINLAND | FI | FINAS | Finnish Accreditation Service | MLA signatory | 9 | https://www.finas.fi/sites/en/accreditation/Pages/default.aspx |
| FRANCE | FR | COFRAC | Comité français d'accréditation | MLA signatory | 11 | http://www.cofrac.fr |
| GEORGIA | GE | GAC | GAC - Unified National Body on Accreditation - Accreditation Centre | MLA signatory | 7 | http://www.gac.gov.ge |
| GERMANY | DE | DAkkS | Deutsche Akkreditierungsstelle GmbH | MLA signatory | 10 | https://www.dakks.de/en |
| GREECE | GR | ESYD | Hellenic Accreditation System | MLA signatory | 9 | http://www.esyd.gr |
| HUNGARY | HU | NAH | National Accreditation Authority | MLA signatory | 9 | http://www.nah.gov.hu |
| ICELAND | IS | ISAC | The Icelandic Service for Accreditation | MLA signatory | 1 | http://www.isac.is |
| IRELAND | IE | INAB | Irish National Accreditation Board | MLA signatory | 8 | http://www.inab.ie |
| ISRAEL | IL | ISRAC | Israel Laboratory Accreditation Authority | MLA signatory | 3 | http://www.israc.gov.il |
| ITALY | IT | ACCREDIA | Ente Italiano di Accreditamento | MLA signatory | 11 | http://www.accredia.it |
| KOSOVO | XK | DAK | Accreditation Directorate of Kosovo (DAK) | — | 0 | http://dak.rks-gov.net |
| LATVIA | LV | LATAK | Latvian National Accreditation Bureau | MLA signatory | 8 | https://www.latak.gov.lv/ |
| LITHUANIA | LT | LA | Lithuanian Accreditation and Standardization Agency (LASA) | MLA signatory | 7 | https://lasa.lrv.lt |
| LUXEMBOURG | LU | OLAS | Office Luxembourgeois d'Accreditation et de Surveillance | MLA signatory | 6 | https://portail-qualite.public.lu/fr.html |
| MALTA | MT | NAB-Malta | National Accreditation Board | MLA signatory | 3 | http://www.nabmalta.org.mt |
| MONTENEGRO | ME | ATCG | Accreditation Body of Montenegro | MLA signatory | 5 | http://www.akreditacija.me |
| NORWAY | NO | NA | Norsk akkreditering | MLA signatory | 11 | http://www.akkreditert.no |
| POLAND | PL | PCA | Polskie Centrum Akredytacji | MLA signatory | 11 | http://www.pca.gov.pl |
| PORTUGAL | PT | IPAC | Instituto Português de Acreditação, I.P. | MLA signatory | 8 | http://www.ipac.pt |
| REPUBLIC OF MOLDOVA | MD | MOLDAC | National Accreditation Center of the Republic of Moldova | MLA signatory | 6 | http://www.acreditare.md |
| REPUBLIC OF NORTH MACEDONIA | MK | IARNM | Institute for Accreditation of the Republic of North Macedonia | MLA signatory | 6 | http://www.iarm.gov.mk |
| ROMANIA | RO | RENAR | Romanian Accreditation Association | MLA signatory | 9 | http://www.renar.ro |
| SERBIA | RS | ATS | Accreditation Body of Serbia | MLA signatory | 7 | http://www.ats.rs |
| SLOVAKIA | SK | SNAS | Slovak National Accreditation Service | MLA signatory | 9 | http://www.snas.sk |
| SLOVENIA | SI | SA | Slovenian Accreditation | MLA signatory | 8 | http://www.slo-akreditacija.si |
| SPAIN | ES | ENAC | Entidad Nacional de Acreditación | MLA signatory | 10 | https://www.enac.es/web/english |
| SWEDEN | SE | SWEDAC | Swedish Board for Accreditation and Conformity Assessment | MLA signatory | 9 | http://www.swedac.se |
| SWITZERLAND | CH | SAS | Swiss Accreditation Service | MLA signatory | 9 | http://www.sas.admin.ch |
| TÜRKIYE | TR | TURKAK | Turkish Accreditation Agency | MLA signatory | 10 | http://www.turkak.org.tr |
| THE NETHERLANDS | NL | RVA | Raad voor Accreditatie | MLA signatory | 11 | https://www.rva.nl/ |
| TUNISIA | TN | TUNAC | Tunisian Accreditation Council | MLA signatory | 8 | http://www.tunac.tn |
| UKRAINE | UA | NAAU | National Accreditation Agency of Ukraine | MLA signatory | 8 | http://naau.org.ua/?lang=en |
| UNITED KINGDOM | GB | UKAS | United Kingdom Accreditation Service | MLA signatory | 11 | http://www.ukas.com |

## 3. NL RvA index

Access path verified:
- `/wp-json/wp/v2/types` (HTTP 200) exposes no `scopes` post type (only post, page, attachment, contracts, nieuws, vacancies and core types). `/wp-json/wp/v2/pages?slug=alle-geaccrediteerden` returns `[]`.
- The site's own public route `GET https://www.rva.nl/wp-json/rva/search-org?page=N` (HTTP 200, 40 per page, `max_page` 21) returns **808** registrations with fields title, url, id, tag (discipline | city, country), department, scopeNL, scopeEN.
- `scopes-sitemap.xml`: 821 `<loc>` = 819 registration URLs + the NL and EN listing pages. The 11 sitemap registrations absent from search-org are exactly the 11 whose detail page shows "Intrekkingen … Vrijwillig ingetrokken, Gehele scope".
- All 819 registration detail pages were fetched (HTTP 200, concurrency 4, 0.4 s pause per worker) to read registration number, name, discipline, status events, scope PDF URLs and organisation data from the HTML. **No scope PDF was downloaded or parsed.**
- Cross-check: search-org `id` and `title` equal the detail-page registration number and name for all 808; scopeNL/scopeEN flags equal the PDF links on the detail pages for all 808; every PDF filename equals `<registration number>-scn.pdf` (NL) or `-sce.pdf` (EN).

Registrations in index: **819** (search-org listed 808, withdrawn shown on detail page 11).

| Prefix | Count | Discipline label(s) on RvA pages |
|---|---|---|
| B | 1 | Biobanken 1 |
| C | 128 | Productcertificatie-instellingen 66; Managementsysteemcertificatie-instellingen 56; Persoonscertificatie-instellingen 6 |
| I | 147 | Inspectie-instellingen 147 |
| K | 57 | Kalibratielaboratoria 57 |
| L | 257 | Testlaboratoria 257 |
| M | 203 | Medische laboratoria 203 |
| P | 3 | Producenten van referentiematerialen 3 |
| R | 13 | Organisatoren van PT-onderzoeken 13 |
| V | 10 | Verificatie-instellingen 10 |

Observed mapping from registration-number prefix to the 'Discipline' label on each registration page. P = Producenten van referentiematerialen and R = Organisatoren van PT-onderzoeken, as labelled by RvA. No registration with prefix S was present. C covers three certification disciplines. The `/disciplines/` page lists discipline names only.

By discipline: Testlaboratoria 257; Medische laboratoria 203; Inspectie-instellingen 147; Productcertificatie-instellingen 66; Kalibratielaboratoria 57; Managementsysteemcertificatie-instellingen 56; Organisatoren van PT-onderzoeken 13; Verificatie-instellingen 10; Persoonscertificatie-instellingen 6; Producenten van referentiematerialen 3; Biobanken 1.

By country (Bedrijfsgegevens): Nederland 782; Slovenië 6; Curaçao 4; India 3; Israël 3; China 3; Aruba 3; Rwanda 2; Caribisch Nederland 2; Ierland 2; Zuid-Afrika 1; Japan 1; Maleisië 1; Malta 1; België 1; Suriname 1; Sint Maarten 1; Egypte 1; Verenigd Koninkrijk 1.

Status events on detail pages: Intrekkingen 11; Verlengd 5; Schorsingen 2. "Schorsingen" and "Verlengd" registrations remain in search-org.

Slugs that differ from the registration number: `l122-2` = L122; `l232-2` = L232; `63145` = L720; `62656` = V118.

Scope PDF URLs are stored as published, including the `?time=` query parameter, plus `url_without_cache_buster`. Withdrawn registrations have no PDF links.

## 4. NL NANDO ↔ RvA crosswalk

NL NANDO notifications in Module 11 across the six legislations: **22** (162400: 2, 153841: 13, 153101: 7). Distinct NANDO names: **21** (LRQA Nederland B.V. is notified under both 153101 and 153841).

Rules: **exact** — NANDO official_name identical to RvA organization_name (character-for-character). **normalized** — identical after Unicode NFKC, casefold, removal of punctuation and whitespace differences, and unification of B.V./BV and N.V./NV. **unmatched** — no RvA registration meets exact or normalized rules. Similar names are listed only as unverified_candidates.

Result by distinct name: exact 14, unmatched 2, normalized 5. By notification: exact 15, unmatched 2, normalized 5.

| NANDO name | Legislation(s) | Confidence | RvA registrations |
|---|---|---|---|
| Aboma Inspections B.V. | 162400 | exact | C691, I003 |
| Applus Netherlands B.V. | 153841 | exact | C692, I251 |
| BSI Group The Netherlands B.V. | 153841 | exact | C122, C646 |
| Bureau Veritas Inspection and Certification The Netherlands B.V. | 153841 | unmatched | unverified candidate(s): C165, C248, C558, I002 |
| CNEX-Global B.V. | 153101 | exact | C615 |
| CSA Group Netherlands B.V. | 153101 | exact | C652 |
| DEKRA Certification B.V. | 153101 | exact | C001, C013, C589, I084, I327, L022, V112 |
| Department HSE Inspection van N.V. Nederlandse Gasunie | 153841 | unmatched | unverified candidate(s): I068 |
| DNV Business Assurance B.V. | 153841 | normalized | C024*, C124*, C312*, I319*, V102* |
| Element Materials Technology Rotterdam B.V. | 153101 | exact | C654, K162, L063 |
| ENERGIE CONSULT HOLLAND B.V. | 153841 | normalized | C621*, C675*, C688*, I128*, V103* |
| Eurofins CML B.V. | 153101 | exact | C640 |
| IBEX B.V. | 153841 | exact | C668 |
| ICI4YOU B.V. | 153841 | exact | C699, I376 |
| Kiwa Assurance B.V. | 153841 | exact | C637, C700, C701, I377, K063*, L279, L447 |
| Kuiper Certificering B.V. | 162400 | exact | C667 |
| LRQA Nederland B.V. | 153101, 153841 | exact | C010, C278, I081 |
| QPS Europe B.V. | 153101 | normalized | C672* |
| STICHTING NEDERLANDS INSTITUUT VOOR LASTECHNIEK | 153841 | normalized | C585*, I312* |
| Teijin Aramid B.V. | 153841 | exact | I382 |
| TÜV NORD NEDERLAND B.V. | 153841 | normalized | C029*, C253*, I167* |

* registration whose RvA name is identical only after normalization.

Unmatched details:
- Bureau Veritas Inspection and Certification The Netherlands B.V.: No RvA registration carries the exact NANDO legal name. Four RvA registrations use the same name without 'B.V.'. Dropping a legal-form suffix is outside the normalization rule, so these are listed as unverified candidates and not counted as matches.
- Department HSE Inspection van N.V. Nederlandse Gasunie: NANDO names a department of N.V. Nederlandse Gasunie; no RvA registration has the same name. Listed as unverified candidate only.

Kiwa Assurance B.V. notes:
- K063 is spelled "KIWA ASSURANCE B.V." on RvA (case difference only) and is linked by RvA to a separate organisation page https://www.rva.nl/organisaties/kiwa-assurance-b-v-2/ ; same KVK 23059445 and same address as C700/C701/I377/L279/L447.
- C637 "Kiwa Assurance B.V." has KVK 30138675 and address Vijzelmolenlaan 7, 3447 GX WOERDEN, whereas the other Kiwa Assurance registrations show KVK 23059445, Postbus 70, 2280 AB RIJSWIJK ZH. Name matches exactly; the KVK difference is recorded, not interpreted.

A name match does not establish that the RvA accreditation covers the notified-body scope; scope content was not compared.

## 5. Machine-Readability & Open-Data Status of European Accreditation & Certification Registries

Source: `/workspace/techcodex-specs/v05-expansion-feasibility.md`, verified 2026-12-27.

**Open / machine-readable**

- EU NANDO (Single Market Compliance Space): SMCS JSON search API (POST https://webgate.ec.europa.eu/es/search-api/rest/search) + keyless RSS feeds (https://api.tech.ec.europa.eu/nando-prod/files?repo=nando&name=<rssFeed>&group=RSS)
- EA (european-accreditation.org): WordPress REST JSON directory (https://european-accreditation.org/wp-json/wp/v2/pages?slug=directory-of-ea-members-and-mla-signatories/)
- NL RvA (rva.nl): scopes-sitemap.xml (https://www.rva.nl/scopes-sitemap.xml) + public registration pages (/alle-geaccrediteerden/<slug>/); additionally the public JSON route /wp-json/rva/search-org
- NL KOMO (komo.nl): certificate and BRL XML sitemaps (komo_certificate-sitemap*.xml, komo_guideline-sitemap.xml) + public pages

**Not currently machine-readable (not indexed)**

- Kiwa: search UI only, no public open feed
- TÜV Rheinland / Certipedia: search UI only
- TÜV SÜD: HTTP 403 (WAF / JS challenge page)
- TÜV NORD: certificate-number lookup only
- DAkkS: form-only search; POST returned HTTP 400
- BELAC: bot-check / CAPTCHA page
- SSVV CDR: personal diploma lookup (surname + date of birth, or diploma number)
- DE BAuA TRGS: HTTP 403 (JS challenge page)

Registry operators who wish to expose an official open machine-readable feed (JSON/XML/CSV/API) for verification and inclusion in TechCodex may open a GitHub issue at https://github.com/benkogerrie/techcodex.

## 6. `scripts/check-sources.mjs` verification spec

Reference implementation: `/workspace/src-m13/check_m13.mjs` (Node, GET only).

### m13-ea-directory

`GET https://european-accreditation.org/wp-json/wp/v2/pages?slug=directory-of-ea-members-and-mla-signatories/`

```json
{
  "http_status": 200,
  "page_id": 42195,
  "modified": "2025-11-17T08:55:29",
  "nab_card_count": 47,
  "mla_signatory_card_count": 45,
  "nab_list_sha256": "a95aa7e2ff1c27ecd9393c759d90ffc9fe1327018223b34f8b4bae7db92f36c9"
}
```

- nab_card_rule: split content.rendered on '<div class="ea-members-container">' (drop first segment); count segments
- nab_list_sha256_rule: for each card take header <h5>country</h5> and <h4>acronym</h4>, decode HTML entities, join with '|', sort, join with '\n' plus trailing '\n', SHA-256
- do_not_use: SHA-256 of the raw response (changes every request because of CleanTalk data-original-string values); annuaire post modified/id (regenerated 2026-12-27).
- caveat: page modified (2025-11-17) predates the annuaire regeneration (2026-12-27); modified alone may not reflect directory content changes, so nab_card_count and nab_list_sha256 are the content signals.

### m13-rva-scopes-sitemap

`GET https://www.rva.nl/scopes-sitemap.xml`

```json
{
  "http_status": 200,
  "loc_count_total": 821,
  "registration_loc_count": 819,
  "max_lastmod": "2026-12-25T17:09:23+00:00",
  "sorted_loc_list_sha256": "a999b7305f41e3c174fef200945f421571c57488011be700e1e327221debb539",
  "sorted_registration_loc_list_sha256": "5a4e3d4280cd332a6ead8adccadc4027e764926a2946e892777c150e018c0c64",
  "raw_sha256": "12080df550a6570c4b61a42ff1471728ea4856aaac2091058df9102b868ec6c4"
}
```

- sorted_loc_list_sha256_rule: extract all <loc> values, sort as strings, join with '\n' plus trailing '\n', SHA-256
- registration_loc_rule: ^https://www\.rva\.nl/alle-geaccrediteerden/[^/]+/$ (excludes the NL and EN listing pages)

### m13-rva-search-org-optional

`GET https://www.rva.nl/wp-json/rva/search-org?page={1..max_page}`

```json
{
  "results_total": 808,
  "max_page": 21,
  "sorted_url_list_sha256": "c8d1db5ce46a81a2c677ac190f493dc148156f2114d65832475eab3c3885c82d"
}
```

- note: Optional. results_total 808 excludes the 11 registrations whose detail pages show "Intrekkingen" (withdrawal). Custom route, not core WP REST; may change without notice.

Live test output, two consecutive runs on 2026-12-27:

```json
{
  "run_1": {
    "run_at": "2026-12-27T22:25:21.997Z",
    "ea": {
      "url": "https://european-accreditation.org/wp-json/wp/v2/pages?slug=directory-of-ea-members-and-mla-signatories/",
      "http_status": 200,
      "raw_sha256": "6de9d410aa43ba191580933b4a9f4081a13924bf437531e131c7f79d0d7a59d3",
      "page_id": 42195,
      "modified": "2025-11-17T08:55:29",
      "modified_gmt": "2025-11-17T07:55:29",
      "nab_card_count": 47,
      "mla_signatory_card_count": 45,
      "nab_list_sha256": "a95aa7e2ff1c27ecd9393c759d90ffc9fe1327018223b34f8b4bae7db92f36c9"
    },
    "ea_annuaire": {
      "url": "https://european-accreditation.org/wp-json/wp/v2/annuaire?per_page=100&_fields=id,slug,modified,date",
      "http_status": 200,
      "count": 47,
      "x_wp_total": "47",
      "min_id": 46402,
      "max_id": 46449,
      "max_modified": "2026-12-27T22:46:59"
    },
    "rva_sitemap": {
      "url": "https://www.rva.nl/scopes-sitemap.xml",
      "http_status": 200,
      "raw_sha256": "12080df550a6570c4b61a42ff1471728ea4856aaac2091058df9102b868ec6c4",
      "loc_count_total": 821,
      "registration_loc_count": 819,
      "max_lastmod": "2026-12-25T17:09:23+00:00",
      "sorted_loc_list_sha256": "a999b7305f41e3c174fef200945f421571c57488011be700e1e327221debb539",
      "sorted_registration_loc_list_sha256": "5a4e3d4280cd332a6ead8adccadc4027e764926a2946e892777c150e018c0c64"
    },
    "rva_search_org": {
      "url": "https://www.rva.nl/wp-json/rva/search-org?page={1..max_page}",
      "max_page": 21,
      "results_total": 808,
      "collected": 808,
      "sorted_url_list_sha256": "c8d1db5ce46a81a2c677ac190f493dc148156f2114d65832475eab3c3885c82d"
    }
  },
  "run_2": {
    "run_at": "2026-12-27T22:25:43.671Z",
    "ea": {
      "url": "https://european-accreditation.org/wp-json/wp/v2/pages?slug=directory-of-ea-members-and-mla-signatories/",
      "http_status": 200,
      "raw_sha256": "64df4749cb77d2ff27c3e0f661283bc794596c6ba20fd8e707bc8bddf4734c2e",
      "page_id": 42195,
      "modified": "2025-11-17T08:55:29",
      "modified_gmt": "2025-11-17T07:55:29",
      "nab_card_count": 47,
      "mla_signatory_card_count": 45,
      "nab_list_sha256": "a95aa7e2ff1c27ecd9393c759d90ffc9fe1327018223b34f8b4bae7db92f36c9"
    },
    "ea_annuaire": {
      "url": "https://european-accreditation.org/wp-json/wp/v2/annuaire?per_page=100&_fields=id,slug,modified,date",
      "http_status": 200,
      "count": 47,
      "x_wp_total": "47",
      "min_id": 46402,
      "max_id": 46449,
      "max_modified": "2026-12-27T22:46:59"
    },
    "rva_sitemap": {
      "url": "https://www.rva.nl/scopes-sitemap.xml",
      "http_status": 200,
      "raw_sha256": "12080df550a6570c4b61a42ff1471728ea4856aaac2091058df9102b868ec6c4",
      "loc_count_total": 821,
      "registration_loc_count": 819,
      "max_lastmod": "2026-12-25T17:09:23+00:00",
      "sorted_loc_list_sha256": "a999b7305f41e3c174fef200945f421571c57488011be700e1e327221debb539",
      "sorted_registration_loc_list_sha256": "5a4e3d4280cd332a6ead8adccadc4027e764926a2946e892777c150e018c0c64"
    },
    "rva_search_org": {
      "url": "https://www.rva.nl/wp-json/rva/search-org?page={1..max_page}",
      "max_page": 21,
      "results_total": 808,
      "collected": 808,
      "sorted_url_list_sha256": "c8d1db5ce46a81a2c677ac190f493dc148156f2114d65832475eab3c3885c82d"
    }
  },
  "deterministic_fields_identical": true,
  "ea_raw_sha256_identical": false
}
```

Run 1 at 2026-12-27 23:25:21 and run 2 at 23:25:43 Europe/Amsterdam. All deterministic fields were identical. The EA raw response hash differed between runs (CleanTalk), as noted above.

## 7. Data boundaries

- RvA scope content (standards, accreditation scope lines) is published only as PDF and was not extracted.
- EA directory lists national accreditation bodies only; it is not a register of accredited conformity assessment bodies.
- EA directory cards do not use the labels "Full Member", "Associate Member" or "BLA signatory"; the only status label observed is "MLA signatory" (45 of 47 cards).
- RvA registration-number letter prefixes are mapped to disciplines as observed on the registration pages; RvA does not publish a prefix legend on the pages checked.
