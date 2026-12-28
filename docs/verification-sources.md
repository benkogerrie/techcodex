# Source review for accreditation evidence

The [record set](../src/lib/verification/records.js) covers selected rows in four annexes. The unit of evidence is one standard on one row of one edition. Row references are one-based. RvA numbers its rows. The German references count method rows from the top of the named section on the indicated page. The labels, limits and site names are factual extracts or summaries. A reference does not establish that a specific product qualifies or that the registration is still active.

## Reviewed on 28 December 2026

| Authority and annex | Primary evidence | Check that changes the answer |
| --- | --- | --- |
| [RvA I019, EN](https://www.rva.nl/alle-geaccrediteerden/i019/) | [Site legend, p. 1](https://www.rva.nl/wp-content/uploads/scopes_files/home/rva-ftp/I019-sce.pdf#page=1), edition footnote on p. 2 and rows 29, 31–32, 40, 42–44, [65–67](https://www.rva.nl/wp-content/uploads/scopes_files/home/rva-ftp/I019-sce.pdf#page=5), [74–75, 77, 83](https://www.rva.nl/wp-content/uploads/scopes_files/home/rva-ftp/I019-sce.pdf#page=6) | Row 65 includes Bev (Beverwijk). Row 83 shares the Din (Heijningen) cell. Ridderkerk is the head office. Row 67 has two references under one procedure. The broad material field belongs to a group of rows. Check each standard's specific material requirements separately. Undated references follow the current edition under footnote 1. |
| [DAkkS D-PL-14119-01-02](https://www.dakks.de/de/akkreditierte-stelle.html?id=D-PL-14119-01-02) | [Page 3, section 1, first EMVU row](https://www.dakks.de/files/data/as/pdf/D-PL-14119-01-02.pdf#page=3), issued 14 July 2026 | Read the 40 GHz limit in the restrictions column. The 300 GHz figure describes the standard. The site is Planegg. Page 2 describes flexibility over method editions. The adjacent withdrawn editions are outside the reviewed row. |
| [DAkkS D-PL-12007-02-05](https://www.dakks.de/de/akkreditierte-stelle.html?id=D-PL-12007-02-05) | [Page 20, section 1.5, rows 1, 4 and 5](https://www.dakks.de/files/data/as/pdf/D-PL-12007-02-05.pdf#page=20), issued 23 December 2025 | The laboratory is in Hamburg. The holder is in Essen. Each selected row has a 400 kHz ceiling and its own restrictions. EN 50413 excludes clauses 5.4, 6 and 7. Its DIN date is transcribed as printed. Confirm the intended edition with the laboratory. |
| [DAkkS D-PL-12012-01-01](https://www.dakks.de/de/akkreditierte-stelle.html?id=D-PL-12012-01-01) | [Page 37, EMF rows 1, 2 and 6](https://www.dakks.de/files/data/as/pdf/D-PL-12012-01-01.pdf#page=37), issued 1 July 2025 | The first two rows limit measurements to 6 GHz and exclude calculation and simulation. The EN 50413 row has an empty restrictions cell. A numeric range remains unverified there. Page 1 gives Dortmund and page 2 describes flexibility over method editions. |

Only the named operation is checked. For example, the Planegg row specifies field strength and flux density measurements or calculations. Hamburg excludes calculations under EN 50413. Measurement there remains subject to the 400 kHz ceiling and the exclusions for specific procedures. Absence of an operation from an allow-list alone cannot establish an exclusion.

## Provenance and maintenance

The review used rendered authority PDFs to inspect boundaries, merged cells, site keys and restrictions. It compared registration, language, dates, page counts, location or method evidence and page numbers against TechCodex scope data. The SHA-256 values identify the **indexed snapshot**. They come from the RvA edition metadata and the DAkkS compressed edition entries at [the baseline commit](https://github.com/benkogerrie/techcodex/tree/efc99f1cc009fc46d99405f827ee6f685e59a81a/data). The German entries are in parts 126, 086 and 126 respectively, keyed by registration with suffix `-DE`. The four original PDFs were downloaded separately from the authorities. All four SHA-256 digests matched the snapshot. The table entries were rechecked against those exact files, including all three German flexibility notes on page 2. The authority may replace files at the same URL.

1. For a changed edition, retrieve the original through the authority, compare its hash with the current indexed edition and re-read the affected document. Treat a mismatch as unresolved. Keep the existing evidence pinned until a review is complete.
2. Check the activity site, document dates, exact method, material, row boundaries, footnotes, flexible scope and excluded procedures. Distinguish an explicitly stated limit from a standard title, an adjacent row or a generic activity label.
3. Record only the minimum factual data with source URL, language, review date, edition hash and precise locator. Keep the original documents outside the repository. Follow the [RvA](../scripts/rva/README.md) and [DAkkS](../scripts/dakks/README.md) source notes.
4. Add paired checks, such as a boundary and a value just beyond it, or two methods with different sites. Request independent review of the record and of conclusions that should stay unresolved. Document the evidence and results in the project tracker.

Before placing work, check the current registration, partial suspensions and the laboratory's own method list where applicable. A missing row in this selection gives no basis to reject a provider.

## Machinery standards, reviewed on 28 December 2026

The [data](../src/lib/verification/machinery-standards-data.js) covers all of Annex I to [Implementing Decision (EU) 2023/1586](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02023D1586-20260907): 924 references in 941 listing periods. [import.py](../scripts/machinery/import.py) downloads the decision, its eight consolidated versions and seven amending decisions from the Publications Office and compares consecutive versions. Run `npm run build:machinery` to reproduce it. An unexplained row stops the import.

| Point | Primary evidence | Check that changes the answer |
| --- | --- | --- |
| End of the list | [(EU) 2026/2015, Article 2](https://eur-lex.europa.eu/eli/dec_impl/2026/2015/oj) | The whole list is repealed from 20 January 2027. This precedes the deletion of EN ISO 13849-1:2015 that [(EU) 2024/1329, Article 3](https://eur-lex.europa.eu/eli/dec_impl/2024/1329/oj) had scheduled for 15 May 2027. Secondary sources still give the May date. |
| Restrictions | Annex I, Part Three | 14 references carry official restriction texts. The rows match the list in Article 1, except row 495, which Article 1 still names although it ended on 15 May 2026. EN 474-1:2022, EN 1501-5:2021 and EN 50434:2014 were first listed without a restriction. |
| Combined versions | [(EU) 2026/80](https://eur-lex.europa.eu/eli/dec_impl/2026/80/oj) and [(EU) 2026/546](https://eur-lex.europa.eu/eli/dec_impl/2026/546/oj) | The consolidated versions of 16 March and 15 May 2026 contain changes that took effect on 13 January and 13 March. The dates come from the acts. The corrected wording of row 622a applies from 13 January 2026. |
| Corrected types | (EU) 2024/1329, recitals 12 and 13, Annex II | EN 1127-2:2014 and EN ISO 11554:2017 moved to type B on 15 May 2024. Both were already published, as type A and type C. |

The 113 type A and B entries were first transcribed by hand from EUR-Lex. The import produced the same references, rows, amendments and dates. Annexes II and III and lists before 2 August 2023 are not indexed. A query of the Publications Office on 28 December 2026 returned no list with Regulation (EU) 2023/1230 as its legal basis. Do not index a preliminary list as published evidence. A second Claude agent rebuilt all 941 periods from the amending acts with a separate parser and found no wrong record. It confirmed the reading of the repeal and found that editions cited in Annex I only with an amendment were confirmed too broadly, which is corrected. No human expert or lawyer has reviewed this set.

## Explosive atmospheres and pressure equipment standards, reviewed on 28 December 2026

The [ATEX data](../src/lib/verification/atex-standards-data.js) covers Annexes I and II to [Implementing Decision (EU) 2022/1668](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022D1668) from 29 September 2022: 112 listing periods, eight amending decisions and corrigendum 32025D1810R(01). The [pressure data](../src/lib/verification/pressure-standards-data.js) covers Annexes I to III to [Implementing Decision (EU) 2025/165](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025D0165) from 1 February 2025: 240 listing periods and two amending decisions. [import.py](../scripts/standards/import.py) derives both from the numbered points of the acts and must match every consolidated version. Run `npm run build:standards` to reproduce them.

A second Claude agent rebuilt both lists with its own parser and found no difference. No human expert has reviewed them. Transitional rows that print a date of withdrawal are treated as withdrawn on that date, as in the list for personal protective equipment.

## Personal protective equipment standards, reviewed on 28 December 2026

The [data](../src/lib/verification/ppe-standards-data.js) covers Annexes I and II to [Implementing Decision (EU) 2023/941](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32023D0941) from 11 May 2023 and to its successor [(EU) 2026/1279](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32026D1279) from 16 June 2026: 246 references in 255 listing periods. [import.py](../scripts/ppe/import.py) reads both decisions, the consolidated versions and the amending decisions. Run `npm run build:ppe` to reproduce it. An unexplained row stops the import.

| Point | Primary evidence | Check that changes the answer |
| --- | --- | --- |
| Two annexes | (EU) 2023/941 and (EU) 2026/1279, Annex II | Annex II references are still cited, until the withdrawal date in the same row. |
| Deferred deletions | [(EU) 2026/2505](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32026D2505) | Seven entries that [(EU) 2026/1971](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32026D1971) deleted remain listed until 4 March 2028, with retroactive effect. |
| Safety footwear | [(EU) 2024/2599](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024D2599) | EN ISO 20345:2022 alone ended on 8 April 2026. The entry with A1:2024 has been listed since 8 October 2024. |
| Notices | Annex I | Restrictions and notices are quoted in full, including nested tables such as the one for EN 795:2012. |

Lists before 11 May 2023 are not indexed. A corrigendum of 23 January 2025 to row 147 of (EU) 2023/941 exists in French only and does not change this English data. A second Claude agent rebuilt the list from the original and amending acts with its own parser and found no difference in references, dates, notices or rows. It ran 5,365 queries around the boundaries without a wrong result. It also found that the public list placed rewritten entries under editions no longer listed, which is corrected. No human expert or lawyer has reviewed this set.
