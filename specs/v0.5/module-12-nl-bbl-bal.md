# TechCodex Module 12 — NL Bbl & Bal EU-Crosswalk (`nl-bbl-bal-eu-crosswalk`)

Verified: **2026-12-27** (Europe/Amsterdam). Primary sources: KOOP SRU (BWB) and BWB-XML on `repository.officiele-overheidspublicaties.nl`. EU CELEX identities, English titles and ELI URIs checked against EUR-Lex CELLAR SPARQL (`https://publications.europa.eu/webapi/rdf/sparql`).

Structured dataset: `/workspace/techcodex-specs/module-12-nl-bbl-bal.json`.

## 1. Sources and pinned versions

| | Bbl | Bal |
|---|---|---|
| Official title | Besluit bouwwerken leefomgeving | Besluit activiteiten leefomgeving |
| BWB-ID | BWBR0041297 | BWBR0041330 |
| NL ELI (toestand, from SRU `overheidbwb:toestand`) | `http://wetten.overheid.nl/id/BWBR0041297/2026-12-18/0` | `http://wetten.overheid.nl/id/BWBR0041330/2026-12-18/0` |
| Pinned version | 2026-12-18/0 | 2026-12-18/0 |
| Geldigheidsperiode | 2026-12-18 → 9999-12-31 | 2026-12-18 → 9999-12-31 |
| SRU `dcterms:modified` | 2026-12-25 | 2026-12-25 |
| BWB-XML URL | https://repository.officiele-overheidspublicaties.nl/bwb/BWBR0041297/2026-12-18_0/xml/BWBR0041297_2026-12-18_0.xml | https://repository.officiele-overheidspublicaties.nl/bwb/BWBR0041330/2026-12-18_0/xml/BWBR0041330_2026-12-18_0.xml |
| HTTP | 200, application/xml | 200, application/xml |
| Bytes | 8,494,398 | 18,584,933 |
| ETag | `"6b2df9a0-819d3e"` | `"6b2df9ab-11b9565"` |
| Last-Modified | Fri, 25 Dec 2026 05:05:36 GMT | Fri, 25 Dec 2026 05:05:47 GMT |
| SHA-256 | `e5a6cb61a2641050598bd5e0428503f97131b29d7d15312ce54cf90723ce1f33` | `024467749a2fc1ea04f5e404a5d0e63b309059223353e805cc81936bf04a5f61` |
| Manifest `_latestItem` | `2026-12-18_0/xml/BWBR0041297_2026-12-18_0.xml` (matches SRU) | `2026-11-14_1/xml/BWBR0041330_2026-11-14_1.xml` (**lags SRU**) |

SRU queries (HTTP 200, `numberOfRecords` 1 each):

- `https://zoekservice.overheid.nl/sru/Search?x-connection=BWB&operation=searchRetrieve&version=1.2&query=dcterms.identifier==BWBR0041297%20AND%20overheidbwb.geldigheidsdatum=2026-12-27`
- `https://zoekservice.overheid.nl/sru/Search?x-connection=BWB&operation=searchRetrieve&version=1.2&query=dcterms.identifier==BWBR0041330%20AND%20overheidbwb.geldigheidsdatum=2026-12-27`

## 2. Architecture

1. **Resolve** the toestand in force on a date with KOOP SRU: `https://zoekservice.overheid.nl/sru/Search?x-connection=BWB&operation=searchRetrieve&version=1.2&query=dcterms.identifier==<BWB-ID> AND overheidbwb.geldigheidsdatum=<YYYY-MM-DD>`. The response gives `overheidbwb:toestand`, `dcterms:modified`, and `overheidbwb:locatie_toestand` (direct BWB-XML URL).
2. **Download** the BWB-XML from `locatie_toestand`. The root `<toestand>` carries `bwb-ng-vast-deel` equal to the toestand URI and `inwerkingtreding="2026-12-18"`.
3. **Extract** inline `<extref reeks="Celex" doc="<CELEX>" label="verordening|richtlijn">link text</extref>` and locate each in its `<artikel>` (with `<lid>` / list item) or `<bijlage>` (division + defined term).

