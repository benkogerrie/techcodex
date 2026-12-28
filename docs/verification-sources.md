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

The [reference set](../src/lib/verification/machinery-standards.js) covers Annex I, Parts One and Two of [Implementing Decision (EU) 2023/1586](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02023D1586-20260907). All rows were read from the English consolidated text of 7 September 2026. Changes and their dates were compared with the EUR-Lex amendment table, which lists ten changes to Part Two. That table shows no change to any reference after 7 September 2026 and before the repeal.

| Point | Primary evidence | Check that changes the answer |
| --- | --- | --- |
| End of the list | [(EU) 2026/2015, Article 2](https://eur-lex.europa.eu/eli/dec_impl/2026/2015/oj) | The whole list is repealed from 20 January 2027. This precedes the deletion of EN ISO 13849-1:2015 that [(EU) 2024/1329, Article 3](https://eur-lex.europa.eu/eli/dec_impl/2024/1329/oj) had scheduled for 15 May 2027. Secondary sources still give the May date. |
| Corrected types | (EU) 2024/1329, recitals 12 and 13, Annex II | EN 1127-2:2014 and EN ISO 11554:2017 moved to type B on 15 May 2024. Both were already published, as type A and type C. |
| Parallel editions | (EU) 2026/2015, Annex | EN ISO 3744, 13855 and 14119 each have two listed editions from 7 September 2026. EN IEC 62061:2021 is listed with and without A1:2024. |
| Deletions | (EU) 2024/1329 | Rows 89 and 90, EN 16590-1:2014 and EN 16590-2:2014, ended on 15 November 2025. |

Restrictions in Article 1 concern Part Three only. Part Three (type C), the transitional Annexes II and III and lists before 2 August 2023 are not indexed. The list under Regulation (EU) 2023/1230 had not been reviewed in the Official Journal on this date. Do not index a preliminary list as published evidence. No second reviewer has checked this set yet.
