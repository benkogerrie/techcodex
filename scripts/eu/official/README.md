# Additional national sources

These are dated, reviewable snapshots. The scheduled RvA, DAkkS, Swedac, BELAC, HAA and LATAK feeds run separately. The [source comparison](../../../docs/freshness.md) reruns these scripts. It replaces small, valid changes for CZ, DK, FI, LT and SK, and only reports differences for the other countries. Serving a search reads the bundled data only. Opening a suggested lookup is a separate action. An unvisited link never counts as a live check.

## Reproduce a snapshot

From the repository root, use Python 3.11 or later with requests, beautifulsoup4 and the Poppler pdftotext utility. Run the relevant script, for example `python3 scripts/eu/official/it.py`. Inspect the matching file under `data/eu/official` before committing. A publisher may change the edition, numbering or distribution conditions. Recheck the source and annex before updating a pinned digest or reinstating any affected method. Keep the last reviewed snapshot if a fetch fails.

| Script | Public source and boundary |
| --- | --- |
| it.py | MASAF wine and olive oil designations plus Piemonte food and feed lists, regional authorities and issuer documents published by the holders. Earlier site numbers may remain in ministry files. Compare the printed number and site together. Keeps the two separately checked references. No bulk queries to Accredia. |
| fr.py | French ministry directory, certification body and Cofrac number, with separately checked Cofrac certificates, authority decisions and institutional references. Validates the licence and checksum in memory. Preserves the independently verified laboratory examples and reviewed ministry links while holders match. |
| es.py | Junta de Andalucía institutional list and MITECO ECAH decisions, MAPA lists and institutional references. The cited number alone does not establish ENAC status. Retain the source attribution. Keeps two issuer annexes hosted by their holders. |
| cz.py | ČIA default directory. One entry per facility number. A new certificate needs review. |
| dk.py | DANAK public register for testing, calibration and medical examinations. Omit suspended and ceased entries. |
| fi.py | FINAS English operator search for T numbers. Reviewed method labels are bound to particular PDFs. |
| hu.py | NAH public category pages for organisations. Recheck profile validity dates, status decisions and subsequent changes before adding a scope reference. See per-category counts and exclusions in the published snapshot. |
| lt.py | Public LASA register identified by the Lithuanian government. The register uses HTTP. Recheck the publisher’s original before reliance. |
| pl.py | PCA Public Information Bulletin, active testing and calibration laboratory directories. Method labels apply only to the reviewed annexes. |

Slovakia uses the dated SNAS AIS testing report via `sk.py`. Combine overlapping decisions by certificate, keep partial suspensions out of ordinary results and preserve separately reviewed methods only if the underlying holder, decision and status still match. Ireland and the Slovak method examples use individually reviewed references only. Reopen each document, check its issuer, edition, restrictions, dates and holder, and write factual method labels in the corresponding JSON. For Slovakia check the current status with SNAS separately. The public annexes are hosted outside its portal.

## Search and verify

- `extent=directory` counts only the stated register population. `extent=sample` includes selected records and stays in the comparison gap count.
- An empty method list supplies no method evidence. A category, sector appointment or address does not establish a method, site or active accreditation. Method and activity words must match a single label. Check the original annex even for exact standard matches.
- Call `search_eu_accreditations` with `{"countries":["IT"],"browse":true,"limit":5}` to page through one snapshot. Use `nextOffset` as the next offset. Where `supplemental.hasCategories` is true use `category` for a directory filter. Restricted entries are available by exact number only in search.
- Run the release checks in [the work plan](../../../docs/verification-plan.md). Additionally run `node scripts/check-national.mjs http://localhost:4321` against the local server, then supply the preview and deployed origins. Review any changed example against its evidence before adjusting expected results.


## Registration links

The EU build also writes `/eu-data/source-links.json` from the national snapshots. It groups registration links by country and keeps edition parameters. It excludes general register forms and known restricted entries. The direct links to the Lithuanian public register are limited to the document and profile UUID paths used by the authority. These legacy links use HTTP. Check the original document before reliance.

Run `python3 -B scripts/eu/link-review/compare.py .` to print a fresh aggregate comparison against the eight published LabCoda sitemaps. Review changes in numbering and scope before replacing `data/eu/link-comparison.json`. This comparison does not request competitor profiles and never feeds registration imports. No external service is contacted during the build.

Run `node scripts/check-links.mjs http://localhost:4321` after the national-source tests. Repeat on the preview and live origins.


## Dated content review

The review at `/accreditations/review` concerns the original manifest identified by its Git revision and SHA-256 in `data/eu/review/report.json`. The current link count changes independently. The 4,700 identifiers were unmatched in that comparison. For example, an Italian match requires a site letter and a German family groups multiple grants. A match can identify a record without confirming a current accreditation.

Build the recorded baseline in a separate checkout and run `python3 -B scripts/eu/link-review/validate.py /path/to/original/source-links.json` in the updated checkout. This reconciles the complete set of decisions, country breakdowns and totals. To repeat a content check, visit the publisher again, respecting its terms and published delays. Reconcile the number, name, annex language, site and status. For a PDF compare the printed reference and current hash with the indexed edition. Where text extraction is ambiguous, check the rendered document or omit the edition. For API results compare the published identifiers and fields rather than the browser shell. A successful response alone is insufficient.

- The two decision files contain a one-letter outcome followed by a digest of country, number, document type, URL without page fragment and observation timestamp. A later snapshot drops the badge. Country timestamps and specific overrides record rechecks carried out during this release.
- German editions are excluded by full registration, language and file hash in `data/dakks/withheld.json`. This does not change the official status. Reassess a replacement independently before carrying over a decision.
- For PCA and NAH, match the profile and holder, follow its published PDF, check the printed number and holder, record the digest, and check restrictions before adding to the annex lists. The profile signature includes country, number, name and profile URL. A changed identity or source date invalidates that link. Document links supply no method rows.
- For Polish partial suspensions, check the printed dates and the marked pages in the annex. Update the notice and its digest when refreshing the source. Renew or remove a dated notice after rechecking the authority. Never clear a restriction based on a missing page.
- Review historical notices separately. When a registration returns to a current feed, an older notice is no longer offered as a standalone answer for it.