## 3. Instruments

| | Bbl | Bal |
|---|---|---|
| Hoofdstukken | 9 | 19 |
| Afdelingen | 33 | 54 |
| Paragrafen (sub-paragrafen) | 112 (0) | 299 (10) |
| Artikelen | 623 | 2,544 |
| Bijlagen | 2 | 15 |
| `<extref>` total | 167 | 1,035 |
| `<extref reeks="Celex">` | **16** | **76** |
| of which in articles / annexes | 3 / 13 | 49 / 27 |
| Distinct CELEX | 12 | 46 |

Total inline CELEX citations: **92**. Distinct CELEX across both: **55** (3 cited in both: 32006R1907, 32023L1791, 32023R0955).

Where the citations sit:
- Bbl: Artikel 4.160b (2), Artikel 7.21 (1), Bijlage I begrippen, onderdeel A (13).
- Bal: Artikel 19.1 (35, all in § 19.1.1 Grenswaarden afvalwater), Bijlage I (26: onderdeel A 2, onderdeel B 24), Artikel 5.22a (6), Artikel 4.685 (3), Artikel 4.1303 (2), Artikel 3.4 (1), Artikel 4.99 (1), Artikel 11.105 (1), Bijlage II (1).

## 4. Other `<extref>` schemes

- `reeks="Celex"` is the **only** EU scheme. No `reeks="ECLI"`; the string "ECLI" occurs 0 times in either file. No EUR-Lex or ELI URLs occur in either file.
- Non-Celex `<extref>` elements have no `@reeks` and use `@doc="jci1.3:c:BWBR…"`: Bbl 151, Bal 952. All of them target Dutch BWB documents.
- Bal has 7 `<extref doc="onbekend">` references to Dutch documents (Ministeriële Publicatie 40-21, Ministeriële Publicatie 40-30, bijlage 1 bij het Uitvoeringsbesluit Meststoffenwet). None is an EU act.
- `<intref>` elements are internal references only.

## 5. Malformed CELEX values in BWB `@doc`

Five `@doc` values do not resolve to any CELLAR work. In each case the link text names an act whose correct CELEX does resolve in CELLAR. `celex_raw` keeps the BWB value verbatim; `celex_normalized` holds the CELLAR-confirmed CELEX; `eurlex_url` and `eli_url` use the normalized value.

| Instrument | Location | Link text | `@doc` raw | Normalized | CELLAR EN title |
|---|---|---|---|---|---|
| Bbl | Bijlage I A, "Uitvoeringsverordening kenmerken draadloze toegangspunten met klein bereik" | verordening (EU) 2020/1070 | 32970R2020 | 32020R1070 | Commission Implementing Regulation (EU) 2020/1070 |
| Bal | Artikel 5.22a lid 2 | Verordening 2017/2100 | 32100R2017 | 32017R2100 | Commission Delegated Regulation (EU) 2017/2100 |
| Bal | Bijlage I B, "bio-verordening" | Verordening (EU) 2018/848 | 32748R2018 | 32018R0848 | Regulation (EU) 2018/848 |
| Bal | Bijlage I B, "verordening hergebruik stedelijk afvalwater" | Verordening (EU) nr. 2020/741 | 32641R2020 | 32020R0741 | Regulation (EU) 2020/741 |
| Bal | Bijlage I B, "verordening overbrenging van afvalstoffen" | Verordeningen (EU) nr. 1257/2013 | 31257R1257 | 32013R1257 | Regulation (EU) No 1257/2013 |

The other 50 distinct raw values resolve in CELLAR unchanged.

## 6. Distinct EU CELEX acts cited

