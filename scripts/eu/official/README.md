# Additional national sources

These are dated, reviewable snapshots. The scheduled RvA, DAkkS, Swedac, BELAC, HAA and LATAK feeds are unchanged. Serving a search reads the bundled data only. Opening a suggested lookup is a separate action. An unvisited link never counts as a live check.

## Reproduce a snapshot

From the repository root, use Python 3.11 or later with requests, beautifulsoup4 and the Poppler pdftotext utility. Run the relevant script, for example `python3 scripts/eu/official/it.py`. Inspect the matching file under `data/eu/official` before committing. A publisher may change the edition, numbering or distribution conditions. Recheck the source and annex before updating a pinned digest or reinstating any affected method. Keep the last reviewed snapshot if a fetch fails.

| Script | Public source and boundary |
| --- | --- |
| it.py | MASAF wine and olive oil designations from two reviewed PDFs. Keeps the two separately checked references. No bulk queries to Accredia. |
| fr.py | French ministry directory, certification body and Cofrac number only. Validates the licence and checksum in memory. Keeps the three independent laboratory references. |
| es.py | Junta de Andalucía institutional list. Retain the source attribution. Keeps two issuer annexes hosted by their holders. |
| cz.py | ČIA default directory. One entry per facility number. A new certificate needs review. |
| fi.py | FINAS English operator search for T numbers. Reviewed method labels are bound to particular PDFs. |
| hu.py | NAH public category pages for organisations. See per-category counts and exclusions in the published snapshot. |
| lt.py | Public LASA register identified by the Lithuanian government. The register uses HTTP. Recheck the publisher’s original before reliance. |
| pl.py | PCA Public Information Bulletin, active testing laboratory directory. Method labels apply only to the reviewed annexes. |

Denmark, Ireland and Slovakia use individually reviewed references only. Reopen each document, check its issuer, edition, restrictions, dates and holder, and write factual method labels in the corresponding JSON. For Slovakia check the current status with SNAS separately. The public annexes are hosted outside its portal.

## Search and verify

- `extent=directory` counts only the stated register population. `extent=sample` includes selected records and stays in the comparison gap count.
- An empty method list supplies no method evidence. A category, sector appointment or address does not establish a method, site or active accreditation. Method and activity words must match a single label. Check the original annex even for exact standard matches.
- Call `search_eu_accreditations` with `{"countries":["IT"],"browse":true,"limit":5}` to page through one snapshot. Use `nextOffset` as the next offset. Where `supplemental.hasCategories` is true use `category` for a directory filter. Restricted entries are available by exact number only in search.
- Run the release checks in [the work plan](../../../docs/verification-plan.md). Additionally run `node scripts/check-national.mjs http://localhost:4321` against the local server, then supply the preview and deployed origins. Review any changed example against its evidence before adjusting expected results.