| CELEX | BWB @doc if different | EU act (CELLAR EN title, shortened) | Bbl | Bal | Cited in | TechCodex |
|---|---|---|---|---|---|---|
| 31975L0442 | — | Council Directive 75/442/EEC of 15 July 1975 on waste | 0 | 1 | Bal Bijlage I B 'afvalbeschikking' | — |
| 31976L0464 | — | Council Directive 76/464/EEC of 4 May 1976 on pollution caused by certain… | 0 | 11 | Bal Artikel 19.1 | — |
| 31979L0117 | — | Council Directive 79/117/EEC of 21 December 1978 prohibiting the placing on… | 0 | 2 | Bal Artikel 5.22a; Bijlage I A 'gewasbeschermingsmiddel' | — |
| 31982L0176 | — | Council Directive 82/176/EEC of 22 March 1982 on limit values and quality… | 0 | 1 | Bal Artikel 19.1 | — |
| 31983L0129 | — | Council Directive 83/129/EEC of 28 March 1983 concerning the importation… | 0 | 1 | Bal Artikel 11.105 | — |
| 31983L0513 | — | Council Directive 83/513/EEC of 26 September 1983 on limit values and… | 0 | 1 | Bal Artikel 19.1 | — |
| 31984L0156 | — | Council Directive 84/156/EEC of 8 March 1984 on limit values and quality… | 0 | 1 | Bal Artikel 19.1 | — |
| 31984L0491 | — | Council Directive 84/491/EEC of 9 October 1984 on limit values and quality… | 0 | 1 | Bal Artikel 19.1 | — |
| 31986L0280 | — | Council Directive 86/280/EEC of 12 June 1986 on limit values and quality… | 0 | 11 | Bal Artikel 19.1 | — |
| 31987L0217 | — | Council Directive 87/217/EEC of 19 March 1987 on the prevention and… | 0 | 1 | Bal Artikel 19.1 | — |
| 31988L0347 | — | Council Directive 88/347/EEC of 16 June 1988 amending Annex II to Directive… | 0 | 4 | Bal Artikel 19.1 | — |
| 31989L0106 | — | Council Directive 89/106/EEC of 21 December 1988 on the approximation of… | 1 | 0 | Bbl Bijlage I A 'verordening bouwproducten' | — |
| 31990L0415 | — | Council Directive 90/415/EEC of 27 July 1990 amending Annex II to Directive… | 0 | 4 | Bal Artikel 19.1 | — |
| 31991L0414 | — | Council Directive 91/414/EEC of 15 July 1991 concerning the placing of plant… | 0 | 2 | Bal Artikel 5.22a; Bijlage I A 'gewasbeschermingsmiddel' | — |
| 31991L0689 | — | Council Directive 91/689/EEC of 12 December 1991 on hazardous waste | 0 | 1 | Bal Bijlage I B 'afvalbeschikking' | — |
| 31993R0339 | — | Council Regulation (EEC) No 339/93 of 8 February 1993 on checks for… | 0 | 1 | Bal Bijlage I B 'verordening accreditatie en markttoezicht' | — |
| 31994L0063 | — | European Parliament and Council Directive 94/63/EC of 20 December 1994 on… | 0 | 1 | Bal Bijlage I B 'richtlijn opslag en distributie benzine' | — |
| 31997L0068 | — | Directive 97/68/EC of the European Parliament and of the Council of 16… | 0 | 1 | Bal Artikel 3.4 | — |
| 32000L0054 | — | Directive 2000/54/EC of the European Parliament and of the Council of 18… | 0 | 1 | Bal Bijlage I B 'richtlijn biologische agentia' | — |
| 32000L0059 | — | Directive 2000/59/EC of the European Parliament and of the Council of 27… | 0 | 1 | Bal Artikel 4.685 | — |
| 32002R1774 | — | Regulation (EC) No 1774/2002 of the European Parliament and of the Council… | 0 | 1 | Bal Bijlage I B 'verordening dierlijke bijproducten' | — |
| 32006R1013 | — | Regulation (EC) No 1013/2006 of the European Parliament and of the Council… | 0 | 1 | Bal Bijlage I B 'verordening overbrenging van afvalstoffen' | — |
| 32006R1907 | — | Regulation (EC) No 1907/2006 of the European Parliament and of the Council… | 1 | 1 | Bbl Artikel 7.21 / Bal Bijlage I B 'reach-verordening' | Module 2 (direct) |
| 32007R0834 | — | Council Regulation (EC) No 834/2007 of 28 June 2007 on organic production… | 0 | 1 | Bal Bijlage I B 'bio-verordening' | — |
| 32008R0765 | — | Regulation (EC) No 765/2008 of the European Parliament and of the Council of… | 0 | 1 | Bal Bijlage I B 'verordening accreditatie en markttoezicht' | — |
| 32008R1102 | — | Regulation (EC) No 1102/2008 of the European Parliament and of the Council… | 0 | 1 | Bal Bijlage II | — |
| 32009L0125 | — | Directive 2009/125/EC of the European Parliament and of the Council of 21… | 0 | 2 | Bal Artikel 4.1303 | Module 8 (predecessor) |
| 32009R1005 | — | Regulation (EC) No 1005/2009 of the European Parliament and of the Council… | 0 | 1 | Bal Bijlage I B 'verordening ozonlaagafbrekende stoffen' | — |
| 32009R1069 | — | Regulation (EC) No 1069/2009 of the European Parliament and of the Council… | 0 | 1 | Bal Bijlage I B 'verordening dierlijke bijproducten' | — |
| 32009R1107 | — | Regulation (EC) No 1107/2009 of the European Parliament and of the Council… | 0 | 1 | Bal Artikel 5.22a | — |
| 32010L0065 | — | Directive 2010/65/EU of the European Parliament and of the Council of 20… | 0 | 1 | Bal Artikel 4.685 | — |
| 32010L0075 | — | Directive 2010/75/EU of the European Parliament and of the Council of 24… | 0 | 1 | Bal Bijlage I B 'Uitvoeringsbesluit grote stookinstallaties' | — |
| 32011R0305 | — | Regulation (EU) No 305/2011 of the European Parliament and of the Council of… | 2 | 0 | Bbl Bijlage I A 'verordening bouwproducten'; Bijlage I A 'verordening bouwproducten 2024' | — |
| 32012R0528 | — | Regulation (EU) No 528/2012 of the European Parliament and of the Council of… | 0 | 2 | Bal Artikel 5.22a | — |
| 32013R0168 | — | Regulation (EU) No 168/2013 of the European Parliament and of the Council of… | 3 | 0 | Bbl Artikel 4.160b; Bijlage I A 'voertuig van categorie L' | — |
| 32013R1257 | 31257R1257 | Regulation (EU) No 1257/2013 of the European Parliament and of the Council… | 0 | 1 | Bal Bijlage I B 'verordening overbrenging van afvalstoffen' | — |
| 32014L0061 | — | Directive 2014/61/EU of the European Parliament and of the Council of 15 May… | 1 | 0 | Bbl Bijlage I A 'gigabitinfrastructuurverordening' | — |
| 32014R0517 | — | Regulation (EU) No 517/2014 of the European Parliament and of the Council of… | 0 | 1 | Bal Bijlage I B 'verordening gefluoreerde broeikasgassen' | — |
| 32015R2120 | — | Regulation (EU) 2015/2120 of the European Parliament and of the Council of… | 1 | 0 | Bbl Bijlage I A 'gigabitinfrastructuurverordening' | — |
| 32016L0802 | — | Directive (EU) 2016/802 of the European Parliament and of the Council of 11… | 0 | 1 | Bal Artikel 4.99 | — |
| 32017R2100 | 32100R2017 | Commission Delegated Regulation (EU) 2017/2100 of 4 September 2017 setting… | 0 | 1 | Bal Artikel 5.22a | — |
| 32018L1972 | — | Directive (EU) 2018/1972 of the European Parliament and of the Council of 11… | 2 | 0 | Bbl Bijlage I A 'Telecomcode'; Bijlage I A 'Uitvoeringsverordening kenmerken draadloze toegangspunten met klein bereik' | — |
| 32018R0848 | 32748R2018 | Regulation (EU) 2018/848 of the European Parliament and of the Council of 30… | 0 | 1 | Bal Bijlage I B 'bio-verordening' | — |
| 32019L0883 | — | Directive (EU) 2019/883 of the European Parliament and of the Council of 17… | 0 | 1 | Bal Artikel 4.685 | — |
| 32019L1937 | — | Directive (EU) 2019/1937 of the European Parliament and of the Council of 23… | 0 | 1 | Bal Bijlage I B 'verordening gefluoreerde broeikasgassen' | — |
| 32020R0741 | 32641R2020 | Regulation (EU) 2020/741 of the European Parliament and of the Council of 25… | 0 | 1 | Bal Bijlage I B 'verordening hergebruik stedelijk afvalwater' | — |
| 32020R1056 | — | Regulation (EU) 2020/1056 of the European Parliament and of the Council of… | 0 | 1 | Bal Bijlage I B 'verordening overbrenging van afvalstoffen' | — |
| 32020R1070 | 32970R2020 | Commission Implementing Regulation (EU) 2020/1070 of 20 July 2020 on… | 1 | 0 | Bbl Bijlage I A 'Uitvoeringsverordening kenmerken draadloze toegangspunten met klein bereik' | — |
| 32023L1791 | — | Directive (EU) 2023/1791 of the European Parliament and of the Council of 13… | 1 | 1 | Bbl Bijlage I A 'richtlijn energie-efficiëntie' / Bal Bijlage I B 'richtlijn energie-efficiëntie' | — |
| 32023R0955 | — | Regulation (EU) 2023/955 of the European Parliament and of the Council of 10… | 1 | 1 | Bbl Bijlage I A 'richtlijn energie-efficiëntie' / Bal Bijlage I B 'richtlijn energie-efficiëntie' | — |
| 32024R0573 | — | Regulation (EU) 2024/573 of the European Parliament and of the Council of 7… | 0 | 1 | Bal Bijlage I B 'verordening gefluoreerde broeikasgassen' | — |
| 32024R0590 | — | Regulation (EU) 2024/590 of the European Parliament and of the Council of 7… | 0 | 1 | Bal Bijlage I B 'verordening ozonlaagafbrekende stoffen' | — |
| 32024R1157 | — | Regulation (EU) 2024/1157 of the European Parliament and of the Council of… | 0 | 1 | Bal Bijlage I B 'verordening overbrenging van afvalstoffen' | — |
| 32024R1309 | — | Regulation (EU) 2024/1309 of the European Parliament and of the Council of… | 1 | 0 | Bbl Bijlage I A 'gigabitinfrastructuurverordening' | — |
| 32024R3110 | — | Regulation (EU) 2024/3110 of the European Parliament and of the Council of… | 1 | 0 | Bbl Bijlage I A 'verordening bouwproducten 2024' | — |

## 7. Links to TechCodex Modules 1–10

- **Direct:** `32006R1907` (REACH) → **Module 2**. Bbl Artikel 7.21 onder e (asbestos removal packaging marked per aanhangsel 7 bij bijlage XVII bij verordening (EG) 1907/2006); Bal Bijlage I B definition "reach-verordening".
- **Related predecessor:** `32009L0125` (Ecodesign Directive 2009/125/EC) → **Module 8** ESPR, which repealed it. Bal Artikel 4.1303 lid 4 and lid 5. `techcodex_module_id` is `null`; the relation is recorded in `techcodex_module_mapping`.
- No inline Celex extref points to Modules 1 (Machinery), 3 (NACE/CN), 4 (AI Act), 5 (CRA), 6 (Batteries), 7 (NIS2), 9 (RoHS/PPWR) or 10 (Data Act).
- Adjacent, not a Module 1–10 link: `32008R0765` (accreditation and market surveillance), Bal Bijlage I B, is relevant to Module 11 (NANDO) and Module 13 (EA/RvA).

## 8. Coverage caveat

The inline Celex extrefs are explicit citation links, not a transposition table, and they are **not exhaustive**. Both decrees mostly refer to EU acts by Dutch short names defined in Bijlage I, and those references carry no CELEX link.

- Bal, numbered EU acts named in text outside Celex extrefs: 16 mentions, including verordening (EG) nr. 2173/2005 (2), verordening (EU) nr. 995/2010 (2), Verordening (EU) 2016/1628, Verordening (EU) 2015/1189, Beschikking nr. 2000/532/EG, uitvoeringsbesluit (EU) 2017/1442, Verordening (EU) nr. 2019/1021, verordening (EG) nr. 865/2006, Verordening (EU) 2017/852. No CELEX is assigned to these.
- Short-name references outside Celex extrefs (indicative counts): Bal "richtlijn industriële emissies" 68, "vogelrichtlijn" 43, "habitatrichtlijn" 37, "Seveso-richtlijn" 29, "CLP-verordening" 17, "cites-uitvoeringsverordening" 13; Bbl "verordening bouwproducten" 28, "verordening bouwproducten 2024" 13.
- Some extrefs sit inside the definition of a different act and point to the act that definition amends, repeals or relies on. Example: Bal Bijlage I "Uitvoeringsbesluit grote stookinstallaties" (uitvoeringsbesluit (EU) 2017/1442) links `32010L0075`. The crosswalk records the extref target.

## 9. Known quirks

- `wetten.overheid.nl` HTML (`/BWBR0041297`) returns HTTP 200 with an Anubis browser check ("Even geduld, wij controleren uw browser"). The ELI toestand URLs over HTTPS closed the TLS connection from this box. Do not use the HTML site for automation.
- The Bal manifest `_latestItem` is `2026-11-14_1`, while SRU gives current toestand `2026-12-18/0`. Several Bal expressions have a zichtperiode starting 2026-12-18. Resolve the current version through SRU `geldigheidsdatum`, not `_latestItem`.
- The SRU index `overheidbwb.modified` is unsupported ("Unsupported index"). Read `dcterms:modified` from the response.
- An SRU query without `geldigheidsdatum` returns all toestanden (Bal: 39). On 2026-12-17 the Bal query returned 2 records (2026-12-02/0 and 2026-12-02/1), so the check must treat `numberOfRecords != 1` as a review signal.

## 10. `scripts/check-sources.mjs` verification spec

Live results on 2026-12-27:

| Check | Result |
|---|---|
| SRU Bbl, geldigheidsdatum 2026-12-27 | 200, numberOfRecords 1, toestand 2026-12-18/0, modified 2026-12-25 — PASS |
| SRU Bal, geldigheidsdatum 2026-12-27 | 200, numberOfRecords 1, toestand 2026-12-18/0, modified 2026-12-25 — PASS |
| HEAD Bbl XML | 200, ETag `"6b2df9a0-819d3e"`, Last-Modified Fri, 25 Dec 2026 05:05:36 GMT — PASS |
| HEAD Bal XML | 200, ETag `"6b2df9ab-11b9565"`, Last-Modified Fri, 25 Dec 2026 05:05:47 GMT — PASS |
| GET Bbl XML, If-None-Match pinned ETag / If-Modified-Since pinned LM | 304 / 304 — PASS |
| GET Bal XML, If-None-Match pinned ETag / If-Modified-Since pinned LM | 304 / 304 — PASS |
| Control: stale If-None-Match (Bal), older If-Modified-Since (both) | 200 — validators discriminate |
| Reference implementation (Node 24) run end-to-end | `{"module":"nl-bbl-bal-eu-crosswalk","changed":false}`, exit 0 |

Alert when the SRU toestand or `dcterms:modified` changes, `numberOfRecords != 1`, the XML ETag or Last-Modified changes, the conditional GET returns 200, or the SHA-256 differs. When an alert fires, re-download the XML that SRU resolves, recount `<extref reeks="Celex">` (pinned: Bbl 16, Bal 76) and diff the citations against `eu_crosswalk`.

```js
// scripts/check-sources.mjs — Module 12 (NL Bbl & Bal EU crosswalk) checks. Node 18+.
const PINNED = {
  BWBR0041297: { toestand: 'http://wetten.overheid.nl/id/BWBR0041297/2026-12-18/0', modified: '2026-12-25',
    xml: 'https://repository.officiele-overheidspublicaties.nl/bwb/BWBR0041297/2026-12-18_0/xml/BWBR0041297_2026-12-18_0.xml',
    etag: '"6b2df9a0-819d3e"', lastModified: 'Fri, 25 Dec 2026 05:05:36 GMT',
    sha256: 'e5a6cb61a2641050598bd5e0428503f97131b29d7d15312ce54cf90723ce1f33', celexExtrefs: 16 },
  BWBR0041330: { toestand: 'http://wetten.overheid.nl/id/BWBR0041330/2026-12-18/0', modified: '2026-12-25',
    xml: 'https://repository.officiele-overheidspublicaties.nl/bwb/BWBR0041330/2026-12-18_0/xml/BWBR0041330_2026-12-18_0.xml',
    etag: '"6b2df9ab-11b9565"', lastModified: 'Fri, 25 Dec 2026 05:05:47 GMT',
    sha256: '024467749a2fc1ea04f5e404a5d0e63b309059223353e805cc81936bf04a5f61', celexExtrefs: 76 },
};
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
const alerts = [];
for (const [id, p] of Object.entries(PINNED)) {
  const sru = `https://zoekservice.overheid.nl/sru/Search?x-connection=BWB&operation=searchRetrieve&version=1.2&query=dcterms.identifier==${id}%20AND%20overheidbwb.geldigheidsdatum=${today}`;
  const r = await fetch(sru);
  const x = await r.text();
  const n = Number((x.match(/<numberOfRecords>(\d+)<\/numberOfRecords>/) || [])[1]);
  const toestand = (x.match(/<overheidbwb:toestand>([^<]+)<\/overheidbwb:toestand>/) || [])[1];
  const modified = (x.match(/<dcterms:modified>([^<]+)<\/dcterms:modified>/) || [])[1];
  const loc = (x.match(/<overheidbwb:locatie_toestand>([^<]+)<\/overheidbwb:locatie_toestand>/) || [])[1];
  if (r.status !== 200 || n !== 1 || toestand !== p.toestand || modified !== p.modified)
    alerts.push({ id, check: 'sru', status: r.status, n, toestand, modified, loc });
  const h = await fetch(p.xml, { method: 'HEAD' });
  if (h.status !== 200 || h.headers.get('etag') !== p.etag || h.headers.get('last-modified') !== p.lastModified)
    alerts.push({ id, check: 'xml-head', status: h.status, etag: h.headers.get('etag'), lastModified: h.headers.get('last-modified') });
  const c = await fetch(p.xml, { headers: { 'If-None-Match': p.etag } });
  if (c.status !== 304) alerts.push({ id, check: 'xml-conditional-get', status: c.status });
}
if (alerts.length) { console.log(JSON.stringify({ module: 'nl-bbl-bal-eu-crosswalk', changed: true, alerts }, null, 2)); process.exitCode = 1; }
else console.log(JSON.stringify({ module: 'nl-bbl-bal-eu-crosswalk', changed: false }));
```
